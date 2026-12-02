(() => {
  const {RM, loop, hs} = DK, {RAMP, FAM} = Ascii;
  // portrait in "whoami": one byte of brightness per character cell, kept in portrait-data.js.
  // Brightness picks the character and the colour; on first view the cells decode in from noise.
  const {cols: FC, rows: FR} = DK.portrait, FACE = Uint8Array.from(atob(DK.portrait.data), ch => ch.charCodeAt(0));
  const fc = document.getElementById('face'), fx = fc.getContext('2d');
  const tone = b => { const k = Math.min(1, b / .7); return 'rgb(' + (255 * k | 0) + ',' + (150 + 105 * k | 0) + ',' + (175 + 80 * k | 0) + ')'; };   // deep cyan in the shadows, white in the highlights
  const fu = document.createElement('canvas'); fu.width = FC; fu.height = FR;   // soft underlay of the same tones, so the picture reads although the characters are tiny
  { const ux = fu.getContext('2d'), im = ux.createImageData(FC, FR); for (let i = 0; i < FACE.length; i++) { const b = Math.pow(Math.max(0, Math.min(1, (FACE[i] - 10) / 125)), .75), k = Math.min(1, b / .7); im.data.set([255 * k, 150 + 105 * k, 175 + 80 * k, 255 * b], i * 4); } ux.putImageData(im, 0, 0); }
  let f0 = 0, fn = 0;
  function faceDraw(ms) {
    if (fn++ % 3) return;
    if (!f0) f0 = ms;
    const px = Math.round(336 * Math.min(devicePixelRatio || 1, 2)), s = px / FC, top = RAMP.length - 1;   // s: width of one cell
    const ph = Math.round(FR * 2 * s); if (fc.width !== px || fc.height !== ph) { fc.width = px; fc.height = ph; }
    const T = RM ? 9 : (ms - f0) / 1000, scan = (T * 9) % (FR + 26);
    fx.globalAlpha = Math.max(0, Math.min(.5, (T - 1.3) * .5)); fx.clearRect(0, 0, fc.width, fc.height); fx.drawImage(fu, 0, 0, fc.width, fc.height);
    fx.font = 'bold ' + (s * 1.7).toFixed(1) + 'px ' + FAM; fx.textBaseline = 'middle'; fx.textAlign = 'center';
    for (let r = 0; r < FR; r++) for (let c = 0; c < FC; c++) {
      const v = FACE[r * FC + c], t0 = hs(c, r) * .9 + r / FR * .6;
      let b, col, chr;
      if (T < t0) { if (hs(c + fn, r) < .8) continue; b = 0; col = '#00F0FF'; chr = RAMP[20 + (hs(c, r + fn) * 48 | 0)]; }
      else if (v > 14) { b = Math.pow(Math.min(1, (v - 10) / 125), .75); col = tone(b); }
      else continue;
      fx.globalAlpha = Math.min(1, (.55 + .45 * b) * (Math.abs(r - scan) < 1.5 || T - t0 < .15 ? 1.6 : 1)); fx.fillStyle = col;
      fx.fillText(chr || RAMP[Math.max(1, Math.round(b * top))], c * s + s / 2, r * 2 * s + s + 1);
    }
  }
  if (RM) faceDraw(0); else loop(fc, faceDraw);
})();
