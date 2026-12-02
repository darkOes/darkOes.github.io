// ASCII renderer shared by the homepage background and the moon flight (moon-ascii/).
// A scene is painted on a small canvas. Every sx x sy block of its pixels becomes one character:
// the block's brightness picks the glyph from RAMP and its colour tints it.
window.Ascii = (() => {
  const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
  const FAM = 'Consolas, "Cascadia Mono", "DejaVu Sans Mono", Menlo, "Courier New", monospace';

  // Prepare a grid of cols x rows character cells, each cw x ch canvas pixels, on the 2D context x.
  // The font size is chosen so one character advances exactly one cell; then a whole row is one fillText call.
  function grid(x, cols, rows, cw, ch) {
    const tcv = document.createElement('canvas'), tctx = tcv.getContext('2d');
    tcv.width = cols; tcv.height = rows; const tint = tctx.createImageData(cols, rows); tint.data.fill(255);
    x.font = 'bold 100px ' + FAM; const px = cw / (x.measureText('M'.repeat(50)).width / 5000);
    let font = 'bold ' + px.toFixed(3) + 'px ' + FAM; x.font = font;
    const rowMode = px <= ch * 1.05 && Math.abs(x.measureText('M'.repeat(cols)).width - cols * cw) < .75 && Math.abs(x.measureText('. '.repeat(cols / 2)).width - cols * cw) < .75;
    if (!rowMode) font = 'bold ' + Math.round(ch * .9) + 'px ' + FAM;   // fallback: one call per character
    return {x, cols, rows, cw, ch, tcv, tctx, tint, font, rowMode};
  }

  // Turn the pixels d (RGBA, w pixels wide) into characters on the grid g. The caller clears the canvas first.
  // o.floor: brightness below this stays empty.  o.lift: how bright the dimmest character is drawn (0..1).
  // o.sx, o.sy: pixels per character (default 2 x 4).  o.offY: vertical offset of the grid.
  // o.overlay: optional Map of cell index -> [character, [r, g, b]] drawn instead of the scene.
  // White glyphs go down first; one 'multiply' pass with a cols x rows image then gives every cell its colour.
  function paint(g, d, w, o) {
    const {x, cols, rows, cw, ch, tcv, tctx, tint, rowMode} = g, sx = o.sx || 2, sy = o.sy || 4, n = sx * sy;
    const top = RAMP.length - 1, td = tint.data, offY = o.offY || 0, ov = o.overlay, span = 255 - o.floor, lift = o.lift;
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    x.fillStyle = '#fff'; x.font = g.font; x.textBaseline = 'middle'; x.textAlign = rowMode ? 'left' : 'center';
    for (let r = 0; r < rows; r++) {
      let line = ''; const y = offY + r * ch + ch / 2 + 1;
      for (let c = 0; c < cols; c++) {
        const p = (r * cols + c) * 4, fixed = ov && ov.get(r * cols + c); let chr = ' ';
        if (fixed) { chr = fixed[0]; if (fixed[1]) { td[p] = fixed[1][0]; td[p + 1] = fixed[1][1]; td[p + 2] = fixed[1][2]; } }
        else {
          let R = 0, G = 0, B = 0;
          for (let yy = 0; yy < sy; yy++) { let i = ((r * sy + yy) * w + c * sx) * 4; for (let xx = 0; xx < sx; xx++, i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; } }
          R /= n; G /= n; B /= n;
          const v = Math.pow(Math.max(0, (.299 * R + .587 * G + .114 * B - o.floor) / span), .6), idx = Math.round(v * top);
          if (idx > 0) { chr = RAMP[idx]; const k = 255 * (lift + (1 - lift) * v) / Math.max(R, G, B, 1); td[p] = R * k; td[p + 1] = G * k; td[p + 2] = B * k; }
        }
        if (rowMode) line += chr; else if (chr !== ' ') x.fillText(chr, c * cw + cw / 2, y);
      }
      if (rowMode) x.fillText(line, 0, y);
    }
    tctx.putImageData(tint, 0, 0);
    x.globalCompositeOperation = 'multiply'; x.imageSmoothingEnabled = false; x.drawImage(tcv, 0, offY, cols * cw, rows * ch);
    x.imageSmoothingEnabled = true; x.globalCompositeOperation = 'source-over';
  }

  return {RAMP, FAM, grid, paint};
})();
