// Common settings are applied before measuring the ASCII canvases.
window.DK = (() => {
  const root = document.documentElement, $ = id => document.getElementById(id);
  const pl = root.lang === 'pl', reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const RM = root.classList.contains('lite') || reduce.matches;
  root.classList.add('js');
  // Christmas runs from December 1 to January 6. Snow stays until the end of February.
  const festive = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
  root.classList.toggle('off-season', !festive());
  if (pl) {
    for (const e of document.querySelectorAll('[data-pl]')) e.textContent = e.dataset.pl;
    for (const e of document.querySelectorAll('[data-label]')) e.setAttribute('aria-label', e.dataset.label);
    $('gwI').placeholder = 'Co zbudowałeś?';
  }
  function save(key,value) {
    const url = new URL(location.href);
    try {
      localStorage.setItem(key,value);
      url.searchParams.delete(key);
    } catch { url.searchParams.set(key, value); }
    if (url.href === location.href) location.reload();
    else location.replace(url);
  }
  const fx = $('effects');
  $('lang').hidden = fx.hidden = $('menu').hidden = false;
  $('lang').onclick = () => save('dk-lang', pl ? 'en' : 'pl');
  fx.setAttribute('aria-pressed',String(!RM));
  fx.disabled = reduce.matches;
  fx.title = fx.disabled ? (pl?'Ograniczenie ruchu w systemie':'Reduced motion enabled by your system')
    : (pl?'Efekty i animacje':'Effects and animations');
  fx.setAttribute('aria-label',fx.title);
  fx.onclick = () => save('dk-lite',RM?'0':'1');
  reduce.addEventListener?.('change', () => location.reload());
  const menu=$('menu'), links=$('nav-links');
  function toggle(open) {
    menu.setAttribute('aria-expanded',String(open));
    links.classList.toggle('open',open);
  }
  menu.addEventListener('click',()=>toggle(!links.classList.contains('open')));
  document.addEventListener('click',e=>{ if (!menu.contains(e.target)) toggle(false); });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && links.classList.contains('open')) { toggle(false); menu.focus(); }
  });
  document.addEventListener('focusin',e=>{ if(!e.target.closest('nav')) toggle(false); });
  // Put the dropdown after the controls in keyboard order on a small screen.
  const compact = matchMedia('(max-width:990px)');
  function placeLinks() {
    toggle(false);
    const controls = menu.parentElement;
    if(compact.matches) controls.after(links); else controls.before(links);
  }
  placeLinks();
  compact.addEventListener?.('change',placeLinks);

  const filters=document.querySelector('.filters'), cards=[...document.querySelectorAll('#lab article')];
  function filter(key) {
    for(const btn of filters.children)btn.setAttribute('aria-pressed',String(btn.dataset.filter===key));
    for(const c of cards) {
      c.hidden=key!=='all' && !c.dataset.group.split(' ').includes(key);
      c.classList.remove('wide');
    }
    const shown=cards.filter(c=>!c.hidden);
    if(shown.length%2)shown[shown.length-1].classList.add('wide');
  }
  $('sky-security').addEventListener('click',()=>filter('security'));
  filters.hidden=false;
  filter('all');
  filters.addEventListener('click',e=>{if(e.target.dataset.filter)filter(e.target.dataset.filter);});
  $('proj-count').textContent=document.querySelectorAll('main article').length;
  $('code-count').textContent=document.querySelectorAll('.proj a[href^="https://github.com/"]').length;
  const monitor=document.querySelector('.monitor');
  monitor.hidden=false;
  const hs = (a,b) => {const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};
  function loop(canvas,render) {
    if(RM)return;
    let active=false, frame;
    function tick(t) {render(t);frame=requestAnimationFrame(tick);}
    if(!window.IntersectionObserver){render(0);return;}
    new IntersectionObserver(([entry])=>{
      if(active===entry.isIntersecting)return;
      active=entry.isIntersecting;
      if(active)frame=requestAnimationFrame(tick);
      else cancelAnimationFrame(frame);
    }).observe(canvas);
  }
  if(RM)$('fps').textContent=pl?'Efekty wyłączone':'FX OFF';
  else {
    let count=0,since=0;
    loop(monitor,t=>{
      if(!since || t-since>1800){count=0;since=t;}
      if(t-since>=1000){$('fps').textContent=Math.round(count*1000/(t-since))+' FPS';count=0;since=t;}
      count++;
    });
  }
  if(!RM && window.IntersectionObserver) {
    const io=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        const e=entry.target;
        io.unobserve(e);
        e.classList.add('animate-in');
        e.addEventListener('animationend',()=>e.classList.remove('animate-in'),{once:true});
      }
    });
    document.querySelectorAll('.reveal').forEach(e=>io.observe(e));
  }
  const sizers=[];
  let queued=false;
  function refresh(){
    if(!queued)requestAnimationFrame(()=>{queued=false;sizers.forEach(f=>f());});
    queued=true;
  }
  addEventListener('resize',refresh);
  document.fonts?.ready.then(refresh);
  return {festive, RM,pl,loop,hs,onResize:f=>sizers.push(f),grid:{}};
})();
