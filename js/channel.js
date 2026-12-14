// One invitation per local calendar day. Never open a game automatically.
(() => {
  const notice = document.getElementById('lost-channel');
  let seen = '', timer;
  const close = () => { notice.hidden = true; };
  notice.querySelector('button').onclick = close;
  notice.querySelector('a').addEventListener('click', close);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !notice.hidden && !e.defaultPrevented && !document.querySelector?.('dialog[open]:not(#dk-os),.city-open')) {
      e.preventDefault?.();close();
    }
  });
  function check() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = new Date();
    timer = setTimeout(check, 60100 - now.getSeconds()*1000 - now.getMilliseconds());
    if (now.getHours() !== 2 || now.getMinutes() !== 3 || seen === now.toDateString()) return;
    seen = now.toDateString();
    try {
      if (localStorage.getItem('nf_0203_date') === seen || localStorage.getItem('dk-ghost-muted') === '1') return;
      localStorage.setItem('nf_0203_date', seen);
    } catch {}
    document.dispatchEvent(new CustomEvent('city-event', {detail:{type:'0203'}}));
    document.dispatchEvent(new CustomEvent('project-0203'));
    notice.hidden = false;
  }
  document.addEventListener('visibilitychange', check);
  window.addEventListener('pageshow', check);
  check();
})();
