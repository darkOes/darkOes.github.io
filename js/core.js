// Shared helpers for the homepage scripts (window.DK) and the small page-wide effects:
// boot overlay, typed subtitle, headings that decode, cards that fade in on scroll.
window.DK = (() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // boot overlay (inserted by the inline script at the top of <body>)
  const boot = document.getElementById('boot');
  if (boot) {
    const pre = boot.querySelector('pre');
    const BOOT = ['&gt; booting cyberdeck...', '&gt; loading neural_link.py ... <b>OK</b>', '&gt; bypassing ICE ............ <b>OK</b>', '&gt; <b>NEURAL LINK ESTABLISHED</b>'];
    let bi = 0, closed = false;
    const close = () => { if (closed) return; closed = true; clearInterval(bt); boot.classList.add('off'); try { sessionStorage.setItem('booted', '1'); } catch (e) {} setTimeout(() => boot.remove(), 400); };
    const bt = setInterval(() => { if (bi < BOOT.length) pre.innerHTML += BOOT[bi++] + '\n'; else close(); }, 230);
    boot.addEventListener('click', close); addEventListener('keydown', close, {once: true});
  }

  // run a canvas render loop only while the canvas is on screen
  function loop(canvas, render) {
    let on = false, vis = false;
    const step = t => { if (!vis) { on = false; return; } render(t); requestAnimationFrame(step); };
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && !on && !RM) { on = true; requestAnimationFrame(step); } }).observe(canvas);
  }

  // decode-style text scramble for section headings
  const GLY = '01<>/\\[]{}#%&$ABCDEF';
  function scramble(node) {
    const txt = node.textContent; let f = 0; const N = 22;
    const iv = setInterval(() => {
      f++; const done = Math.floor(txt.length * f / N);
      node.textContent = [...txt].map((ch, i) => i < done || ch === ' ' ? ch : GLY[(Math.random() * GLY.length) | 0]).join('');
      if (f >= N) { clearInterval(iv); node.textContent = txt; }
    }, 32);
  }

  // typed subtitle
  const lines = ['Building neural networks. Debugging reality.', 'Breaking ICE so I can build better ICE.', 'Turning data into possibilities.', '0+2=1 — different inputs, same intelligence.'];
  const el = document.getElementById('typed');
  let li = 0, ci = 0, del = false;
  if (RM) el.textContent = lines[0];
  else (function tick() {
    const s = lines[li];
    el.textContent = s.slice(0, ci);
    if (!del && ci < s.length) ci++;
    else if (!del) { del = true; return setTimeout(tick, 1800); }
    else if (ci > 0) ci--;
    else { del = false; li = (li + 1) % lines.length; }
    setTimeout(tick, del ? 22 : 48);
  })();

  // reveal on scroll
  // cards in a grid come in one after another; headings decode themselves
  document.querySelectorAll('.pillars,.projects').forEach(g => [...g.children].forEach((c, i) => { c.dataset.d = i * 110; }));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const x = e.target, d = +(x.dataset.d || 0);
    io.unobserve(x);
    if (RM) return;
    x.style.transitionDelay = d + 'ms'; x.classList.add('on');
    if (x.tagName === 'H2' && x.lastChild.nodeType === 3) scramble(x.lastChild);
    // drop the reveal classes afterwards so each card's own hover transition applies again
    setTimeout(() => { x.style.transitionDelay = ''; x.classList.remove('reveal', 'on'); }, d + 700);
  }), {threshold: .12});
  document.querySelectorAll('.reveal').forEach(x => io.observe(x));

  // cheap repeatable noise in 0..1 from two numbers
  const hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  // Canvases re-measure themselves through onResize, in the order they registered.
  // Mobile browsers fire resize when the address bar hides; only rebuild when the width changes.
  const sizers = []; let rw = innerWidth, rh = innerHeight;
  addEventListener('resize', () => { if (innerWidth !== rw || Math.abs(innerHeight - rh) > 120) { rw = innerWidth; rh = innerHeight; sizers.forEach(f => f()); } });

  // grid: the size of one character cell and the font that fits it, set by hero.js
  return {RM, loop, hs, onResize: f => sizers.push(f), grid: {}};
})();
