// A short, local run of GHOST. The guide chat keeps its own model and KV cache.
(() => {
  const launch = document.getElementById('run-ghost');
  if (!launch) return;
  const pl = document.documentElement.lang === 'pl';
  const t = (en, polish) => pl ? polish : en;
  const dialog = document.createElement('dialog');
  dialog.id = 'ghost-demo';
  dialog.setAttribute('aria-labelledby', 'gd-title');
  dialog.setAttribute('aria-describedby', 'gd-intro');
  dialog.innerHTML = `
    <div class="gd-top">
      <h2 id="gd-title">GHOST<span>_</span>GPT</h2>
      <button type="button" class="gd-close" aria-label="${t('Close demo', 'Zamknij demo')}" autofocus>×</button>
    </div>
    <div class="gd-body">
      <p id="gd-intro">${t('This tiny GPT runs in your browser. It continues English text and can invent words.',
        'Ten mały GPT działa w przeglądarce. Dopisuje tekst po angielsku i czasem zmyśla słowa.')}</p>
      <form autocomplete="off">
        <label for="gd-input">${t('Start a sentence', 'Zacznij zdanie')}</label>
        <input id="gd-input" type="text" lang="en" maxlength="48" spellcheck="false" value="The Time Traveller">
        <button type="submit">${t('Generate', 'Generuj')}</button>
      </form>
      <details class="gd-settings">
        <summary>${t('Sampling settings', 'Ustawienia generowania')}</summary>
        <div>
          <label for="gd-temp">${t('Temperature', 'Temperatura')} <output for="gd-temp"></output></label>
          <input id="gd-temp" type="range" min="0.2" max="1.5" step="0.05" value="0.8">
          <label for="gd-k">Top-k <output for="gd-k"></output></label>
          <input id="gd-k" type="range" min="1" max="75" value="30">
        </div>
        <small>${t('Heat adds variety. Top-k limits the pool of likely characters.',
          'Wyższa temperatura zwiększa różnorodność. Top-k ogranicza liczbę znaków do wyboru.')}</small>
      </details>
      <div class="gd-split">
        <div>
          <div class="gd-status" role="status"></div>
          <p class="gd-out" lang="en" tabindex="0"><b></b><span></span></p>
        </div>
        <div>
          <h3>${t('Next character', 'Następny znak')}</h3>
          <ol aria-live="off"></ol>
        </div>
      </div>
      <div class="gd-attention">
        <h3>${t('Attention · layer 4', 'Uwaga · warstwa 4')}</h3>
        <div id="gd-heat" role="img"></div>
        <small>${t('Last 24 characters. Brighter means more attention across the four heads.',
          'Ostatnie 24 znaki. Jaśniejszy kolor oznacza większą średnią uwagę czterech głów.')}</small>
      </div>
      <div class="gd-links">
        <a href="ghost/">${t('Open full demo', 'Pełne demo')} ↗</a>
        <a href="logs/#ghost">${t('Training notes', 'Jak trenowałem model')} ↗</a>
      </div>
    </div>`;
  document.body.append(dialog);
  launch.setAttribute('aria-controls', dialog.id);
  launch.hidden = false;
  const $ = sel => dialog.querySelector(sel);
  const input = $('#gd-input'), submit = $('form button'), status = $('.gd-status');
  const out = $('.gd-out'), prefix = $('.gd-out b'), continuation = $('.gd-out span');
  const temp = $('#gd-temp'), k = $('#gd-k'), heat = $('#gd-heat');
  let reSample;
  function settings() {
    $('output[for="gd-temp"]').textContent = (+temp.value).toFixed(2).replace('.', pl ? ',' : '.');
    $('output[for="gd-k"]').textContent = k.value;
    reSample?.();
  }
  settings();
  for (const slider of [temp,k]) slider.addEventListener('input', settings);
  const tiles = Array.from({length:24}, () => heat.appendChild(document.createElement('span')));
  function showAttention(model) {
    const weights = model.attention(model.config.n_layer - 1).slice(-tiles.length);
    const recent = out.textContent.slice(-weights.length);
    const high = Math.max(...weights);
    tiles.forEach((tile, i) => {
      const ch = recent[i];
      tile.textContent = symbols[ch] || ch || '';
      tile.title = ch ? (names[ch] || ch) + ' · ' + (weights[i] * 100).toFixed(2) + '%' : '';
      const intensity = ch ? Math.sqrt(weights[i] / high) : 0;
      tile.style.setProperty('--weight', intensity);
      tile.style.color = intensity > .5 ? '#02070c' : '#f6ffff';
    });
    const peak = recent[weights.indexOf(high)];
    heat.setAttribute('aria-label', t('Highest recent attention on ', 'Największa uwaga wśród ostatnich znaków na ') + (names[peak] || peak) + ' · ' + (high * 100).toFixed(2) + '%');
  }
  const rows = Array.from({length: 5}, () => {
    const row = document.createElement('li');
    row.innerHTML = '<b></b><i aria-hidden="true"></i><span></span>';
    $('ol').append(row);
    return row;
  });
  const symbols = {' ': '␣', '\n': '↵'};
  const names = {' ': t('space', 'spacja'), '\n': t('newline', 'nowa linia')};
  function showNext(model, p) {
    const top = Array.from(p.keys()).sort((a, b) => p[b] - p[a]);
    rows.forEach(({children: [label, bar, amount]}, i) => {
      const ch = model.vocab[top[i]], v = p[top[i]];
      label.textContent = symbols[ch] || ch;
      label.title = names[ch] || ch;
      bar.style.setProperty('--chance', v * 100 + '%');
      amount.textContent = (v * 100).toFixed(1).replace('.', pl ? ',' : '.') + '%';
    });
  }

  let loading, run = 0, timer, busy = false;
  async function load() {
    if (!window.Ghost) await import('../ghost/ghost.js');
    return window.Ghost.load('ghost/');
  }
  function finish(msg = t('Stopped', 'Zatrzymano')) {
    run++;
    clearTimeout(timer);
    busy = false;
    submit.textContent = t('Generate', 'Generuj');
    status.textContent = msg;
    out.removeAttribute('aria-busy');
  }
  async function generate() {
    const id = ++run;
    busy = true;
    submit.textContent = 'Stop';
    status.textContent = t('Loading model…', 'Wczytuję model…');
    reSample = null;
    heat.hidden = true;
    prefix.textContent = continuation.textContent = '';
    out.setAttribute('aria-busy', 'true');
    $('ol').hidden = true;
    try {
      const model = await (loading ||= load().catch(e => { loading = null; throw e; }));
      if (run !== id || !dialog.open) return;
      const seed = model.clean(input.value).trim();
      if (!seed) {
        input.focus();
        return finish(t('Enter an English word', 'Wpisz angielskie słowo'));
      }
      model.reset();
      prefix.textContent = seed + ' ';
      let text = '';
      status.textContent = t('Generating', 'Generuję');
      // Stay within one context window, even on a slow phone.
      // Draw the distribution *after* each new character. Pausing therefore
      // leaves a prediction of what would come next, including the final step.
      let logits = model.feed(prefix.textContent);
      const probabilities = () => model.probs(logits, +temp.value, +k.value);
      let p = probabilities();
      reSample = () => {
        p = probabilities();
        if (!$('ol').hidden) showNext(model, p);
      };
      function next() {
        if (run !== id || !dialog.open) return;
        // Reduced motion yields between small batches and paints only once.
        let done;
        for (let i = 0; i < (DK.RM ? 8 : 1); i++) {
          const index = model.pick(p);
          text += model.vocab[index];
          logits = model.step(index);
          p = probabilities();
          done = model.length >= model.config.block_size || (text.length >= 64 && /[.!?]$/.test(text));
          if (done) break;
        }
        if (!DK.RM || done) {
          continuation.textContent = text;
          showNext(model, p);
          showAttention(model);
          heat.hidden = false;
          $('ol').hidden = false;
          out.scrollTop = out.scrollHeight;
        }
        if (done) return finish(t('Complete', 'Gotowe'));
        timer = setTimeout(next, DK.RM ? 0 : 60);
      }
      next();
    } catch {
      if (run === id) finish(t('Load failed. Try again.', 'Błąd wczytywania. Spróbuj ponownie.'));
    }
  }
  launch.addEventListener('click', () => {
    if (!dialog.showModal) { location.href = 'ghost/'; return; }
    dialog.showModal();
    generate();
  });
  $('form').addEventListener('submit', event => {
    event.preventDefault();
    if (busy) finish(); else generate();
  });
  input.addEventListener('input', () => { if (busy) finish(); });
  $('.gd-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { if (!dialog.open) finish(); });
})();
