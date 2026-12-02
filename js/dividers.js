// Thin strips of live text between the sections.
(() => {
  const {loop, hs} = DK, {RAMP} = Ascii;
  // section dividers: each is a small function of column, row and time that returns [brightness, colour, character]
  const FIELD = {
    wave(c, r, T, R) {   // two-colour signal whose amplitude swells and fades along the strip
      const y = (R - 1) / 2 * (1 + Math.sin(c * .11 + T * 1.6) * Math.sin(c * .017 + T * .3)), d = Math.abs(r - y);
      return d < 1.2 ? [1 - d / 1.2, Math.sin(c * .017 + T * .3) > 0 ? '#00F0FF' : '#FF2A6D'] : null;
    },
    data(c, r, T) {   // rows of hex bytes sliding in opposite directions; now and then one lights up
      const q = Math.floor(c + T * (r % 2 ? 9 : -6)), g = ((q % 3) + 3) % 3;
      if (g === 2) return null;
      const hot = hs(Math.floor(q / 3), r * 7 + Math.floor(T * .7)) > .94;
      return [hot ? 1 : .2 + .2 * hs(q, r), hot ? '#FCEE0A' : '#00F0FF', '0123456789ABCDEF'[hs(q, r + 3) * 16 | 0]];
    },
    city(c, r, T, R, C) {   // rooftops with flickering windows, one car passing overhead
      const car = (T * 14) % (C + 60) - 20 - c;
      if (r === 0 && car >= 0 && car < 9) return [1 - car / 9, car < 1 ? '#ffffff' : '#FF2A6D', car < 1 ? '>' : '='];
      const b = Math.floor(c / 6);
      if (c % 6 === 5 || R - 1 - r >= 1 + Math.floor(hs(b, 7) * (R - .01))) return null;
      if (hs(c, r) > .62) return [.45 + .55 * (Math.sin(T * 1.5 + hs(c, r + 9) * 40) * .5 + .5), hs(c, r + 5) < .7 ? '#FCEE0A' : '#00F0FF', '#'];
      return [.3, '#3d5f82', ':'];
    },
  };
  const seps = [...document.querySelectorAll('.sep canvas')].map(c => ({c, x: c.getContext('2d'), f: FIELD[c.parentNode.dataset.k], n: 0}));
  function sepDraw(s, ms) {
    if (s.n++ % 3) return;   // about 20 frames a second is plenty for text
    const x = s.x, T = ms / 1000, C = s.cols, R = s.rows, {cw, ch, font} = DK.grid;
    x.clearRect(0, 0, s.c.width, s.c.height); x.font = font; x.textBaseline = 'middle'; x.textAlign = 'center';
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const v = s.f(c, r, T, R, C); if (!v) continue;
      x.globalAlpha = v[0] * Math.min(1, c / 10, (C - 1 - c) / 10); x.fillStyle = v[1];   // fades out toward both ends
      x.fillText(v[2] || RAMP[Math.round(v[0] * (RAMP.length - 1))], c * cw + cw / 2, r * ch + ch / 2 + 1);
    }
  }
  function sepSize() {
    const DPR = Math.min(devicePixelRatio || 1, 2), {cw, ch} = DK.grid;
    for (const s of seps) { s.c.width = Math.round(s.c.clientWidth * DPR); s.c.height = Math.round(s.c.clientHeight * DPR); s.cols = Math.ceil(s.c.width / cw); s.rows = Math.max(1, Math.floor(s.c.height / ch)); s.n = 0; sepDraw(s, 4000); }
  }
  sepSize(); DK.onResize(sepSize);
  seps.forEach(s => loop(s.c, ms => sepDraw(s, ms)));
})();
