/* GHOST's two columns sample the same logits with the same random draw.
   Only A advances the model. The link exports its current state before the next draw. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const el = (tag, text) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    return node;
  };
  const query = new URLSearchParams(location.search);
  const embed = query.get('embed') === 'os';
  let lang = query.get('lang');
  if (lang !== 'pl' && lang !== 'en') {
    try { lang = localStorage.getItem('dk-lang'); } catch {}
    if (lang !== 'pl' && lang !== 'en') lang = navigator.language.startsWith('pl') ? 'pl' : 'en';
  }
  let pl = lang === 'pl';
  const t = (en, polish) => pl ? polish : en;
  const suffix = () => '?lang=' + lang;
  document.documentElement.classList.toggle('embed', embed);
  const labels = new Map();
  document.querySelectorAll('[data-pl]').forEach(node => labels.set(node, node.textContent));
  function localize() {
    document.documentElement.lang = lang;
    $('logs').href = '../logs/' + suffix() + '#memory';
    labels.forEach((en, node) => { node.textContent = t(en, node.dataset.pl); });
    $('lang').lang = pl ? 'en' : 'pl';
    $('lang').textContent = pl ? 'EN' : 'PL';
    $('lang').setAttribute('aria-label', t('Zmień język na polski', 'Switch to English'));
  }
  localize();
  $('lang').onclick = () => {
    pl = !pl;
    lang = pl ? 'pl' : 'en';
    if (!embed) try { localStorage.setItem('dk-lang', lang); } catch {}
    query.set('lang', lang);
    try { history.replaceState(null, '', '?' + query.toString() + location.hash); } catch {}
    localize();
    if (M) {
      warn();
      facts();
      controls();
      paint();
      compare();
      if (!$('gamePanel').hidden) challenge.render();
    } else if (loadError) offline(loadError);
    setPageTitle();
  };
  const prompt = $('prompt'), seed = $('seed'), out = $('out'), go = $('go');
  const limit = 900, U32 = 4294967296;
  const sliders = ['temp', 'topk', 'tempB', 'topkB'];
  const show = ch => ch === ' ' ? '␣' : ch === '\n' ? '↵' : ch;
  const pct = p => p > 0 && p < 0.0005 ? '<0.1%' : (100 * p).toFixed(1) + '%';
  const slots = [];
  let M, logits, sequence = '', spans = [], count = 0, randomState, prediction;
  let running = false, timer, mode = 'att', selected = -1, lost = 0;
  let rebuilding = false, inputTimer, testError, loadError;

  // Reuse the loaded weights. Restoring just the live KV window reproduces
  // the exact generator state, even after it has dropped an older half.
  function withModel(compute) {
    const active = sequence.slice(sequence.length - M.length);
    try {
      return compute(M);
    } finally {
      M.reset();
      logits = active ? M.feed(active) : null;
    }
  }
  const challenge = window.GhostChallenge?.({t, withModel, suffix});
  $('challenge').hidden = !challenge;

  function setPageTitle() {
    document.title = !$('gamePanel').hidden
      ? t('Outsmart GHOST // darkOes', 'Przechytrz GHOST // darkOes')
      : t('GHOST // A tiny GPT in your browser // darkOes', 'GHOST // Mały GPT w przeglądarce // darkOes');
  }

  function route(event) {
    const playing = !!challenge && location.hash === '#challenge';
    $('gamePanel').hidden = !playing;
    $('generatorPanel').hidden = playing;
    $('generator').setAttribute('aria-current', playing ? 'false' : 'page');
    $('challenge').setAttribute('aria-current', playing ? 'page' : 'false');
    setPageTitle();
    if (playing && M) {
      stop();
      if (rebuilding) prepare();
      challenge.render();
    } else if (M) drawCurve(M.meta.stats);
    if (event) $(playing ? 'gameTitle' : 'generator').focus({preventScroll:true});
  }
  window.addEventListener('hashchange', route);
  route();

  function controls() {
    const ready = !!logits && !rebuilding && count < limit;
    go.disabled = !ready;
    go.classList.toggle('stop', running);
    out.classList.toggle('run', running);
    go.textContent = running ? t('Pause', 'Pauza') : count ? t('Resume', 'Wznów') : t('Generate', 'Generuj');
    $('reset').disabled = !M || rebuilding;
    $('step').disabled = !ready;
    $('step').title = t('Pause and append one character from A', 'Zatrzymaj i dopisz jeden znak z A');
    $('status').textContent = rebuilding ? t('Reading prompt…', 'Czytam początek tekstu…')
      : !logits ? t('Enter a supported character and a seed from 0 to 4294967295.', 'Wpisz obsługiwany znak i ziarno od 0 do 4294967295.')
      : count >= limit ? t('Limit reached. Restart or continue in Lab.', 'Osiągnięto limit. Zacznij od początku lub przejdź do Lab.')
      : running ? t('Generating from A…', 'Generuję według A…')
      : count ? t('Paused. The next draw is ready.', 'Pauza. Kolejny wybór jest gotowy.')
      : t('Ready. Try +1 to append A’s next character.', 'Gotowe. Kliknij +1, aby dopisać znak z A.');
  }

  function stop() {
    clearTimeout(timer);
    running = false;
    if (M) controls();
  }

  function append(ch, p) {
    const s = el('span', ch);
    s.className = p == null ? 'original' : p < .2 ? 'lo' : p < .5 ? 'mid' : 'hi';
    if (p != null) s.title = show(ch) + ' · ' + pct(p);
    spans.push(s);
    sequence += ch;
    out.append(s);
  }

  function compare() {
    for (const id of sliders) $(id + 'V').textContent = id.startsWith('temp') ? (+$(id).value).toFixed(2) : $(id).value;
    $('probs').replaceChildren();
    if (!logits || rebuilding) {
      prediction = null;
      $('peek').textContent = $('drawA').textContent = $('drawB').textContent = '–';
      $('lab').hidden = true;
      $('lab').removeAttribute('href');
      return;
    }
    const a = M.probs(logits, +$('temp').value, +$('topk').value);
    const b = M.probs(logits, +$('tempB').value, +$('topkB').value);
    const next = (Math.imul(1664525, randomState) + 1013904223) >>> 0;
    const draw = () => next / U32;
    const id = M.pick(a, draw), alt = M.pick(b, draw);
    prediction = { id, p: a[id], next };
    $('peek').textContent = $('drawA').textContent = show(M.vocab[id]);
    $('drawB').textContent = show(M.vocab[alt]);
    // Temperature and top-k preserve the ordering. Include a pick outside the top six.
    const top = Array.from(a.keys()).filter(i => a[i] || b[i])
      .sort((i, j) => (a[j] + b[j]) - (a[i] + b[i])).slice(0, 6);
    for (const i of new Set([...top, id, alt])) {
      const row = el('tr');
      const cell = p => {
        const td = el('td', pct(p));
        td.style.setProperty('--p', (100 * p) + '%');
        return td;
      };
      const ch = el('th', show(M.vocab[i]));
      ch.scope = 'row';
      row.append(cell(a[i]), ch, cell(b[i]));
      $('probs').append(row);
    }
    // Keep the link still while low-probability draws enter and leave the table.
    while ($('probs').children.length < 8) {
      const spacer = el('tr');
      spacer.className = 'blank';
      spacer.setAttribute('aria-hidden', 'true');
      $('probs').append(spacer);
    }
    const params = new URLSearchParams({
      prompt: sequence.slice(-M.length), temperature: $('temp').value, k: $('topk').value,
      seed: randomState, temperatureB: $('tempB').value, kB: $('topkB').value
    });
    $('lab').href = '../engineering/' + suffix() + '#' + params.toString();
    $('lab').hidden = false;
  }

  function paint() {
    const layer = +$('layer').value;
    $('layer').disabled = mode !== 'att';
    out.classList.toggle('conf', mode === 'conf');
    $('legend').textContent = mode === 'att'
      ? t('Cyan shows attention for the next prediction, averaged over the heads of layer ', 'Turkus pokazuje uwagę przy następnej prognozie, uśrednioną po głowach warstwy ') + (layer + 1) + '.'
      : mode === 'conf' ? t('Probability at sampling · green ≥ 50%, orange ≥ 20%, pink < 20%.', 'Szansa w chwili losowania · zielony ≥ 50%, pomarańczowy ≥ 20%, różowy < 20%.')
      : t('Yellow marks the prompt. Dim text has left the context.', 'Żółty oznacza początek tekstu. Przygaszone znaki są poza oknem.');
    const n = M.length, attention = M.attention(layer), max = Math.max(1e-10, ...attention);
    const start = sequence.length - n;
    if (lost !== start) {
      for (let j = lost; j < start; j++) {
        spans[j].className = 'dropped';
        spans[j].style.background = '';
      }
      lost = start;
      $('forgotten').textContent = sequence.slice(0, lost);
    }
    $('used').textContent = n + ' / ' + M.config.block_size;
    $('lost').textContent = t('Outside ', 'Poza oknem ') + lost;
    $('history').hidden = !lost;
    $('inspect').disabled = n < 2;
    $('inspect').max = Math.max(n, 1);
    const j = selected < 0 ? n - 1 : selected;
    $('inspect').value = j + 1;
    const description = n ? t('Character ', 'Znak ') + (start + j + 1) + ' · ' + show(sequence[start + j]) +
      ' · ' + t('attention L', 'uwaga L') + (layer + 1) + ' · ' + pct(attention[j]) : '–';
    $('position').textContent = description;
    $('inspect').setAttribute('aria-valuetext', description);
    for (let i = 0; i < slots.length; i++) {
      const active = i < n, weight = active ? attention[i] / max : 0;
      const slot = slots[i];
      slot.className = !active ? '' : i === j ? 'active selected' : 'active';
      slot.style.height = active ? Math.round(20 + 80 * weight) + '%' : '';
      if (!active) continue;
      const span = spans[start + i];
      span.classList.toggle('selected', selected === i);
      span.style.background = mode === 'att' ? 'rgba(0,220,245,' + (weight * .43).toFixed(2) + ')' : '';
    }
    $('count').textContent = '+' + count + ' / ' + limit;
  }

  function warn() {
    const ignored = Array.from(prompt.value).filter(ch => !M.clean(ch));
    const list = [...new Set(ignored)].slice(0, 12).join(' ');
    $('warn').textContent = ignored.length ? t('Skipped characters ', 'Pominięte znaki ') + '(' + ignored.length + ') · ' + list : '';
  }

  function prepare() {
    clearTimeout(inputTimer);
    clearTimeout(timer);
    rebuilding = running = false;
    M.reset();
    spans = [];
    count = lost = 0;
    selected = -1;
    sequence = '';
    out.replaceChildren();
    $('forgotten').textContent = '';
    $('history').open = false;
    const clean = M.clean(prompt.value);
    warn();
    randomState = Number(seed.value);
    const valid = seed.value !== '' && Number.isInteger(randomState) && randomState >= 0 && randomState < U32;
    logits = valid && clean ? M.feed(clean) : null;
    if (logits) for (const ch of clean) append(ch);
    compare();
    paint();
    controls();
    out.scrollTop = out.scrollHeight;
  }

  function tick() {
    if (!prediction || count >= limit) return stop();
    const {id, p, next} = prediction;
    randomState = next;
    selected = -1;
    logits = M.step(id);
    append(M.vocab[id], p);
    count++;
    // Both panes now describe the prediction AFTER the appended character.
    compare();
    paint();
    out.scrollTop = out.scrollHeight;
    if (running && count < limit) timer = setTimeout(tick, 65);
    else stop();
  }

  $('form').onsubmit = e => {
    e.preventDefault();
    if (!M || running) return stop();
    if (rebuilding) prepare();
    if (!prediction || count >= limit) return;
    running = true;
    controls();
    tick();
  };
  $('step').onclick = () => { stop(); tick(); };
  $('reset').onclick = prepare;
  $('prompt').onkeydown = e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      if (M && rebuilding) prepare();
      if (!go.disabled) go.click();
    }
  };
  prompt.oninput = seed.oninput = () => {
    if (!M) return;
    rebuilding = true;
    stop();
    compare();
    clearTimeout(inputTimer);
    inputTimer = setTimeout(prepare, 120);
  };
  $('shuffle').onclick = () => {
    seed.value = Math.floor(Math.random() * U32);
    if (M) prepare();
  };
  for (const button of $('seeds').querySelectorAll('button')) {
    button.onclick = () => {
      prompt.value = button.id === 'full'
        ? 'The Time Traveller held the lamp and looked into the dark. The last train had left the station, and the moon was rising over the city.'.slice(0, 128)
        : button.textContent + ' ';
      if (M) prepare();
    };
  }
  for (const id of sliders) $(id).oninput = compare;
  for (const b of $('modes').querySelectorAll('button')) b.onclick = () => {
    mode = b.dataset.mode;
    for (const btn of $('modes').querySelectorAll('button')) btn.setAttribute('aria-pressed', String(btn === b));
    if (M) paint();
  };
  $('layer').onchange = () => paint();
  $('inspect').oninput = () => {
    stop();
    selected = +$('inspect').value - 1;
    paint();
    const target = spans[lost + selected];
    if (target) out.scrollTop = target.offsetTop - out.offsetTop - out.clientHeight / 2;
  };
  $('lab').onpointerdown = $('lab').onfocus = $('logs').onclick = () => stop();
  document.addEventListener('visibilitychange', () => { if (document.hidden && running) stop(); });
  window.addEventListener('pagehide', stop);

  function drawCurve(st) {
    const cv = $('curve'), ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = cv.clientWidth, h = cv.clientHeight;
    if (w < 80 || !h) return;
    cv.width = w * ratio;
    cv.height = h * ratio;
    const g = cv.getContext('2d');
    if (!g) return;
    g.scale(ratio, ratio);
    const x = step => 25 + step / st.steps * (w - 36);
    const y = loss => 12 + (5 - loss) * (h - 36) / 4;
    g.font = '11px monospace';
    g.fillStyle = '#afc1d1';
    g.strokeStyle = '#25394a';
    for (let v = 1; v <= 5; v++) {
      g.beginPath();
      g.moveTo(x(0), y(v));
      g.lineTo(x(st.steps), y(v));
      g.stroke();
      g.fillText(v, 6, y(v) + 4);
    }
    g.fillText('0', x(0), h - 4);
    g.textAlign = 'right';
    g.fillText(st.steps + t(' steps', ' kroków'), x(st.steps), h - 4);
    for (const [key, color] of [['train', '#4cecf5'], ['val', '#fcee0a']]) {
      g.strokeStyle = color;
      g.lineWidth = 2;
      g.beginPath();
      st.curve.forEach((p, i) => i ? g.lineTo(x(p.step), y(p[key])) : g.moveTo(x(p.step), y(p[key])));
      g.stroke();
    }
  }

  function describe() {
    const c = M.config, st = M.meta.stats;
    for (let i = 0; i < c.n_layer; i++) {
      const o = el('option', i + 1);
      o.value = i;
      $('layer').append(o);
    }
    $('layer').value = c.n_layer - 1;
    for (let i = 0; i < c.block_size; i++) {
      const slot = el('i');
      slots.push(slot);
      $('slots').append(slot);
    }
    facts();
    window.addEventListener('resize', () => drawCurve(st));
  }

  function facts() {
    const c = M.config, st = M.meta.stats;
    $('facts').replaceChildren();
    $('check').textContent = t('✓ JavaScript vs PyTorch · max logit error ', '✓ JavaScript i PyTorch · maks. różnica logitów ') + testError.toFixed(6);
    const rows = [
      [t('Network', 'Sieć'), 'Transformer · decoder-only · pre-LayerNorm · ' + c.n_layer + t(' layers', ' warstwy') + ' × ' + c.n_head + t(' heads', ' głowy') + ' · d = ' + c.n_embd],
      [t('Parameters', 'Parametry'), st.params.toLocaleString(pl ? 'pl-PL' : 'en-US') + ' · INT8 · ' + Math.round(st.bytes / 1024) + ' KiB'],
      [t('Vocabulary', 'Słownik'), c.vocab_size + t(' characters · context ', ' znaków · kontekst ') + c.block_size],
      [t('Training', 'Trening'), 'PyTorch · CPU · AdamW · ' + st.steps + t(' steps', ' kroków') + ' · batch ' + st.batch + ' · ' + Math.round(st.train_seconds / 60) + ' min'],
      [t('Validation', 'Walidacja'), 'FP32 ' + st.val_loss_fp32.toFixed(4) + ' → INT8 ' + st.val_loss_int8.toFixed(4) + ' · perplexity ' + Math.exp(st.val_loss_int8).toFixed(2)],
      [t('Inference', 'Obliczenia'), t('Local JavaScript, KV cache, one character per step', 'Lokalnie w JavaScript, pamięć KV, jeden znak na krok')]
    ];
    for (const [name, value] of rows) {
      const row = el('tr');
      row.append(el('th', name), el('td', value));
      $('facts').append(row);
    }
    $('curve').setAttribute('aria-label', t('Validation loss fell from ', 'Błąd walidacji spadł z ') + st.curve[0].val + t(' to ', ' do ') + st.val_loss_fp32 + t(' in 5000 steps.', ' w 5000 krokach.'));
    drawCurve(st);
  }

  $('lab').hidden = true;
  (async () => {
    const model = await Ghost.load('');
    testError = model.selfTest();
    if (!(testError < .01)) throw new Error(t('Self-test failed', 'Błąd autotestu') + ' · Δ ' + testError);
    M = model;
    window.ghost = model;
    describe();
    prepare();
    if (!$('gamePanel').hidden) challenge.render();
  })().catch(offline);

  function offline(error) {
    loadError = error;
    M = null;
    go.disabled = $('step').disabled = $('reset').disabled = true;
    $('status').className = 'bad';
    $('status').textContent = t('Model unavailable. Reload to retry. ', 'Model niedostępny. Odśwież stronę, by spróbować ponownie. ') + error.message;
    $('gameLoad').textContent = $('status').textContent;
    $('gameLoad').hidden = false;
    go.textContent = t('Offline', 'Brak modelu');
  }
})();
