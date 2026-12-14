// Numerics shared by the interactive views and Node checks.
const PlayModels = (() => {
  'use strict';
  function trace(model, text) {
    model.reset();
    return Array.from(text, ch => {
      // GHOST reuses its buffers. Preserve each query before the next step.
      const logits = model.step(model.stoi.get(ch));
      const attention = Array.from({length: model.config.n_layer}, (_, i) => model.attention(i).slice());
      return {attention, probabilities: model.probs(logits, 1, 0)};
    });
  }

  function random(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  const targets = {
    sine: x => .78 * Math.sin(Math.PI * x),
    valley: x => 1.6 * x * x - .8,
    steps: x => .65 * Math.tanh(8 * x)
  };
  const hidden = 12, size = 3 * hidden + 1;
  // Each hidden unit has input weight, bias and output weight. One shared
  // output bias completes the 37 trainable parameters.
  function predict(w, x) {
    let y = w[size - 1];
    for (let i = 0; i < size - 1; i += 3)
      y += w[i + 2] * Math.tanh(w[i] * x + w[i + 1]);
    return y;
  }
  function gradient(w, batch) {
    const g = new Float64Array(size);
    for (const [x, target] of batch) {
      const dy = 2 * (predict(w, x) - target) / batch.length;
      g[size - 1] += dy;
      for (let i = 0; i < size - 1; i += 3) {
        const h = Math.tanh(w[i] * x + w[i + 1]);
        const dz = dy * w[i + 2] * (1 - h * h);
        g[i] += x * dz;
        g[i + 1] += dz;
        g[i + 2] += dy * h;
      }
    }
    return g;
  }
  function loss(w, points) {
    let error = 0;
    for (const [x, y] of points) error += (predict(w, x) - y) ** 2;
    return error / points.length;
  }
  function trainer(task, rate, seed = 41) {
    const rng = random(seed);
    const points = Array.from({length: 65}, (_, i) => {
      const x = i / 32 - 1;
      return [x, targets[task](x)];
    });
    const w0 = new Float64Array(size);
    for (let i = 0; i < size - 1; i += 3) {
      w0[i] = 3 * (rng() - .5);
      w0[i + 1] = rng() - .5;
      w0[i + 2] = .45 * (rng() - .5);
    }
    const nets = ['SGD', 'Momentum', 'Adam'].map(name => ({
      name, w: w0.slice(), m: new Float64Array(size), v: new Float64Array(size), history: [loss(w0, points)]
    }));
    let t = 0;
    function step() {
      // The order of examples is shared. Only the update rule differs.
      const batch = Array.from({length: 16}, () => points[Math.floor(rng() * points.length)]);
      t++;
      const mBias = 1 - .9 ** t, vBias = 1 - .999 ** t;
      for (const {name, w, m, v, history} of nets) {
        const g = gradient(w, batch);
        for (let i = 0; i < w.length; i++) {
          if (name === 'SGD') w[i] -= rate * g[i];
          else if (name === 'Momentum') {
            m[i] = .9 * m[i] + g[i];
            w[i] -= rate * m[i];
          } else {
            m[i] = .9 * m[i] + .1 * g[i];
            v[i] = .999 * v[i] + .001 * g[i] ** 2;
            w[i] -= rate * (m[i] / mBias) / (Math.sqrt(v[i] / vBias) + 1e-8);
          }
        }
        history.push(loss(w, points));
      }
    }
    return {points, nets, step, get iteration() { return t; }};
  }
  return {trace, trainer, predict, gradient, loss};
})();
if (typeof module !== 'undefined') module.exports = PlayModels;
