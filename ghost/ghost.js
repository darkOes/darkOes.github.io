/* GHOST: inference engine for a tiny character-level GPT.
   Plain JavaScript, no dependencies. Loads int8 weights, runs the transformer
   one character at a time with a key/value cache. Works in browsers and Node. */
(function (root) {
  'use strict';

  function linear(W, b, x, nOut, nIn, out) {
    for (let o = 0, w = 0; o < nOut; o++) {
      let s = b ? b[o] : 0;
      for (let i = 0; i < nIn; i++) s += W[w++] * x[i];
      out[o] = s;
    }
    return out;
  }

  function layerNorm(x, g, b, n, out) {
    let mean = 0;
    for (let i = 0; i < n; i++) mean += x[i];
    mean /= n;
    let v = 0;
    for (let i = 0; i < n; i++) { const d = x[i] - mean; v += d * d; }
    const inv = 1 / Math.sqrt(v / n + 1e-5);
    for (let i = 0; i < n; i++) out[i] = (x[i] - mean) * inv * g[i] + b[i];
    return out;
  }

  const GELU_C = Math.sqrt(2 / Math.PI);
  const gelu = x => 0.5 * x * (1 + Math.tanh(GELU_C * (x + 0.044715 * x * x * x)));

  function build(meta, buffer) {
    const { vocab_size: V, block_size: B, n_layer: L, n_head: H, n_embd: C } = meta.config;
    const HD = C / H, SQ = 1 / Math.sqrt(HD);
    const q8 = new Int8Array(buffer);
    const P = {};
    for (const t of meta.tensors) {
      const n = t.shape.reduce((a, b) => a * b, 1);
      const f = new Float32Array(n);
      for (let i = 0; i < n; i++) f[i] = q8[t.offset + i] * t.scale;
      P[t.name] = f;
    }
    const vocab = Array.from(meta.vocab);
    const stoi = new Map(vocab.map((ch, i) => [ch, i]));

    // per-layer key/value cache, one row per position already seen
    const K = [], Vc = [];
    for (let l = 0; l < L; l++) { K.push(new Float32Array(B * C)); Vc.push(new Float32Array(B * C)); }
    const x = new Float32Array(C), h = new Float32Array(C), qkv = new Float32Array(3 * C);
    const y = new Float32Array(C), tmp = new Float32Array(C), mid = new Float32Array(4 * C);
    const sc = new Float32Array(B), logits = new Float32Array(V);
    const att = new Float32Array(L * B);        // head-averaged attention per layer
    let T = 0, hist = [];

    function reset() { T = 0; hist = []; }

    function forward(tok) {
      const wte = P['wte.weight'], wpe = P['wpe.weight'];
      for (let i = 0; i < C; i++) x[i] = wte[tok * C + i] + wpe[T * C + i];
      att.fill(0);
      for (let l = 0; l < L; l++) {
        const p = 'blocks.' + l + '.';
        layerNorm(x, P[p + 'ln1.weight'], P[p + 'ln1.bias'], C, h);
        linear(P[p + 'attn.qkv.weight'], P[p + 'attn.qkv.bias'], h, 3 * C, C, qkv);
        const k = K[l], v = Vc[l];
        for (let i = 0; i < C; i++) { k[T * C + i] = qkv[C + i]; v[T * C + i] = qkv[2 * C + i]; }
        for (let hd = 0; hd < H; hd++) {
          const o = hd * HD;
          let mx = -Infinity;
          for (let j = 0; j <= T; j++) {
            let s = 0;
            for (let i = 0; i < HD; i++) s += qkv[o + i] * k[j * C + o + i];
            sc[j] = s * SQ;
            if (sc[j] > mx) mx = sc[j];
          }
          let z = 0;
          for (let j = 0; j <= T; j++) { sc[j] = Math.exp(sc[j] - mx); z += sc[j]; }
          for (let i = 0; i < HD; i++) y[o + i] = 0;
          for (let j = 0; j <= T; j++) {
            const a = sc[j] / z;
            att[l * B + j] += a / H;
            for (let i = 0; i < HD; i++) y[o + i] += a * v[j * C + o + i];
          }
        }
        linear(P[p + 'attn.proj.weight'], P[p + 'attn.proj.bias'], y, C, C, tmp);
        for (let i = 0; i < C; i++) x[i] += tmp[i];
        layerNorm(x, P[p + 'ln2.weight'], P[p + 'ln2.bias'], C, h);
        linear(P[p + 'fc.weight'], P[p + 'fc.bias'], h, 4 * C, C, mid);
        for (let i = 0; i < 4 * C; i++) mid[i] = gelu(mid[i]);
        linear(P[p + 'out.weight'], P[p + 'out.bias'], mid, C, 4 * C, tmp);
        for (let i = 0; i < C; i++) x[i] += tmp[i];
      }
      layerNorm(x, P['ln_f.weight'], P['ln_f.bias'], C, h);
      linear(P['wte.weight'], null, h, V, C, logits);   // tied output head
      T++;
    }

    /* Feed one token. Returns the logits for the next one (a view that is
       overwritten by the following call). */
    function step(tok) {
      if (T === B) {                      // context full: keep the recent half, rebuild the cache
        const keep = hist.slice(-(B >> 1));
        reset();
        for (const t of keep) { forward(t); hist.push(t); }
      }
      forward(tok);
      hist.push(tok);
      return logits;
    }

    function feed(text) {
      let out = null;
      for (const ch of text) if (stoi.has(ch)) out = step(stoi.get(ch));
      return out;
    }

    /* Probabilities after temperature and top-k. */
    function probs(lg, temperature, topK) {
      const t = Math.max(temperature, 1e-3), p = new Float32Array(V);
      let mx = -Infinity;
      for (let i = 0; i < V; i++) if (lg[i] > mx) mx = lg[i];
      let z = 0;
      for (let i = 0; i < V; i++) { p[i] = Math.exp((lg[i] - mx) / t); z += p[i]; }
      if (topK && topK < V) {
        const cut = Array.from(p).sort((a, b) => b - a)[topK - 1];
        z = 0;
        for (let i = 0; i < V; i++) { if (p[i] < cut) p[i] = 0; z += p[i]; }
      }
      for (let i = 0; i < V; i++) p[i] /= z;
      return p;
    }

    function pick(p, rnd) {
      let r = (rnd || Math.random)();
      for (let i = 0; i < V; i++) { r -= p[i]; if (r <= 0) return i; }
      return V - 1;
    }

    /* Attention of the latest step: layer index -> weights over cached positions.
       position(j) maps a cache slot to "how many characters back". */
    function attention(layer) { return att.subarray(layer * B, layer * B + T); }

    /* Compare against the logits PyTorch produced for the same prompt. */
    function selfTest() {
      reset();
      const lg = feed(meta.test.prompt);
      let err = 0;
      for (let i = 0; i < V; i++) err = Math.max(err, Math.abs(lg[i] - meta.test.logits[i]));
      reset();
      return err;
    }

    return {
      meta, vocab, stoi, config: meta.config, reset, step, feed, probs, pick, attention, selfTest,
      get length() { return T; },
      clean: text => Array.from(text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"'))
        .filter(ch => stoi.has(ch)).join(''),
    };
  }

  async function load(base) {
    base = base || '';
    const [meta, buffer] = await Promise.all([
      fetch(base + 'ghost.json').then(r => { if (!r.ok) throw new Error('ghost.json ' + r.status); return r.json(); }),
      fetch(base + 'ghost.bin').then(r => { if (!r.ok) throw new Error('ghost.bin ' + r.status); return r.arrayBuffer(); }),
    ]);
    return build(meta, buffer);
  }

  const Ghost = { load, build };
  if (typeof module !== 'undefined' && module.exports) module.exports = Ghost;
  else root.Ghost = Ghost;
})(typeof self !== 'undefined' ? self : this);
