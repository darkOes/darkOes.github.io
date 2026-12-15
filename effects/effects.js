/* Shared shell. Only the requested scene is loaded. */
const FX = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  function get(key) { try { return localStorage.getItem(key); } catch { return null; } }
  function put(key, value) { try { localStorage.setItem(key, value); return true; } catch { return false; } }
  const pl = (['en','pl'].includes(params.get('lang')) ? params.get('lang') : get('dk-lang')) === 'pl';
  const t = (en, polish) => pl ? polish : en;
  const lang = t('en','pl');
  const titles = {matrix:'Matrix', hollywood:'Hollywood', sleep:t('Night lake','Nocne jezioro'), pet:t('Byte','Bajt'), time:t('Time travel','Podróż w czasie')};
  const requested = params.get('mode');
  const mode = Object.hasOwn(titles, requested) ? requested : 'matrix';
  const embedded = params.get('embed') === 'os' && parent !== window && location.origin !== 'null';
  document.body.dataset.mode = mode;
  document.documentElement.lang = lang;
  document.title = titles[mode] + ' // darkOes.exe';
  $('title').textContent = titles[mode];
  // The desktop's generic FX shortcut has a picker. Named terminal commands go straight to their scene.
  if (!requested || params.get('picker') === '1') {
    const select = document.createElement('select');
    select.setAttribute('aria-label',t('Terminal effect','Efekt terminala'));
    for (const [value,name] of Object.entries(titles)) {
      const option = document.createElement('option');
      option.value=value; option.textContent=name; select.append(option);
    }
    select.value=mode;
    select.onchange=()=>{
      params.set('picker','1'); params.set('mode',select.value);
      location.replace('?'+params.toString());
    };
    $('title').textContent='';
    $('title').append(select);
  }
  $('desktop').textContent = t('Desktop','Pulpit');
  for (const [id, route, type] of [['terminal','terminal','dk-resume'],['desktop','city','dk-home']]) {
    const link = $(id);
    link.href = '../?boot=' + route + '&dk-lang=' + lang;
    if (embedded) link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      parent.postMessage({type}, location.origin);
    });
  }
  const canvas = $('scene'), c = canvas.getContext('2d'), overlay = $('overlay');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const lite = () => reduce.matches || get('dk-lite') === '1';
  let paused = lite(), shown = true, onscreen = true, scene, frame = 0, last = 0, clock = 0, idle = 0;
  let w = 1, h = 1;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const tau = Math.PI * 2;
  const rand = seed => { const r = Math.sin(seed * 354.317 + 91.14) * 43758.546; return r - Math.floor(r); };
  function rect(x,y,width,height,color) { c.fillStyle = color; c.fillRect(x,y,width,height); }
  function line(x,y,x2,y2,color,width=1) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(x2,y2); c.lineWidth=width; c.strokeStyle=color; c.stroke();
  }
  function circle(x,y,r,color,fill=false) {
    c.beginPath(); c.arc(x,y,r,0,tau);
    if (fill) { c.fillStyle=color; c.fill(); }
    else { c.strokeStyle=color; c.lineWidth=1; c.stroke(); }
  }
  function label(text,x,y,size,color,align='left') {
    c.fillStyle=color; c.font='bold '+size+'px Consolas, "Courier New", monospace';
    c.textAlign=align; c.textBaseline='middle'; c.fillText(text,x,y);
  }
  function gradient(y,h,...colors) {
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function hint(text) { if ($('hint').textContent !== text) $('hint').textContent = text; }
  function make(tag, text, into=$('controls')) {
    const el = document.createElement(tag); el.textContent = text; into.append(el); return el;
  }
  function button(text, fn, aria) {
    const el=make('button',text);
    if (aria) el.setAttribute('aria-label',aria);
    el.type='button';
    el.addEventListener('click',()=>{ fn(); draw(); });
    return el;
  }
  function visible() { return scene && shown && onscreen && !document.hidden; }
  function draw() {
    if (!visible()) return;
    c.save(); scene.draw(w,h,clock,paused); c.restore();
  }
  function tick(now) {
    frame=0;
    if (!visible() || paused) return;
    if (!last || now-last >= 1000/(scene.fps||30)-1) {
      if (last) clock += Math.min(120,now-last)/1000;
      last=now; draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function wake() {
    if (mode!=='sleep') return;
    clearTimeout(idle);
    document.body.classList.remove('quiet');
    if (!paused && visible()) idle = setTimeout(()=>{
      if (!document.activeElement?.matches('a:focus-visible,button:focus-visible,select:focus')) document.body.classList.add('quiet');
    },4800);
  }
  function sync() {
    cancelAnimationFrame(frame); frame=last=0;
    $('pause').textContent = paused ? '▶' : 'Ⅱ';
    const name=paused ? t('Play animation','Włącz animację') : t('Pause animation','Zatrzymaj animację');
    $('pause').setAttribute('aria-label',name); $('pause').title=name;
    wake(); draw();
    if (visible() && !paused) frame=requestAnimationFrame(tick);
  }
  function size() {
    w=Math.max(1,canvas.clientWidth); h=Math.max(1,canvas.clientHeight);
    const scale=Math.min(2,devicePixelRatio||1,Math.sqrt(3000000/(w*h)));
    canvas.width=Math.max(1,Math.round(w*scale)); canvas.height=Math.max(1,Math.round(h*scale));
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0); draw();
  }
  function run(object) {
    scene=object;
    canvas.setAttribute('aria-label',scene.description);
    if (!requested || requested === mode) put('dk-found-'+mode,'1');
    size(); sync();
    new ResizeObserver(size).observe(canvas);
    new IntersectionObserver(([entry])=>{ onscreen=entry.isIntersecting; sync(); }).observe(canvas);
  }
  $('pause').onclick = () => { paused = !paused; sync(); };
  reduce.addEventListener?.('change',()=>{ paused=lite(); sync(); });
  addEventListener('storage',e=>{ if (e.key==='dk-lite') { paused=lite(); sync(); } });
  document.addEventListener('visibilitychange',sync);
  if (embedded) addEventListener('message',e=>{
    if (e.source!==parent || e.origin!==location.origin || e.data?.type!=='dk-visible' || typeof e.data.visible!=='boolean') return;
    shown=e.data.visible; sync();
  });
  for (const name of ['pointermove','pointerdown','focusin']) addEventListener(name,wake);
  for (const [name,fn] of [['pointerdown','tap'],['pointermove','move']]) {
    canvas.addEventListener(name,e=>{
      if (!scene || !e.isPrimary || (fn==='tap' && e.button!==0)) return;
      const b=canvas.getBoundingClientRect();
      if (fn==='tap') canvas.setPointerCapture(e.pointerId);
      scene[fn]?.(clamp((e.clientX-b.left)/w,0,1),clamp((e.clientY-b.top)/h,0,1),clock,e.buttons);
      if (paused || fn==='tap') draw();
    });
  }
  addEventListener('keydown',e=>{
    wake();
    if (!scene || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    if (e.key==='Escape' && !embedded) { $('terminal').click(); return; }
    if (e.target.closest('input,select') || (e.target.closest('a,button') && [' ','Enter'].includes(e.key))) return;
    if (scene.key?.(e.key,clock)) { e.preventDefault(); draw(); }
  });
  const script=document.createElement('script');
  script.src=mode+'.js';
  script.onerror=()=>hint(t('Scene did not load. Reload to try again.','Scena się nie wczytała. Odśwież stronę.'));
  document.head.append(script);
  return {c,t,lang,run,draw,hint,make,button,overlay,clamp,tau,rand,rect,line,circle,label,gradient,get,put,
    get clock(){return clock;},get paused(){return paused;}};
})();
