(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const bilingual = [...document.querySelectorAll('[data-pl]')].map(el => [el, el.textContent]);
  const language = $('lang');
  let pl = false;
  try { pl = localStorage.getItem('dk-lang') === 'pl'; } catch {}
  const requested = new URLSearchParams(location.search).get('lang');
  if (requested === 'pl' || requested === 'en') pl = requested === 'pl';
  const rounds = $('rounds');
  function showRecord() {
    const sample = [2,0,1,1,2,0,1,0].slice(0,Number(rounds.value));
    $('progress').textContent = sample.length+' / 8';
    $('saved').textContent = JSON.stringify(sample);
  }
  rounds.addEventListener('input',showRecord);
  showRecord();

  // Recorded using ghost.js with prompt "The Time Traveller", T=.76, top-k=20.
  // LCG: seed=12345, multiplier=1664525, increment=1013904223, modulus=2^32.
  const sample = "The Time Traveller\n\nHELENA. (Suddenly-with it black over it) They're some of the body.\n\nDOMIN. What's start that's the door.\n\nHELENA. Yes!\n\nDR. GALL. I will not into the night of hidden.\n\nHALLEMEIER. (Crosses to him, R. starp as the water from the windows\n";
  const cells = Array.from({length: 128}, () => $('cells').appendChild(document.createElement('span')));
  const jumps = [...$('jumps').children];
  const step = $('step');
  function cacheStart(n) {
    // At 129, 193, ... the engine replays the last 64 positions.
    return Math.max(0, Math.ceil((n - 128) / 64) * 64);
  }
  function showCache() {
    const n = Number(step.value), start = cacheStart(n);
    const slice = sample.slice(start, n).replace(/ /g, '·').replace(/\n/g, '↵');
    cells.forEach((cell, i) => {
      cell.textContent = slice[i] || '';
      cell.classList.toggle('new', i === slice.length - 1);
    });
    jumps.forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.step) === n));
    $('number').textContent = n + ' / ' + sample.length;
    $('range').textContent = (pl ? 'Pozycje w pamięci ' : 'Cached positions ') +
      (n === 1 ? '1' : (start + 1) + '–' + n) + '  ·  ' + slice.length + ' / 128';
  }
  step.addEventListener('input', showCache);
  jumps.forEach(button => button.addEventListener('click', () => {
    step.value = button.dataset.step;
    showCache();
  }));
  $('memory').hidden = false;

  // The samples are nine cells across, entirely within the named districts.
  // Reuse the game's cell() thresholds and height functions on the article's
  // smaller grid. Street furniture, tiered roofs and offsets are omitted.
  const sites = [
    {i: 0, j: 0, color: '#00f0ff', vacancy: .05, height: h => 45 + 190 * h ** 1.6},
    {i: -40, j: 0, color: '#ff588f', vacancy: .08, height: h => 10 + 45 * h},
    {i: 20, j: 0, color: '#ffa13c', vacancy: .25, height: h => 8 + 22 * h},
    {i: 0, j: 95, color: '#b3cde7', vacancy: .45, height: h => 6 + 12 * h}
  ];
  function hash(i, j, k) {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k + 1, 1442695041);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function blocks(site) {
    const roofs = [];
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) {
      const i = site.i + x, j = site.j + z;
      if (i % 4 === 0 || j % 5 === 0 || hash(i, j, 0) <= site.vacancy) continue;
      roofs.push({x, z, h: site.height(hash(i, j, 3))});
    }
    return roofs.sort((a, b) => a.x + a.z - b.x - b.z);
  }
  const places = [...$('places').children];
  const ctx = $('city').getContext('2d');
  let current = 0;
  function drawCity(site, roofs, peak) {
    ctx.setTransform(2, 0, 0, 2, 560, 360 + peak * .5);
    ctx.clearRect(-280, -360, 560, 720);
    ctx.lineJoin = 'round';
    const pt = (x, z, h = 0) => [(x - z) * 28, (x + z) * 12 - h * .53];
    function shape(points, fill, stroke, weight = 1) {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      if (fill) {
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.lineWidth = weight;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
    const color = site.color;
    shape([pt(-4.5,-4.5), pt(4.5,-4.5), pt(4.5,4.5), pt(-4.5,4.5)], '#050a12', color + '88', 2);
    for (let k = -3.5; k < 4.5; k++) {
      shape([pt(k,-4.5), pt(k,4.5)], null, '#203343');
      shape([pt(-4.5,k), pt(4.5,k)], null, '#203343');
    }
    ctx.setLineDash([6, 4]);
    for (const x of [-4, 0, 4]) shape([pt(x,-4.5), pt(x,4.5)], null, '#fcee0a99', 1.5);
    shape([pt(-4.5,0), pt(4.5,0)], null, '#fcee0a99', 1.5);
    ctx.setLineDash([]);
    for (const {x,z,h} of roofs) {
      const u = .365, left = t => pt(x-u,z+u,t), right = t => pt(x+u,z-u,t), near = t => pt(x+u,z+u,t);
      shape([left(0), near(0), near(h), left(h)], '#081524', color + 'aa');
      shape([right(0), near(0), near(h), right(h)], '#102936', color + 'aa');
      for (let level = 6; level < h - 4; level += 10) {
        shape([pt(x+.365,z+.28,level), pt(x+.365,z-.28,level)], null, color + '55', 1.5);
      }
      const top = [left(h), pt(x-u,z-u,h), right(h), near(h)];
      shape(top, '#0f1d2b', color);
      shape(top, color + '66', color, 1.6);
    }
  }
  function showSite() {
    if (!ctx) return;
    const site = sites[current], roofs = blocks(site);
    const peak = Math.max(...roofs.map(b => b.h));
    drawCity(site, roofs, peak);
    places.forEach((button, index) => button.setAttribute('aria-pressed', index === current));
    $('coords').textContent = '(' + site.i + ', ' + site.j + ')';
    const height = peak.toLocaleString(pl ? 'pl-PL' : 'en', {maximumFractionDigits: 1}) + ' m';
    $('stats').textContent = pl ? 'Budynki ' + roofs.length + ' · Najwyższy dach ' + height
                               : roofs.length + ' buildings · Highest roof ' + height;
    $('districts').hidden = false;
  }
  places.forEach((button, index) => button.addEventListener('click', () => {
    current = index;
    showSite();
  }));

  function render() {
    document.documentElement.lang = pl ? 'pl' : 'en';
    for (const [el, en] of bilingual) el.textContent = pl ? el.dataset.pl : en;
    document.title = document.querySelector('h1').textContent + ' // darkOes.exe';
    language.hidden = false;
    language.textContent = pl ? 'EN' : 'PL';
    language.lang = pl ? 'en' : 'pl';
    language.setAttribute('aria-label', pl ? 'Switch to English' : 'Zmień język na polski');
    showCache();
    showSite();
  }
  language.addEventListener('click', () => {
    pl = !pl;
    try { localStorage.setItem('dk-lang', pl ? 'pl' : 'en'); } catch {}
    render();
  });
  render();
})();
