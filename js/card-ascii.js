// Project cards: on hover the preview is redrawn as text.
(() => {
  const {RM, hs} = DK, {RAMP} = Ascii;
  // project previews: hovering a card re-draws its preview as text, revealed by a scan line.
  // Like the dividers, each one is a function of column, row and time.
  const SHOT = {
    ghost(c, r, T, R, C) {   // text appearing letter by letter; brighter letters are the ones being attended to
      if (c < 2 || c > C - 3 || r < 1 || r > R - 2) return null;
      const w = C - 4, i = (r - 1) * w + c - 2, head = Math.floor(T * 22) % ((R - 2) * w);
      if (i > head) return null;
      if (i === head) return [1, '#FCEE0A', '#'];
      const l = 'etaoinshrdlu  cmfw'[hs(i, 3) * 18 | 0];
      return l === ' ' ? null : [hs(i, head) > .9 ? 1 : .38, '#39FF14', l];
    },
    flight(c, r, T, R, C) {   // towers on both sides of an avenue, rushing past
      const x = (c + .5 - C / 2) / (C / 2), ax = Math.abs(x), y = (r + .5 - R * .5) / R, m = C >> 1;
      if (r === R - 2 && Math.abs(c - m) < 2) return [1, '#00F0FF', '<=>'[c - m + 1]];
      if (ax < .07) return y > 0 && c === m && (r + Math.floor(T * 10)) % 3 === 0 ? [.6, '#FCEE0A', '|'] : null;
      const k = Math.floor(.64 / ax + T * 3), top = (.25 + .75 * hs(k, x > 0 ? 1 : 2)) * ax * .5;
      if (y < -top || y > ax * .5) return null;
      return hs(c, r + k) > .6 ? [.4 + .6 * ax, ['#00F0FF', '#FF2A6D', '#FCEE0A'][hs(k, 5) * 3 | 0], '#'] : [.2 + .3 * ax, '#3d5f82', ':'];
    },
    arena(c, r, T, R, C) {   // prompts flying at a firewall; most stop, a few get through
      const wall = Math.floor(C * .62);
      if (c === wall || c === wall + 1) return [.5 + .5 * hs(r, Math.floor(T * 6)), '#00F0FF', '|'];
      if (r % 2 === 0 || r > R - 2) return null;
      const span = C * 1.3, q = T * (9 + hs(r, 1) * 12) + hs(r, 2) * span, d = q % span - c, leak = hs(r, Math.floor(q / span)) > .75;
      if (d < 0 || d >= 7 || (c > wall + 1 && !leak)) return null;
      return [1 - d / 7, leak ? '#FCEE0A' : '#FF2A6D', d < 1 ? '>' : leak ? '=' : '-'];
    },
    ice(c, r, T, R, C) {   // rows of noise being cracked from the left
      if (r % 2 === 0 || c < 2 || c > C - 3) return null;
      const f = Math.floor(T * 14);
      return c < (T * 14 + hs(r, 4) * C) % (C * 1.5) ? [.8, '#39FF14', '*'] : [.25 + .3 * hs(c, r + f), '#FF2A6D', RAMP[20 + (hs(c, r * 3 + f) * 48 | 0)]];
    },
    phish(c, r, T, R, C) {   // warning sign over a scrolling lookalike address
      const cx = (C - 1) / 2, a = Math.abs(c - cx), hw = (r - 1) * 1.3 + .5, base = R - 2, pulse = .6 + .4 * Math.sin(T * 5);
      if (r >= 1 && r <= base) {
        if (r === base && a <= hw) return [pulse, '#FF2A6D', '_'];
        if (Math.abs(a - hw) < .8) return [pulse, '#FF2A6D', c < cx ? '/' : '\\'];
        if (a < 1 && r >= 3 && r <= base - 3) return [1, '#FCEE0A', '!'];
        if (a < 1 && r === base - 1) return [1, '#FCEE0A', '.'];
        if (a < hw) return null;
      }
      const U = 'paypa1-secure.account-verify.xyz/login  ', l = U[(((c + r * 7 - Math.floor(T * 5)) % U.length) + U.length) % U.length];
      return l === ' ' ? null : l === '1' ? [.9, '#FCEE0A', '1'] : [.22, '#00F0FF', l];
    },
    nn(c, r, T, R, C) {   // four layers of neurons firing left to right
      const N = [3, 5, 5, 2];
      for (let i = 0; i < 4; i++) {
        const d = c - Math.round(C * (.14 + .24 * i));
        if (Math.abs(d) > 1) continue;
        for (let j = 1; j <= N[i]; j++) if (Math.round(j * R / (N[i] + 1) - .5) === r) return [.35 + .65 * Math.max(0, Math.sin(T * 4 - i * 1.3 + hs(i, j) * 2)), '#39FF14', '(@)'[d + 1]];
        return null;
      }
      if (c < C * .14 || c > C * .86 || hs(c, r) < .72) return null;
      const w = Math.max(0, Math.sin(T * 4 - c * .22));
      return [.12 + .6 * w * w * w, '#00F0FF', '-'];
    },
  };
  if (!RM && matchMedia('(hover: hover)').matches) document.querySelectorAll('.proj .shot[data-a]').forEach(shot => {
    const f = SHOT[shot.dataset.a], card = shot.closest('.proj'), c = document.createElement('canvas'), x = c.getContext('2d');
    c.className = 'ax'; shot.appendChild(c);
    let p = 0, dir = -1, on = false, last = 0, C = 0, R = 0;
    function frame(ms) {
      const dt = last ? Math.min(50, ms - last) : 16; last = ms; p = Math.max(0, Math.min(1, p + dir * dt / 420));
      const w = c.width, h = c.height, edge = p * w, T = ms / 1000, {cw, ch, font} = DK.grid;
      x.globalAlpha = 1; x.clearRect(0, 0, w, h);
      if (p > 0) {
        x.fillStyle = '#03060a'; x.fillRect(0, 0, edge, h);
        x.font = font; x.textBaseline = 'middle'; x.textAlign = 'center';
        for (let r = 0; r < R; r++) for (let q = 0, n = Math.min(C, Math.floor(edge / cw)); q < n; q++) {
          const v = f(q, r, T, R, C); if (!v) continue;
          x.globalAlpha = Math.min(1, v[0]); x.fillStyle = v[1]; x.fillText(v[2] || RAMP[Math.round(v[0] * (RAMP.length - 1))], q * cw + cw / 2, r * ch + ch / 2 + 1);
        }
        if (p < 1) { x.globalAlpha = .9; x.fillStyle = '#FCEE0A'; x.fillRect(edge - 2, 0, 2, h); }   // the scan line
      }
      if (p === 0 && dir < 0) { on = false; return; }
      requestAnimationFrame(frame);
    }
    function go(d) {
      dir = d;
      if (d > 0 && p === 0) { const DPR = Math.min(devicePixelRatio || 1, 2), {cw, ch} = DK.grid; c.width = Math.round(shot.clientWidth * DPR); c.height = Math.round(shot.clientHeight * DPR); C = Math.ceil(c.width / cw); R = Math.floor(c.height / ch); }
      if (!on) { on = true; last = 0; requestAnimationFrame(frame); }
    }
    card.addEventListener('mouseenter', () => go(1)); card.addEventListener('mouseleave', () => go(-1));
  });
})();
