function mountOptimizers(root, tr, register) {
  'use strict';
  const $ = id => root.querySelector('#' + id);
  const colors = ['#00f0ff', '#ff4d80', '#fcee0a'];
  const limit = 1500;
  let run, frame = 0, running = false, previous = 0, remainder = 0;
  root.innerHTML = `<div class="bench">
    <div class="stage">
      <div class="stat"><span class="label">${tr('Predictions','Przewidywania')}</span><span class="hint">● ${tr('Training samples','Próbki treningowe')}</span></div>
      <canvas class="fit" role="img" aria-label="${tr('Predictions against training data','Przewidywania i próbki treningowe')}"></canvas>
      <div class="stat"><span class="label">${tr('Mean squared error','Błąd średniokwadratowy')}</span><span class="hint">${tr('Log scale','Skala logarytmiczna')}</span></div>
      <canvas class="loss" role="img" aria-label="${tr('Error over training steps','Zmiana błędu w kolejnych krokach')}"></canvas>
      <p class="hint">${tr('At step zero all three lines overlap. Start training to see them separate.',
        'W kroku zerowym trzy linie się pokrywają. Rozpocznij trening, żeby zobaczyć różnice.')}</p>
    </div>
    <div class="controls">
      <div class="buttons">
        <button id="run" class="primary"></button>
        <button id="single">${tr('Step','Krok')}</button>
        <button id="reset">Reset</button>
      </div>
      <div class="stat"><span>${tr('Step','Krok')}</span><span id="iteration"></span></div>
      <div class="legend">
        <div class="label">${tr('Current MSE','Aktualny błąd MSE')}</div>
        ${['SGD','Momentum','Adam'].map((name,i) => `<div class="stat" style="border-color:${colors[i]}"><span>${name}</span><span id="error${i}"></span></div>`).join('')}
      </div>
      <label><span class="label">${tr('Target curve','Krzywa docelowa')}</span>
        <select id="task">
          <option value="sine">${tr('Sine wave','Sinusoida')}</option>
          <option value="valley">${tr('Parabola','Parabola')}</option>
          <option value="steps">${tr('Smooth step','Łagodny skok')}</option>
        </select>
      </label>
      <div>
        <div class="stat"><label for="rate">${tr('Learning rate','Tempo uczenia')}</label><output id="rateVal"></output></div>
        <input type="range" min="0.005" max="0.04" step="0.005" value="0.02" id="rate">
      </div>
      <div>
        <div class="stat"><label for="speed">${tr('Steps / sec','Kroki / s')}</label><output id="speedVal">80</output></div>
        <input type="range" min="10" max="300" step="10" value="80" id="speed">
      </div>
      <p class="hint">${tr('Changing the curve or learning rate restarts the comparison from the same weights.',
        'Zmiana krzywej lub tempa uczenia zeruje porównanie. Sieci wracają do tych samych wag początkowych.')}</p>
    </div>
  </div>
  <div class="lab-notes">
    <p>${tr('Each network has one input, 12 hidden units with tanh activation and one linear output. At each step all three train on the same 16 draws from 65 points. The graph reports error on all 65 points.',
      'Każda sieć ma jedno wejście, 12 neuronów z aktywacją tanh i jedno wyjście liniowe. W każdym kroku sieci ćwiczą na tych samych 16 losowaniach z 65 punktów. Wykres pokazuje błąd na wszystkich 65 punktach.')}</p>
    <p>${tr('SGD follows the current gradient. Momentum carries part of the previous update forward. Adam also adapts the step size for each parameter. A shared learning rate may favour one method on this particular curve.',
      'SGD korzysta z bieżącego gradientu. Momentum zachowuje część poprzedniego kroku. Adam dodatkowo dobiera krok dla każdego parametru. Wspólne tempo uczenia może sprzyjać jednej z metod na danej krzywej.')}</p>
  </div>`;
  const fit = root.querySelector('.fit'), loss = root.querySelector('.loss');
  function chart(canvas, isLoss) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const width = Math.round(W * dpr), height = Math.round(H * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const left = isLoss ? 54 : 31, top = 14, right = W - 18, bottom = H - 25;
    const extent = Math.max(run.iteration, 100);
    const lo = isLoss ? -6 : -1.5, hi = isLoss ? 0 : 1.5;
    const X = v => left + (right-left) * (isLoss ? v / extent : (v + 1) / 2);
    const Y = v => top + (bottom-top) * (hi-v) / (hi-lo);
    const grid = (x1,y1,x2,y2) => {
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    };
    ctx.fillStyle = '#b6cadd';
    ctx.strokeStyle = '#294252';
    ctx.lineWidth = 1;
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    for (const y of isLoss ? [0,-2,-4,-6] : [-1,0,1]) {
      grid(left,Y(y),right,Y(y));
      ctx.fillText(isLoss ? (y === 0 ? '1' : '1e' + y) : String(y), left - 6, Y(y) + 4);
    }
    ctx.textAlign = 'center';
    for (const x of isLoss ? [0, Math.floor(extent/2), extent] : [-1,-.5,0,.5,1]) {
      grid(X(x),top,X(x),bottom); ctx.fillText(String(x), X(x), bottom + 16);
    }
    ctx.save();
    ctx.beginPath(); ctx.rect(left-2,top,right-left+4,bottom-top); ctx.clip();
    run.nets.forEach(({history,w},i) => {
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = isLoss ? 1.7 : 2.5;
      ctx.beginPath();
      const last = isLoss ? history.length - 1 : 160;
      for (let k=0;k<=last;k++) {
        const x = isLoss ? k : k/80-1;
        const y = isLoss ? Math.log10(Math.max(1e-6,history[k])) : PlayModels.predict(w,x);
        if (!k) ctx.moveTo(X(x),Y(y));
        else ctx.lineTo(X(x),Y(y));
      }
      ctx.stroke();
      if (isLoss) {
        ctx.fillStyle = colors[i];
        ctx.fillRect(X(last)-2,Y(Math.log10(Math.max(1e-6,history[last])))-2,4,4);
      }
    });
    if (!isLoss) {
      ctx.fillStyle = '#edf7ff';
      for (const [x,y] of run.points) {
        ctx.beginPath(); ctx.arc(X(x),Y(y),2,0,Math.PI*2); ctx.fill();
      }
    }
    ctx.restore();
  }
  function draw() {
    chart(fit, false);
    chart(loss, true);
    $('iteration').textContent = run.iteration + ' / ' + limit;
    run.nets.forEach(({history}, i) => $('error'+i).textContent = history.at(-1).toFixed(6));
    $('run').textContent = running ? tr('Pause','Pauza') : run.iteration === limit ? tr('Again','Powtórz') : tr('Start','Start');
    $('single').disabled = run.iteration === limit;
  }
  function stop() {
    cancelAnimationFrame(frame);
    running = false;
    previous = remainder = 0;
  }
  function tick(now) {
    if (!running) return;
    if (previous) remainder += Math.min(now - previous,100) * Number($('speed').value) / 1000;
    previous = now;
    if (remainder >= 1) {
      while (remainder >= 1 && run.iteration < limit) { run.step(); remainder--; }
      if (run.iteration === limit) stop();
      draw();
    }
    if (running) frame = requestAnimationFrame(tick);
  }
  function reset() {
    stop();
    const rate = Number($('rate').value);
    run = PlayModels.trainer($('task').value,rate);
    $('rateVal').textContent = rate.toFixed(3);
    draw();
  }
  $('run').onclick = () => {
    if (running) stop();
    else {
      if (run.iteration === limit) reset();
      running = true;
      frame = requestAnimationFrame(tick);
    }
    draw();
  };
  $('single').onclick = () => { stop(); run.step(); draw(); };
  $('reset').onclick = $('task').onchange = $('rate').oninput = reset;
  $('speed').oninput = () => $('speedVal').textContent = $('speed').value;
  reset();
  // The initial weights and every mini-batch are deterministic for this seed.
  register?.(() => ({
    task: $('task').value, rate: Number($('rate').value), speed: Number($('speed').value), step: run.iteration
  }), ({task, rate, speed, step}) => {
    if (!['sine','valley','steps'].includes(task) || !Number.isFinite(rate) || rate < .005 ||
        rate > .04 || Math.round(rate * 200) / 200 !== rate || !Number.isInteger(speed) || speed < 10 ||
        speed > 300 || speed % 10 || !Number.isInteger(step) || step < 0 || step > limit) throw Error();
    const saved = PlayModels.trainer(task, rate);
    while (saved.iteration < step) saved.step();
    stop();
    run = saved;
    $('task').value = task;
    $('rate').value = rate;
    $('rateVal').textContent = rate.toFixed(3);
    $('speed').value = speed;
    $('speedVal').textContent = speed;
    draw();
  });
  const observer = new ResizeObserver(draw);
  observer.observe(fit); observer.observe(loss);
  return () => { stop(); observer.disconnect(); };
}
