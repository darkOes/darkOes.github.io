// Three independent simulations. All training and rendering happen on this page.
(() => {
  'use strict';
  const W = 760, H = 480, TAU = Math.PI * 2;
  const yellow = '#fcee0a', cyan = '#00f0ff', red = '#ff4d80', white = '#edfbff';
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const rand = (m = 1) => Math.random() * m;
  const wrap = (n, size) => (n + size) % size;
  const shortest = (n, size) => n > size / 2 ? n - size : n < -size / 2 ? n + size : n;

  function line(c, x, y, a, b, color, width = 1) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(a, b);
    c.lineWidth = width; c.strokeStyle = color; c.stroke();
  }
  function circle(c, x, y, r, color, width = 1) {
    c.beginPath(); c.arc(x, y, r, 0, TAU);
    c.lineWidth = width; c.strokeStyle = color; c.stroke();
  }
  function grid(c) {
    c.fillStyle = '#06101a'; c.fillRect(0, 0, W, H);
    c.beginPath();
    for (let x = 20; x < W; x += 40) { c.moveTo(x, 0); c.lineTo(x, H); }
    for (let y = 0; y <= H; y += 40) { c.moveTo(0, y); c.lineTo(W, y); }
    c.strokeStyle = '#102636'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#295067';
    for (let x = 20; x < W; x += 80) for (let y = 0; y <= H; y += 80) c.fillRect(x - 1, y - 1, 3, 3);
  }
  function beacon(c, x, y, radius, color) {
    c.fillStyle = color + '1a'; c.beginPath(); c.arc(x, y, radius, 0, TAU); c.fill();
    circle(c, x, y, radius, color, 2.5);
    circle(c, x, y, radius * .55, color + '99', 1.5);
    for (const sign of [-1, 1]) {
      line(c, x + sign * (radius - 6), y, x + sign * (radius + 8), y, color, 3);
      line(c, x, y + sign * (radius - 6), x, y + sign * (radius + 8), color, 3);
    }
    c.fillStyle = color; c.fillRect(x - 2, y - 2, 4, 4);
  }

  // Projection onto an oval. Distance s measures clockwise progress around the centerline.
  const L = 228, R = W - L, Y = H / 2, radius = 166, lane = 38;
  const straight = R - L, half = straight + Math.PI * radius, lap = 2 * half;
  function sense(x, y, heading) {
    const dx = x - clamp(x, L, R), dy = y - Y;
    const angle = Math.atan2(dy, dx) + Math.PI / 2;
    let s;
    if (x > R) s = straight + angle * radius;
    else if (x < L) s = half + straight + (wrap(angle, TAU) - Math.PI) * radius;
    else s = dy < 0 ? x - L : half + R - x;
    const offset = Math.hypot(dx, dy) - radius;
    const error = shortest(heading - angle, TAU);
    const bend = wrap(s + 14, half) > straight ? 1 : 0;
    const bin = clamp(Math.round(offset / 12), -3, 3);
    const yaw = clamp(Math.round(error / .105), -6, 6);
    return { s, offset, error, angle, state: ((bin + 3) * 13 + yaw + 6) * 2 + bend };
  }
  function newCar() {
    return { x: L, y: Y - radius, heading: 0, progress: 0, action: 1, sensor: sense(L, Y - radius, 0) };
  }
  class Driver {
    constructor() {
      this.q = Array.from({ length: 7 * 13 * 2 }, () => new Float32Array(3));
      this.car = newCar();
      this.trials = this.wins = this.best = 0;
      this.alpha = .35;
      this.exploration = .08;
      this.trace = [];
    }
    step() {
      const car = this.car, prev = car.sensor, q = this.q[prev.state];
      // Epsilon-greedy exploration. New states start with no preferred direction.
      const action = rand() < this.exploration || (q[0] === q[1] && q[1] === q[2])
        ? Math.floor(rand(3)) : q.indexOf(Math.max(...q));
      car.action = action;
      car.heading = shortest(car.heading + (action - 1) * .105, TAU);
      car.x += Math.cos(car.heading) * 8;
      car.y += Math.sin(car.heading) * 8;
      const next = car.sensor = sense(car.x, car.y, car.heading);
      const delta = shortest(next.s - prev.s, lap);
      car.progress += delta;
      this.trace.push([car.x, car.y]);
      const crash = Math.abs(next.offset) > lane - 6 || Math.abs(next.error) > .69;
      const won = !crash && car.progress >= lap;
      const done = crash || won;
      const reward = crash ? -12 : won ? 12 : delta / 8 - Math.abs(next.offset) / 24 - Math.abs(next.error) * 3;
      const target = reward + (done ? 0 : .92 * Math.max(...this.q[next.state]));
      q[action] += this.alpha * (target - q[action]);
      this.best = Math.max(this.best, Math.min(100, Math.floor(100 * car.progress / lap)));
      if (done) {
        this.trials++;
        if (won) this.wins++;
        this.last = { trace: this.trace, won };
        this.trace = [];
        this.car = newCar();
      }
    }
    practice(count) {
      const end = this.trials + count;
      while (this.trials < end) this.step();
    }
  }
  function road(c) {
    grid(c);
    c.beginPath(); c.moveTo(L, Y - radius); c.lineTo(R, Y - radius);
    c.arc(R, Y, radius, -Math.PI / 2, Math.PI / 2);
    c.lineTo(L, Y + radius); c.arc(L, Y, radius, Math.PI / 2, Math.PI * 1.5); c.closePath();
    for (const [width, color, dash] of [[88, '#153549', []], [84, cyan, [18, 12]], [78, '#395064', []],
      [76, '#13202d', []], [2, '#567083', [14, 14]]]) {
      c.lineWidth = width; c.setLineDash(dash); c.strokeStyle = color; c.stroke();
    }
    c.setLineDash([]);
    for (let i = 0; i < 10; i++) {
      c.fillStyle = '#e0edff';
      c.fillRect(L - 7 + (i % 2) * 7, Y - radius - 35 + i * 7, 7, 7);
    }
  }
  function drawDriving(c, d, t) {
    road(c);
    if (d.last) {
      c.beginPath();
      for (const [x, y] of d.last.trace) c.lineTo(x, y);
      c.lineWidth = 3; c.strokeStyle = d.last.won ? '#00f0ff77' : '#ff4d8077'; c.stroke();
    }
    const car = d.car, s = car.sensor;
    c.beginPath(); for (const [x, y] of d.trace) c.lineTo(x, y);
    c.lineWidth = 3; c.strokeStyle = yellow; c.stroke();
    const ax = Math.sin(s.angle) * s.offset, ay = -Math.cos(s.angle) * s.offset;
    line(c, car.x, car.y, car.x - ax, car.y - ay, white, 2);
    c.save(); c.translate(car.x, car.y); c.rotate(car.heading);
    c.fillStyle = '#fcee0a33';
    c.beginPath(); c.moveTo(12, -6); c.lineTo(58, -16); c.lineTo(58, 16); c.lineTo(12, 6); c.fill();
    c.fillStyle = '#070a0c'; c.fillRect(-15, -10, 30, 20);
    c.fillStyle = yellow; c.fillRect(-15, -7, 30, 14); c.fillRect(-9, -9, 15, 18);
    c.fillStyle = '#002434'; c.fillRect(-7, -6, 4, 12); c.fillRect(1, -6, 6, 12);
    c.fillStyle = white; c.fillRect(13, -7, 3, 5); c.fillRect(13, 2, 3, 5);
    c.fillStyle = red; c.fillRect(-16, -7, 3, 5); c.fillRect(-16, 2, 3, 5); c.restore();
    c.textAlign = 'center'; c.fillStyle = white; c.font = 'bold 36px monospace';
    c.fillText(Math.floor(100 * car.progress / lap) + '%', W / 2, 193);
    c.fillStyle = '#193343'; c.fillRect(218, 210, 324, 5);
    c.fillStyle = yellow; c.fillRect(218, 210, 324 * car.progress / lap, 5);
    c.font = '18px monospace'; c.fillStyle = '#a3b3c2';
    c.fillText(t('Q · next move', 'Q · następny ruch'), W / 2, 248);
    const q = d.q[s.state], max = Math.max(...q);
    q.forEach((v, i) => {
      c.fillStyle = v === max ? cyan : '#99afbe'; c.font = 'bold 23px monospace';
      c.fillText(['← ', '↑ ', '→ '][i] + v.toFixed(1), W / 2 + (i - 1) * 132, 285);
    });
  }

  // Eight genes encode the altitude at consecutive waypoints. Interpolation gives
  // a smooth path. Selection only uses the distance actually flown before impact.
  const start = 46, finish = 710, stepX = (finish - start) / 8;
  const walls = [[start + stepX * 2, 170, H], [start + stepX * 5, 0, 282]];
  const altitude = () => 26 + rand(H - 52);
  const population = 56;
  class Flights {
    constructor() {
      this.y = 174;
      this.mutation = .14;
      this.gen = 1;
      this.members = Array.from({ length: population }, () => this.launch(Array.from({ length: 8 }, altitude)));
      this.time = 0;
    }
    launch(dna) {
      const path = [[start, Y, 0]];
      let x = start, y = Y, time = 0, crash = false;
      for (let i = 0; i < dna.length && !crash; i++) {
        const from = i ? dna[i - 1] : Y;
        for (let j = 1; j <= 12; j++) {
          const u = j / 12;
          const nx = start + stepX * (i + u), ny = from + (dna[i] - from) * u * u * (3 - 2 * u);
          time += Math.hypot(nx - x, ny - y) / 9;
          x = nx; y = ny;
          path.push([x, y, time]);
          crash = walls.some(([cx, low, high]) => Math.abs(x - cx) <= 12 && y >= low - 3 && y <= high + 3);
          if (crash) break;
        }
      }
      return this.evaluate({ dna, path, time, crash });
    }
    evaluate(m) {
      const [x, y] = m.path[m.path.length - 1];
      m.miss = Math.hypot(finish - x, this.y - y);
      m.landed = m.miss <= 25;
      m.score = (m.landed ? 200 : 0) - m.miss - m.time * .24;
      m.index = 0;
      return m;
    }
    moveTarget(y) {
      this.y = clamp(y, 36, H - 36);
      for (const m of this.members) this.evaluate(m);
      this.result = null;
      this.time = 0;
    }
    breed() {
      const prev = this.members;
      const pick = () => prev[Math.floor(rand(population))];
      function tournament() {
        let parent = pick();
        for (let j = 0; j < 3; j++) {
          const other = pick(); if (other.score > parent.score) parent = other;
        }
        return parent.dna;
      }
      const elite = prev.reduce((a, b) => a.score > b.score ? a : b);
      this.result = {
        hits: prev.filter(m => m.landed).length,
        miss: Math.min(...prev.map(m => m.miss))
      };
      this.members = [this.launch(elite.dna)];
      while (this.members.length < population) {
        const a = tournament(), b = tournament();
        const child = a.map((gene, i) => {
          let v = rand() < .5 ? gene : b[i];
          if (rand() < this.mutation) v = rand() < .16 ? altitude() : clamp(v + rand(144) - 72, 22, H - 22);
          return v;
        });
        this.members.push(this.launch(child));
      }
      this.time = 0;
      this.gen++;
    }
    step() {
      this.time++;
      let complete = true;
      for (const m of this.members) {
        while (m.index + 1 < m.path.length && m.path[m.index + 1][2] <= this.time) m.index++;
        if (m.time + 16 > this.time) complete = false;
      }
      if (complete) this.breed();
    }
  }
  function drawFlights(c, sim) {
    grid(c);
    for (const [x, low, high] of walls) {
      c.fillStyle = '#400f28'; c.fillRect(x - 9, low, 18, high - low);
      for (let y = low + 9; y < high; y += 14) line(c, x - 8, y, x + 8, y - 8, '#b63262', 4);
      c.strokeStyle = red; c.lineWidth = 2; c.strokeRect(x - 9, low, 18, high - low);
    }
    line(c, finish, 24, finish, H - 24, '#436479', 2);
    beacon(c, finish, sim.y, 25, yellow);
    circle(c, start, Y, 13, cyan, 2);
    if (sim.gen > 1) {
      const champion = sim.members[0];
      c.beginPath(); c.setLineDash([6, 6]); c.strokeStyle = '#fcee0a96'; c.lineWidth = 2;
      for (const [x, y] of champion.path) c.lineTo(x, y);
      c.stroke(); c.setLineDash([]);
      for (let j = 12; j < champion.path.length; j += 12) {
        const [x, y] = champion.path[j];
        circle(c, x, y, 4, yellow, 2);
      }
    }
    for (let i = population - 1; i >= 0; i--) {
      const m = sim.members[i], elite = i === 0 && sim.gen > 1;
      const done = sim.time >= m.time;
      const color = elite ? yellow : done && m.crash ? red : done && m.landed ? '#5dff9f' : cyan;
      const [px, py, t0] = m.path[m.index], [nx, ny, t1] = m.path[m.index + 1] || m.path[m.index];
      const u = done ? 0 : (sim.time - t0) / (t1 - t0);
      const x = px + u * (nx - px), y = py + u * (ny - py);
      c.beginPath();
      for (let j = 0; j <= m.index; j++) c.lineTo(m.path[j][0], m.path[j][1]);
      c.lineTo(x, y);
      c.lineWidth = elite ? 3 : 1.5; c.strokeStyle = elite ? yellow : color + '34'; c.stroke();
      if (done && m.crash) {
        line(c, x - 4, y - 4, x + 4, y + 4, red, 2);
        line(c, x + 4, y - 4, x - 4, y + 4, red, 2);
      } else {
        c.save(); c.translate(x, y); c.rotate(Math.atan2(ny - py, nx - px));
        c.fillStyle = color; c.beginPath(); c.moveTo(10, 0); c.lineTo(-7, -5);
        c.lineTo(-4, 0); c.lineTo(-7, 5); c.closePath(); c.fill(); c.restore();
      }
    }
  }

  // Reynolds-style steering. A spatial grid bounds the neighbour search, and
  // velocities are committed together so no agent reacts to a half-updated flock.
  const cell = 76, cols = W / cell, rows = 6, cellY = H / rows;
  function bird() {
    const theta = rand(TAU);
    return { x: rand(W), y: rand(H), vx: 2 * Math.cos(theta), vy: 2 * Math.sin(theta) };
  }
  class Flock {
    constructor() {
      this.x = W * .66; this.y = H * .45; this.mode = 1;
      this.separate = 1.3; this.align = 1; this.cohere = .65;
      this.agents = Array.from({ length: 128 }, bird);
      this.cells = Array.from({ length: cols * rows }, () => []);
      this.unison = 0;
    }
    resize(count) {
      while (this.agents.length < count) this.agents.push(bird());
      this.agents.length = count;
    }
    step() {
      for (const bucket of this.cells) bucket.length = 0;
      for (const a of this.agents) {
        a.i = Math.floor(a.x / cell); a.j = Math.floor(a.y / cellY);
        this.cells[a.i + cols * a.j].push(a);
      }
      let sumX = 0, sumY = 0;
      for (const a of this.agents) {
        let sx = 0, sy = 0, ax = 0, ay = 0, cx = 0, cy = 0, n = 0;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
          const bucket = this.cells[wrap(a.i + i, cols) + cols * wrap(a.j + j, rows)];
          for (const b of bucket) {
            if (a === b) continue;
            const dx = shortest(b.x - a.x, W), dy = shortest(b.y - a.y, H);
            const d2 = dx * dx + dy * dy;
            if (d2 >= cell * cell) continue;
            if (d2 < 24 * 24) {
              const force = (1 - d2 / 576) / (d2 + 1);
              sx -= dx * force; sy -= dy * force;
            }
            ax += b.vx; ay += b.vy;
            cx += dx; cy += dy; n++;
          }
        }
        const dx = shortest(this.x - a.x, W), dy = shortest(this.y - a.y, H);
        const pull = this.mode * .09 / Math.max(34, Math.hypot(dx, dy));
        let fx = sx * this.separate + dx * pull, fy = sy * this.separate + dy * pull;
        if (n) {
          fx += (ax / n - a.vx) * .06 * this.align + cx / n * .005 * this.cohere;
          fy += (ay / n - a.vy) * .06 * this.align + cy / n * .005 * this.cohere;
        }
        const f = Math.max(1, Math.hypot(fx, fy) / .2);
        const x = a.vx + fx / f, y = a.vy + fy / f, len = Math.hypot(x, y);
        const scale = clamp(len, 1.6, 3.2) / len;
        a.nx = x * scale; a.ny = y * scale;
        sumX += x / len; sumY += y / len;
      }
      for (const a of this.agents) {
        a.vx = a.nx; a.vy = a.ny;
        a.x = wrap(a.x + a.vx, W); a.y = wrap(a.y + a.vy, H);
      }
      this.unison = Math.round(100 * Math.hypot(sumX, sumY) / this.agents.length);
    }
  }
  function drawFlock(c, sim) {
    grid(c);
    beacon(c, sim.x, sim.y, 18, sim.mode > 0 ? yellow : red);
    for (const a of sim.agents) {
      const speed = Math.hypot(a.vx, a.vy);
      const x = a.vx / speed, y = a.vy / speed;
      const color = speed > 2.85 ? white : speed > 2 ? cyan : '#34aaff';
      line(c, a.x, a.y, a.x - a.vx * 9, a.y - a.vy * 9, color + '33', 2);
      c.fillStyle = color;
      c.beginPath(); c.moveTo(a.x + 9 * x, a.y + 9 * y);
      c.lineTo(a.x - 6 * x + 5 * y, a.y - 6 * y - 5 * x);
      c.lineTo(a.x - 3 * x, a.y - 3 * y);
      c.lineTo(a.x - 6 * x - 5 * y, a.y - 6 * y + 5 * x);
      c.closePath(); c.fill();
    }
  }

  window.mountSimulation = function (id, root, pl) {
    const t = (en, polish) => pl ? polish : en;
    const driving = id === 'driving', flight = id === 'evolution';
    const Model = driving ? Driver : flight ? Flights : Flock;
    const draw = driving ? drawDriving : flight ? drawFlights : drawFlock;
    let sim = new Model(), speed = 1;
    let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, last = 0, bucket = 0, report = 0, visible = true;
    const listeners = new AbortController();
    const on = (el, type, fn) => el.addEventListener(type, fn, { signal: listeners.signal });
    const node = (parent, tag, cls, text) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text) el.textContent = text;
      parent.append(el);
      return el;
    };
    const bench = node(root, 'div', 'bench');
    const stage = node(bench, 'div', 'stage');
    const canvas = node(stage, 'canvas');
    const scale = clamp(window.devicePixelRatio || 1, 1, 2);
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(canvas.width / W, canvas.height / H);
    const hint = node(stage, 'p', 'hint');
    hint.style.marginTop = '12px';
    const controls = node(bench, 'div', 'controls');
    const buttons = node(controls, 'div', 'buttons');
    const stats = node(controls, 'div', 'legend');
    const sliders = [];
    const outputs = [];
    const notes = node(root, 'div', 'lab-notes');
    function note(heading, text) {
      const p = node(notes, 'p'); node(p, 'b', '', heading + ' '); p.append(text);
    }
    function button(parent, text, click, primary) {
      const b = node(parent, 'button', primary ? 'primary' : '', text);
      b.type = 'button'; on(b, 'click', click); return b;
    }
    function stat(label, get) {
      const row = node(stats, 'div', 'stat');
      row.style.borderColor = [cyan, yellow, red][outputs.length];
      node(row, 'span', '', label);
      const output = node(row, 'output');
      output.setAttribute('aria-live', 'off');
      outputs.push(() => {
        const value = String(get());
        if (output.value !== value) output.value = value;
      });
    }
    function slider(label, lo, hi, step, initial, unit, set) {
      const wrap = node(controls, 'label');
      const row = node(wrap, 'span', 'stat');
      node(row, 'span', '', label);
      const value = node(row, 'span');
      value.style.color = yellow;
      const input = node(wrap, 'input');
      input.type = 'range'; input.min = lo; input.max = hi; input.step = step;
      input.setAttribute('aria-label', label);
      const read = () => {
        value.textContent = input.value + unit;
        input.setAttribute('aria-valuetext', value.textContent);
        set(Number(input.value));
      };
      on(input, 'input', () => { read(); paint(); });
      sliders.push(() => { input.value = initial; read(); });
    }
    function paint() {
      draw(ctx, sim, t);
      outputs.forEach(fn => fn());
    }
    function loop(now) {
      const dt = last ? Math.min(75, now - last) : 0;
      last = now;
      bucket += dt * speed * (driving ? 48 : 60) / 1000;
      if (bucket >= 1) {
        while (bucket >= 1) { sim.step(); bucket--; }
        draw(ctx, sim, t);
        if (now - report > 100) { outputs.forEach(fn => fn()); report = now; }
      }
      raf = requestAnimationFrame(loop);
    }
    function sync() {
      cancelAnimationFrame(raf); last = 0;
      pause.textContent = paused ? t('Run', 'Uruchom') : t('Pause', 'Pauza');
      if (!paused && visible && !document.hidden) raf = requestAnimationFrame(loop);
      paint();
    }
    const pause = button(buttons, '', () => { paused = !paused; sync(); }, true);
    button(buttons, t('Reset', 'Od nowa'), () => {
      sim = new Model(); bucket = 0;
      sliders.forEach(fn => fn()); sync();
    });
    if (driving) {
      canvas.setAttribute('aria-label', t('Training circuit, lap progress and values for left, straight and right.',
        'Tor treningowy, postęp okrążenia i wartości dla jazdy w lewo, prosto i w prawo.'));
      hint.textContent = t('Yellow shows the current attempt. The last run is cyan for a full lap or pink for a mistake.',
        'Żółty ślad pokazuje bieżącą próbę. Poprzedni przejazd ma kolor turkusowy po pełnym okrążeniu lub różowy po błędzie.');
      stat(t('Attempts', 'Ukończone próby'), () => sim.trials);
      stat(t('Full laps', 'Pełne okrążenia'), () => sim.wins);
      stat(t('Best distance', 'Najlepszy wynik'), () => sim.best + '%');
      slider(t('Exploration', 'Eksploracja'), 0, 60, 1, 8, '%', n => sim.exploration = n / 100);
      slider(t('Learning rate', 'Tempo uczenia'), 5, 95, 5, 35, '%', n => sim.alpha = n / 100);
      button(controls, t('Train 25 attempts', 'Trenuj 25 prób'), () => { sim.practice(25); paint(); });
      note(t('Learning signal.', 'Sygnał uczenia.'), t(
        'The car earns points for going forward and loses points for drifting away from the center. A sharp turn away from the track ends the attempt.',
        'Auto zdobywa punkty za jazdę do przodu i traci je, gdy oddala się od środka pasa. Zbyt duże odchylenie od kierunku toru kończy próbę.'));
      note(t('Try this.', 'Wypróbuj.'), t(
        'Train 25 attempts, then set exploration to zero. The car now favors the highest Q-value for its position, heading and the bend ahead.',
        'Przeprowadź 25 prób i ustaw eksplorację na zero. Auto wybierze najwyższą wartość Q dla bieżącego położenia, kierunku i zakrętu przed nim.'));
    } else if (flight) {
      hint.textContent = t('Drag the target up or down, or use ↑ ↓ on the canvas. The yellow dots mark the previous winner’s genes. Moving the target restarts this flight.',
        'Przeciągnij cel w pionie lub użyj ↑ ↓ na planszy. Żółte punkty pokazują geny zwycięzcy poprzedniej rundy. Zmiana celu rozpoczyna lot od nowa.');
      stat(t('Generation', 'Pokolenie'), () => sim.gen);
      stat(t('Last round hits', 'Ostatnie trafienia'), () => sim.result ? sim.result.hits + '/' + population : '–');
      stat(t('Closest to center', 'Najbliżej środka'), () => sim.result ? sim.result.miss.toFixed(1).replace('.', pl ? ',' : '.') + ' px' : '–');
      slider(t('Mutation rate', 'Szansa mutacji'), 0, 100, 1, 14, '%', n => sim.mutation = n / 100);
      button(controls, t('Skip 10 generations', 'Pomiń 10 pokoleń'), () => {
        for (let i = 0; i < 10; i++) sim.breed();
        paint();
      });
      note(t('Flight DNA.', 'DNA lotu.'), t(
        'Eight genes set altitudes along the route. Short flights ending near the bullseye score highest. The winner survives and other gliders inherit a mix of two plans.',
        'Osiem genów określa wysokość na trasie. Najwięcej punktów dają krótkie loty blisko środka celu. Zwycięzca zostaje, a pozostałe szybowce dziedziczą mieszankę dwóch planów.'));
      note(t('Try this.', 'Wypróbuj.'), t(
        'Set mutation to zero after ten generations and move the target. Restore mutation to introduce new altitudes and watch the hit count.',
        'Po dziesięciu pokoleniach wyłącz mutacje i przesuń cel. Włącz mutacje, aby wprowadzić nowe wysokości, i obserwuj liczbę trafień.'));
    } else {
      hint.textContent = t('Drag the beacon or use arrow keys on the canvas. Yellow attracts, pink repels. A bird leaving one edge returns on the other.',
        'Przeciągnij punkt lub użyj strzałek na planszy. Żółty punkt przyciąga, różowy odpycha. Ptaki wylatujące poza planszę wracają po drugiej stronie.');
      stat(t('Shared direction', 'Zgodność kierunku'), () => sim.unison + '%');
      const modes = node(controls, 'div', 'buttons');
      const attract = button(modes, t('Attract', 'Przyciągaj'), () => mode(1));
      const repel = button(modes, t('Repel', 'Odpychaj'), () => mode(-1));
      function mode(value) {
        sim.mode = value;
        attract.setAttribute('aria-pressed', String(value === 1));
        repel.setAttribute('aria-pressed', String(value === -1));
        paint();
      }
      sliders.push(() => mode(1));
      slider(t('Flock size', 'Liczba ptaków'), 16, 224, 8, 128, '', n => sim.resize(n));
      slider(t('Separation', 'Unikanie zderzeń'), 0, 250, 5, 130, '%', n => sim.separate = n / 100);
      slider(t('Alignment', 'Wyrównanie kursu'), 0, 250, 5, 100, '%', n => sim.align = n / 100);
      slider(t('Cohesion', 'Spójność'), 0, 250, 5, 65, '%', n => sim.cohere = n / 100);
      note(t('Local rules.', 'Lokalne reguły.'), t(
        'Each bird avoids collisions, matches nearby velocities and turns toward its neighbors. The beacon adds one external force.',
        'Każdy ptak unika zderzeń, dopasowuje prędkość do sąsiadów i skręca w ich stronę. Punkt na planszy dodaje siłę zewnętrzną.'));
      note(t('Try this.', 'Wypróbuj.'), t(
        'Turn off alignment, then increase it. Shared direction reaches 100% when all birds fly the same way, regardless of speed.',
        'Wyłącz wyrównanie kursu, a potem je zwiększ. Zgodność wynosi 100%, gdy wszystkie ptaki lecą w tym samym kierunku, niezależnie od prędkości.'));
    }
    if (driving || flight) slider(t('Simulation speed', 'Szybkość symulacji'), 1, 8, 1, 1, '×', n => speed = n);
    if (!driving) {
      canvas.tabIndex = 0;
      canvas.style.touchAction = 'none'; canvas.style.cursor = 'crosshair';
      canvas.setAttribute('aria-label', hint.textContent);
      function move(x, y) {
        if (flight) sim.moveTarget(y);
        else { sim.x = clamp(x, 20, W - 20); sim.y = clamp(y, 20, H - 20); }
        paint();
      }
      function drag(e) {
        const b = canvas.getBoundingClientRect();
        move((e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H);
      }
      on(canvas, 'pointerdown', e => {
        if (!e.isPrimary || e.button !== 0) return;
        canvas.setPointerCapture(e.pointerId); drag(e);
      });
      on(canvas, 'pointermove', e => { if (canvas.hasPointerCapture(e.pointerId)) drag(e); });
      on(canvas, 'keydown', e => {
        const dx = (e.key === 'ArrowRight') - (e.key === 'ArrowLeft');
        const dy = (e.key === 'ArrowDown') - (e.key === 'ArrowUp');
        if ((!dx || flight) && !dy) return;
        e.preventDefault(); move(flight ? finish : sim.x + 12 * dx, sim.y + 12 * dy);
      });
    }
    sliders.forEach(fn => fn());
    on(document, 'visibilitychange', sync);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(canvas);
    sync();
    return () => {
      visible = false;
      observer.disconnect();
      listeners.abort();
      cancelAnimationFrame(raf);
    };
  };
})();
