// Hero background: the night city, drawn small and shown as text. See js/ascii.js for the conversion.
(() => {
  const {RM, loop} = DK;
  // city skyline: two parallax layers, rain, flying traffic, lightning.
  // The scene is painted on a small hidden canvas (2 x 4 pixels per character) and shown as text.
  const cv = document.getElementById('city'), octx = cv.getContext('2d'), hero = document.getElementById('top');
  const scv = document.createElement('canvas'), ctx = scv.getContext('2d', {willReadFrequently: true});
  let cols, rows, cw, ch, g;
  let W, H, far = [], buildings = [], drops = [], cars = [], bolt = null, flash = 0, px = 0, tx = 0, t = 0;
  function resize() {
    const DPR = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cw = Math.round((W < 600 ? 5 : 7) * DPR); ch = cw * 2;   // one character cell, in canvas pixels
    cols = Math.ceil(cv.width / cw); cols += cols % 2; rows = Math.ceil(cv.height / ch);
    scv.width = cols * 2; scv.height = rows * 4; ctx.setTransform(2 * DPR / cw, 0, 0, 4 * DPR / ch, 0, 0);
    g = Ascii.grid(octx, cols, rows, cw, ch); DK.grid = {cw, ch, font: g.font};   // the other scripts draw with the same cell size
    far = []; let x = -60;
    while (x < W + 60) { const w = 50 + Math.random() * 90; far.push({x, w, h: H * (.14 + Math.random() * .3)}); x += w + 2; }
    buildings = []; x = -40;
    while (x < W + 80) {
      // lower on the left, where the text sits; full height on the right
      const k = Math.min(1, Math.max(0, (x / W - .1) / .5));
      const w = 40 + Math.random() * 70, h = H * (.1 + (.15 + Math.random() * .55) * (.3 + .7 * k));
      const wins = []; for (let wy = H - h + 14; wy < H - 10; wy += 16) for (let wx = x + 6; wx < x + w - 8; wx += 12) if (Math.random() < .45) wins.push([wx, wy, Math.random() < .7 ? '#FCEE0A' : '#00F0FF', Math.random()]);
      buildings.push({x, w, h, wins, neon: Math.random() < .35 ? (Math.random() < .5 ? '#FF2A6D' : '#00F0FF') : null});
      x += w + 4;
    }
    drops = Array.from({length: Math.round(W / 9)}, () => ({x: Math.random() * W, y: Math.random() * H, v: 6 + Math.random() * 8, l: 8 + Math.random() * 14}));
    cars = [];
    if (RM) draw();
  }
  function ascii() {
    octx.globalCompositeOperation = 'source-over'; octx.globalAlpha = 1; octx.fillStyle = '#000'; octx.fillRect(0, 0, cv.width, cv.height);
    Ascii.paint(g, ctx.getImageData(0, 0, scv.width, scv.height).data, scv.width, {floor: 9, lift: .3});
    octx.globalCompositeOperation = 'lighter'; octx.globalAlpha = .4; octx.drawImage(scv, 0, 0, cols * cw, rows * ch);   // soft glow under the text
    octx.globalAlpha = 1; octx.globalCompositeOperation = 'source-over';
  }
  function draw() {
    t++; px += (tx - px) * .05;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W * .72, H * .2, 10, W * .72, H * .2, Math.min(W, H) * .3);
    g.addColorStop(0, 'rgba(252,238,10,.10)'); g.addColorStop(1, 'rgba(252,238,10,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff6c2'; ctx.shadowColor = '#fff6c2'; ctx.shadowBlur = 30;
    ctx.beginPath(); ctx.arc(W * .72 - px * 6, H * .2, 30, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    // lightning
    if (!RM && !flash && Math.random() < .0012) {
      flash = 1; let bx = W * (.3 + Math.random() * .6), by = 0; bolt = [[bx, by]];
      while (by < H * .55) { bx += (Math.random() - .5) * 46; by += 14 + Math.random() * 26; bolt.push([bx, by]); }
    }
    if (flash) {
      ctx.fillStyle = `rgba(190,225,255,${flash * .13})`; ctx.fillRect(0, 0, W, H);
      if (flash > .35) { ctx.strokeStyle = `rgba(225,240,255,${flash})`; ctx.lineWidth = 1.5; ctx.beginPath(); bolt.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
      flash *= .86; if (flash < .03) flash = 0;
    }
    // far layer
    ctx.save(); ctx.translate(-px * 14, 0);
    ctx.fillStyle = '#0b131d'; for (const b of far) ctx.fillRect(b.x, H - b.h, b.w, b.h);
    ctx.restore();
    // flying traffic, between the layers
    if (!RM && cars.length < 3 && Math.random() < .006) { const dir = Math.random() < .5 ? 1 : -1; cars.push({x: dir > 0 ? -40 : W + 40, y: H * (.12 + Math.random() * .4), v: dir * (1.4 + Math.random() * 2.2), col: Math.random() < .5 ? '#FF2A6D' : '#00F0FF'}); }
    for (const c of cars) {
      c.x += c.v; const tail = c.x - Math.sign(c.v) * 34;
      const lg = ctx.createLinearGradient(c.x, 0, tail, 0); lg.addColorStop(0, c.col); lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = lg; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(tail, c.y); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillRect(c.x - 1, c.y - 1, 2, 2);
    }
    cars = cars.filter(c => c.x > -80 && c.x < W + 80);
    // near layer
    ctx.save(); ctx.translate(-px * 30, 0);
    for (const b of buildings) {
      ctx.fillStyle = '#101b28'; ctx.fillRect(b.x, H - b.h, b.w, b.h);
      for (const [wx, wy, col, ph] of b.wins) { ctx.globalAlpha = .45 + .5 * (Math.sin(t * .02 + ph * 20) * .5 + .5); ctx.fillStyle = col; ctx.fillRect(wx, wy, 6, 8); }
      ctx.globalAlpha = 1;
      if (b.neon) { ctx.fillStyle = b.neon; ctx.shadowColor = b.neon; ctx.shadowBlur = 14; ctx.globalAlpha = !RM && Math.random() < .02 ? .2 : 1; ctx.fillRect(b.x + 4, H - b.h + 20, 4, Math.min(80, b.h * .4)); ctx.shadowBlur = 0; ctx.globalAlpha = 1; }
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,240,255,.5)'; ctx.lineWidth = 1.6; ctx.beginPath();
    for (const d of drops) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 2, d.y + d.l); d.y += d.v; if (d.y > H) { d.y = -20; d.x = Math.random() * W; } }
    ctx.stroke();
    ascii();
  }
  hero.addEventListener('mousemove', e => { tx = e.clientX / innerWidth - .5; });
  hero.addEventListener('mouseleave', () => { tx = 0; });
  resize(); DK.onResize(resize);
  loop(cv, draw);
})();
