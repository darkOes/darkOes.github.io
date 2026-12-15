(() => {
  'use strict';
  const {portrait, RM} = DK;
  const face = document.getElementById('face');
  const button = face.closest('.portrait-frame');
  const code = button.querySelector('.portrait-code');
  const n = portrait.cols, size = face.width;
  const samples = Uint8Array.from(atob(portrait.data), c => c.charCodeAt(0));
  const values = Float32Array.from(samples, v => Math.pow(Math.min(1, Math.max(0, v - 13) / 176), .82));

  // A staggered halftone screen. Keep a little continuous tone between dots
  // so the facial features survive scaling to a small phone viewport.
  function print() {
    const ctx = face.getContext('2d');
    const page = ctx.createImageData(size, size);
    const pitch = size / n;
    for (let y = 0; y < size; y++) {
      const row = Math.floor(y / pitch), shift = (row % 2) * pitch / 2;
      const dy = (y + .5) % pitch - pitch / 2;
      for (let x = 0; x < size; x++) {
        const col = Math.min(n - 1, Math.floor((x + shift) / pitch));
        const light = values[row * n + col];
        const dx = (x + shift + .5) % pitch - pitch / 2;
        const edge = Math.sqrt(light / Math.PI) * pitch - Math.sqrt(dx * dx + dy * dy);
        const dot = Math.max(0, Math.min(1, .5 + edge * .85));
        const ink = light * .51 + dot * .49;
        const i = (y * size + x) * 4;
        page.data[i] = 4 + 246 * ink;
        page.data[i+1] = 9 + 245 * ink;
        page.data[i+2] = 16 + 239 * ink;
        page.data[i+3] = 255;
      }
    }
    ctx.putImageData(page, 0, 0);
  }

  // Cache both impressions. Hover moves a CSS mask, never a drawing loop.
  let lastAccent;
  function render() {
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--os-accent').trim() || '#68f6e2';
    if (accent === lastAccent) return code;
    if (!lastAccent) print();
    const ctx = code.getContext('2d');
    ctx.fillStyle = '#030811';
    ctx.fillRect(0, 0, size, size);
    ctx.globalAlpha = .67;
    ctx.drawImage(face, 0, 0);
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const message = '0+2=1';
    // Each character covers three dots across and four down. Average all
    // twelve so a strand of hair can't light up a whole character.
    for (let r = 0; r < n / 4; r++) {
      for (let c = 0; c < n / 3; c++) {
        let total = 0;
        for (let dy = 0; dy < 4; dy++) {
          const i = (r * 4 + dy) * n + c * 3;
          total += values[i] + values[i + 1] + values[i + 2];
        }
        const v = total / 12;
        if (v < .025) continue;
        ctx.fillStyle = v > .68 ? '#efffff' : accent;
        ctx.globalAlpha = Math.min(1, .055 + 1.16 * v);
        ctx.fillText(message[(c + 2 * r) % message.length], c * 12 + 6, r * 16 + 8);
      }
    }
    ctx.globalAlpha = 1;
    lastAccent = accent;
    return code;
  }

  // The clock can use the same print even when WHOAMI has never been opened.
  portrait.ascii = render;
  if (window.IntersectionObserver) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        render();
        observer.disconnect();
      }
    });
    observer.observe(face);
  } else render();
  document.addEventListener('dk-theme-change', () => { if (lastAccent) render(); });

  const clear = () => button.classList.remove('preview');
  if (!RM) {
    button.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || button.getAttribute('aria-pressed') === 'true') return;
      const rect = face.getBoundingClientRect();
      if (e.clientY > rect.bottom) return clear();
      button.style.setProperty('--x', e.clientX - rect.left + 'px');
      button.style.setProperty('--y', e.clientY - rect.top + 'px');
      button.classList.add('preview');
    });
    button.addEventListener('pointerleave', clear);
    button.addEventListener('pointercancel', clear);
  }
  button.addEventListener('click', () => {
    clear();
    button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
  });
})();
