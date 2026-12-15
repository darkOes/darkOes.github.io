let ghostModel;
function mountAttention(root, tr, register) {
  'use strict';
  const $ = id => root.querySelector('#' + id);
  const mark = ch => ch === ' ' ? '·' : ch === '\n' ? '↵' : ch;
  const percent = v => (v * 100).toFixed(1) + '%';
  const max = 24;
  let active = true, observer, model, text, rows, row, layer = 3, cell;
  async function load() {
    root.innerHTML = '<p class="hint" role="status">' + tr('Loading GHOST weights…', 'Wczytuję wagi GHOST…') + '</p>';
    try {
      ghostModel ??= Ghost.load('../ghost/');
      model = await ghostModel;
      if (!active) return;
      if (!(model.selfTest() < .01)) throw new Error('Model verification failed');
    } catch {
      ghostModel = null;
      if (!active) return;
      root.innerHTML = `<div class="error" role="alert">
        <p>${tr('Could not verify the local model. Open this page over HTTP and check your connection.',
        'Nie udało się sprawdzić modelu. Otwórz stronę przez HTTP i sprawdź połączenie.')}</p>
        <button>${tr('Try again', 'Spróbuj ponownie')}</button></div>`;
      root.querySelector('button').onclick = load;
      return;
    }
    root.innerHTML = `<div class="bench">
      <div class="stage">
        <div class="stat"><label class="label" for="prompt">${tr('English text', 'Tekst po angielsku')}</label><output id="count"></output></div>
        <div class="prompt">
          <textarea id="prompt" rows="1" autocomplete="off" spellcheck="false" maxlength="24" aria-describedby="reason">The Time Traveller</textarea>
          <button type="button" id="example">${tr('New example', 'Inny przykład')}</button>
        </div>
        <p id="reason" class="hint" role="status"></p>
        <div class="stat"><span class="label">${tr('Attention', 'Uwaga')}</span>
          <span class="hint">0% <i class="key"></i> 100%</span></div>
        <canvas class="matrix" role="img" aria-label="${tr('Causal attention by character position', 'Wagi uwagi na kolejnych pozycjach')}"></canvas>
        <div class="stat"><span>${tr('Strongest weight', 'Najwyższa waga')}</span><output id="strong"></output></div>
        <p class="hint">${tr('Pick a row to inspect a prediction. Brighter cells carry more attention, averaged over four heads.',
          'Wybierz wiersz, aby zbadać prognozę. Jaśniejsze pola oznaczają większą wagę uwagi, uśrednioną z czterech głów.')}</p>
      </div>
      <div class="controls">
        <div>
          <span class="label" id="layers">${tr('Layer', 'Warstwa')}</span>
          <div class="buttons" role="group" aria-labelledby="layers" id="layersBtns"></div>
        </div>
        <div>
          <div class="stat"><label for="row">${tr('Row', 'Wiersz')}</label><output id="position"></output></div>
          <input type="range" id="row" min="1" step="1">
        </div>
        <div>
          <span class="label">${tr('Next character', 'Następny znak')}</span>
          <div class="predictions"></div>
          <p class="hint">${tr('Choose a prediction to replace everything after the selected row.', 'Wybierz znak, aby zastąpić nim tekst po zaznaczonym wierszu.')}</p>
        </div>
        <button type="button" id="sample" class="primary">${tr('Sample one character', 'Wylosuj znak')}</button>
      </div>
    </div>
    <div class="lab-notes">
      <p>${tr('GHOST predicts one character from a vocabulary of 75. This view keeps the latest 24 characters to make the grid readable. The full model uses up to 128.',
      'GHOST przewiduje jeden z 75 znaków. Dla czytelności siatki ten widok zachowuje ostatnie 24 znaki. Pełny model obsługuje do 128.')}
      <a href="../ghost/">${tr('Full model ▸', 'Pełny model ▸')}</a></p>
      <p>${tr('A row can attend to itself and earlier columns. Layer selection changes the heatmap. The probabilities always come from the final layer. A dot · marks a space, ↵ a line break.',
      'Każdy wiersz widzi siebie i wcześniejsze kolumny. Zmiana warstwy wpływa na mapę uwagi. Prawdopodobieństwa pochodzą zawsze z ostatniej warstwy. Kropka · oznacza spację, a ↵ koniec wiersza.')}
      <a href="../logs/#ghost">${tr('How memory works', 'Jak działa pamięć')}</a></p>
    </div>`;
    const prompt = $('prompt'), canvas = root.querySelector('canvas'), slider = $('row');
    const predictions = root.querySelector('.predictions');
    for (let i = 0; i < model.config.n_layer; i++) {
      const button = document.createElement('button');
      button.textContent = i + 1;
      button.onclick = () => { layer = i; render(); };
      $('layersBtns').appendChild(button);
    }
    // Keep the five buttons mounted so keyboard focus survives successive picks.
    for (let i = 0; i < 5; i++) {
      const button = document.createElement('button');
      button.innerHTML = '<b></b><i></i><span></span>';
      button.onclick = () => append(Number(button.dataset.index));
      predictions.appendChild(button);
    }
    function append(index) {
      prompt.value = (text.slice(0, row + 1) + model.vocab[index]).slice(-max);
      inspect();
      prompt.scrollLeft = prompt.scrollWidth;
      prompt.scrollTop = prompt.scrollHeight;
    }
    function inspect() {
      text = model.clean(prompt.value).slice(-max);
      $('count').textContent = text.length + ' / ' + max;
      $('reason').textContent = !text.length ? tr('Enter at least one supported character.', 'Wpisz co najmniej jeden obsługiwany znak.')
        : text !== prompt.value ? tr('Only characters in the model vocabulary are shown.', 'Siatka pokazuje tylko znaki ze słownika modelu.') : '';
      slider.disabled = !text.length;
      $('sample').disabled = !text.length;
      predictions.hidden = !text.length;
      rows = PlayModels.trace(model, text);
      row = text.length - 1;
      slider.value = slider.max = Math.max(1, text.length);
      render();
    }
    function render() {
      [...$('layersBtns').children].forEach((btn, i) => btn.setAttribute('aria-pressed', i === layer));
      $('position').textContent = text.length ? (row + 1) + ' / ' + text.length : '–';
      if (text.length) {
        const {probabilities, attention} = rows[row];
        const best = attention[layer].indexOf(Math.max(...attention[layer]));
        $('strong').textContent = '#' + (best + 1) + ' [' + mark(text[best]) + '] · ' + percent(attention[layer][best]);
        const order = Array.from(probabilities.keys()).sort((a,b) => probabilities[b] - probabilities[a]);
        [...predictions.children].forEach((btn, i) => {
          const index = order[i], prob = probabilities[index], ch = model.vocab[index];
          btn.dataset.index = index;
          btn.children[0].textContent = mark(ch);
          btn.style.setProperty('--pct', prob * 100 + '%');
          btn.children[2].textContent = percent(prob);
          const spoken = ch === ' ' ? tr('Space', 'Spacja') : ch === '\n' ? tr('Line break', 'Koniec wiersza') : ch;
          btn.setAttribute('aria-label', spoken + ', ' + percent(prob));
        });
      } else $('strong').textContent = '–';
      draw();
    }
    function draw() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth, height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      const n = rows.length;
      if (!n) return;
      const g = canvas.getContext('2d');
      g.scale(dpr, dpr);
      const left = 20, top = 23, dx = (width - left - 2) / n, dy = (height - top - 2) / n;
      cell = {top,dy};
      g.font = Math.max(9, Math.min(15, dx - 1, dy - 1)) + 'px monospace';
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      for (let i = 0; i < n; i++) {
        const y = top + i * dy;
        g.fillStyle = i === row ? '#fcee0a' : '#c3d5e0';
        g.fillText(mark(text[i]), left + (i + .5) * dx, 9);
        g.fillText(mark(text[i]), 8, y + dy / 2);
        for (let j = 0; j < n; j++) {
          const x = left + j * dx;
          g.fillStyle = j > i ? '#0d1923' : 'rgba(0,240,255,' + (.055 + .945 * Math.sqrt(rows[i].attention[layer][j])) + ')';
          g.fillRect(x+1, y+1, Math.max(1,dx-2), Math.max(1,dy-2));
        }
      }
      g.strokeStyle = '#fcee0a';
      g.lineWidth = 2;
      g.strokeRect(left, top + row * dy, (row + 1) * dx, dy);
    }
    canvas.onclick = event => {
      if (!text.length) return;
      const r = Math.floor((event.clientY - canvas.getBoundingClientRect().top - cell.top) / cell.dy);
      if (r >= 0 && r < rows.length) { row = r; slider.value = r + 1; render(); }
    };
    slider.oninput = () => { row = Number(slider.value) - 1; render(); };
    $('sample').onclick = () => append(model.pick(rows[row].probabilities));
    const examples = ['The Robots are ', 'I saw the Martians', 'HELENA. ', 'The Time Traveller'];
    let example = 0;
    $('example').onclick = () => { prompt.value = examples[example++ % examples.length]; inspect(); };
    prompt.oninput = inspect;
    inspect();
    register?.(() => ({prompt: prompt.value, row, layer, example}), state => {
      if (typeof state.prompt !== 'string' || state.prompt.length > max ||
          !Number.isInteger(state.layer) || state.layer < 0 || state.layer >= model.config.n_layer ||
          !Number.isSafeInteger(state.example) || state.example < 0) throw Error();
      const n = model.clean(state.prompt).length;
      if (!Number.isInteger(state.row) || state.row < (n ? 0 : -1) || state.row >= n) throw Error();
      prompt.value = state.prompt;
      layer = state.layer;
      example = state.example;
      inspect();
      row = state.row;
      slider.value = Math.max(1, row + 1);
      render();
    });
    observer = new ResizeObserver(draw);
    observer.observe(canvas);
  }
  load();
  return () => { active = false; observer?.disconnect(); };
}
