// An OS companion. The portfolio chat owns the shared visibility and mute controls.
(() => {
  'use strict';
  const desktop = document.getElementById('dk-os');
  if (!desktop) return;
  const $ = id => document.getElementById(id);
  const t = (en, pl) => DK.pl ? pl : en;
  const root = document.createElement('aside');
  root.id = 'sys-ghost';
  root.hidden = true;
  root.setAttribute('aria-label', 'GHOST');
  const menuName = t('GHOST shortcuts', 'Skróty GHOST');
  root.innerHTML = `
    <button id="sg-agent" type="button" aria-controls="sg-menu" aria-expanded="false" aria-label="${menuName}">
      <span class="sg-form" aria-hidden="true"> .---.
/<b id="sg-eyes"> o o </b>\\
|  <i id="sg-mouth">u</i>  |
<span class="sg-feet">^v^v^v^</span></span>
      <span class="sg-zzz" aria-hidden="true">z Z</span>
      <span id="sg-dot" hidden aria-hidden="true"></span>
    </button>
    <div id="sg-note" role="status" hidden></div>
    <div id="sg-menu" role="group" aria-label="${menuName}" hidden>
      <div class="sg-title"><strong>GHOST</strong><span id="sg-state"></span>
        <button type="button" id="sg-close" aria-label="${t('Close', 'Zamknij')}">×</button></div>
      <p id="sg-context"></p>
      <div class="sg-actions"></div>
    </div>`;
  document.body.append(root);
  const agent = $('sg-agent'), menu = $('sg-menu'), note = $('sg-note'), dot = $('sg-dot');
  const actions = [
    ['chat', '>_', t('Chat', 'Czat')],
    ['mail', '@', t('Mail', 'Poczta')],
    ['home', '/\\', t('My flat', 'Dom')],
    ['journal', '[]', t('Journal', 'Dziennik')],
    ['mute', '~', t('Mute', 'Wycisz')],
    ['hide', '–', t('Hide', 'Ukryj')]
  ];
  const tips = {
    terminal: t('Try typing 0203 in the terminal.', 'Spróbuj wpisać 0203 w terminalu.'),
    fm: t('A soundtrack for the skyline? I’ll keep time.', 'Muzyka do panoramy? Ja wybijam rytm.'),
    chat: t('Ask me about the city or our last flight.', 'Zapytaj mnie o miasto albo nasz ostatni lot.'),
    home: t('Five things to find. Start with the cat.', 'W domu jest pięć niespodzianek. Zacznij od kota.'),
    settings: t('You can turn off my hints here in my menu.', 'Moje dymki możesz wyciszyć w tym menu.'),
    advent: t('I’ll save our finds in the journal.', 'Zapiszę nasze odkrycia w dzienniku.'),
    flight: t('Two signals. One roof. Listen for 02:03.', 'Dwa sygnały. Jeden dach. Nasłuchuj o 02:03.'),
    files: t('Looking for Night Flight? Try the search.', 'Szukasz Night Flight? Zajrzyj do wyszukiwarki.'),
    lab: t('I’ll watch the experiments from up here.', 'Stąd świetnie widać eksperymenty.'),
    ghost: t('Come upstairs. I saved you the window seat.', 'Wpadnij do mnie. Miejsce przy oknie jest twoje.'),
    city: t('Watch those windows. The city is still awake.', 'Spójrz w okna. Miasto jeszcze nie śpi.')
  };
  const roles = {
    idle:['o o','u',t('On duty','Na dyżurze')],
    walk:['^ ^','u',t('Exploring','W drodze')],
    read:['o O','-',t('Reading','Czytam')],
    music:['^ ^','o',t('Listening','Słucham')],
    news:['O O','o',t('Message','Wiadomość')],
    sleep:['- -','.',t('Napping','Drzemka')]
  };
  const choices = new Map();
  for (const [key, symbol, label] of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.action = key;
    button.innerHTML = '<i aria-hidden="true"></i><span></span>';
    button.firstElementChild.textContent = symbol;
    button.lastElementChild.textContent = label;
    button.onclick = () => choose(key);
    menu.querySelector('.sg-actions').append(button);
    choices.set(key, button);
  }
  choices.get('hide').title = t('Show me again in Chat or My flat.', 'Przywrócisz mnie w czacie lub w domu.');

  let space = 'city', focusedApp = null, app = null, front = null, muted = false, napping = false;
  let frame = 0, sleepTimer, toastTimer, delay, lastNotice = 0, pending = null;
  let previous = '', previousMail = window.DKGhost?.mail()[0]?.id;
  const announced = new Set();
  const unread = () => Number(desktop.querySelector('[data-app="mail"][data-count]')?.dataset.count) || 0;
  const mailText = () => t('Unread letters', 'Nieprzeczytane listy') + ' · ' + unread();
  const available = () => document.body.classList.contains('os-live') && !document.hidden &&
    !document.body.classList.contains('city-open') && $('gw')?.dataset.companion !== 'hidden' &&
    !document.querySelector('dialog[open]:not(#dk-os),#dk-lock[open],#gw.on');
  function expression() {
    const mode = !note.hidden ? 'news' : !menu.hidden ? 'idle' : napping ? 'sleep'
      : app === 'fm' ? 'music' : app === 'mail' || app === 'terminal' ? 'read' : front ? 'walk' : 'idle';
    if (root.dataset.mode === mode) return;
    const [eyes, mouth, state] = roles[mode];
    root.dataset.mode = mode;
    $('sg-eyes').textContent = ' ' + eyes + ' ';
    $('sg-mouth').textContent = mouth;
    $('sg-state').textContent = state;
  }
  function context() {
    const count = unread();
    const text = count ? mailText() : t('Inbox clear.', 'Wszystkie listy przeczytane.');
    $('sg-context').textContent = app === 'mail' ? text : tips[app] || tips[space] || tips.city;
    choices.get('mail').lastElementChild.textContent = t('Mail','Poczta') + (count ? ' · ' + count : '');
    choices.get('mute').lastElementChild.textContent = muted ? t('Unmute', 'Włącz') : t('Mute', 'Wycisz');
    choices.get('mute').setAttribute('aria-pressed', String(muted));
    dot.hidden = muted || !count || napping || !menu.hidden;
    agent.setAttribute('aria-label', menuName + (count && !muted ? '. ' + text : ''));
  }
  function choose(action) {
    if (action === 'mute') {
      $('gwMute').click();
      settings();
      return;
    }
    closeMenu(true);
    if (action === 'hide') {
      $('gh-hide').click();
      desktop.querySelector('[data-app="ghost"],[data-app="home"]')?.focus({preventScroll:true});
      return;
    }
    window.DKOS?.open(action);
  }
  function settings() {
    muted = $('gwMute')?.getAttribute('aria-pressed') === 'true';
    if (muted) { pending = null; dismiss(); }
    context();
    schedule();
  }
  function rest() {
    clearTimeout(sleepTimer);
    napping = false;
    if (!front && menu.hidden && note.hidden && !root.hidden) {
      sleepTimer = setTimeout(() => {
        napping = true;
        expression();
        context();
      }, 12000);
    }
    expression();
    context();
  }

  // Find a free stretch of the window rim. Maximized windows only have
  // room inside the unused part of their title bar, between text and controls.
  const box = el => el?.getBoundingClientRect();
  const fitted = (n, low, high) => Math.max(low, Math.min(high, n));
  const rects = (scope, selector) => [...scope.querySelectorAll(selector)].map(box).filter(r => r.width && r.height);
  function safe(areas, x, y, w, h) {
    return x >= 0 && y >= 0 && x + w <= innerWidth && y + h <= innerHeight &&
      !areas.some(r => x < r.right + 2 && x + w > r.left - 2 && y < r.bottom + 2 && y + h > r.top - 2);
  }
  function occupied() {
    return [
      ...rects(desktop,'.os-win:not([hidden]),.os-shortcut,.os-top,.os-dock'),
      ...rects(document,'#top a,#top button,#top .tag,#top .title,#top .role,#top .intro,#top .model-info,#sky-map b,#sky-ads b,#lost-channel:not([hidden])')
    ];
  }
  function place() {
    const dock = box(desktop.querySelector('.os-dock'));
    const top = box(desktop.querySelector('.os-top'))?.bottom || 0;
    if (!dock?.width) return false;
    root.classList.remove('sg-compact');
    const w = agent.offsetWidth, h = agent.offsetHeight;
    const at = (x, y, run = 0) => {
      agent.style.left = Math.round(x) + 'px';
      agent.style.top = Math.round(y) + 'px';
      agent.style.setProperty('--sg-distance', (DK.RM ? 0 : Math.round(run)) + 'px');
      root.classList.toggle('sg-walk', run > 0 && !DK.RM);
      return true;
    };
    if (front) {
      const r = box(front);
      if (r.top - h - 2 >= top && r.width >= w + 24) {
        const obstacles = rects(desktop,'.os-win:not(.front):not([hidden]),.os-shortcut');
        const run = DK.RM ? 0 : Math.min(179, r.width * .35);
        for (const fraction of [.21,.6,.04]) {
          const left = r.left + fraction * (r.width - run - w);
          if (safe(obstacles, left, r.top - h - 2, w + run, h)) return at(left, r.top - h - 2, run);
        }
      }
      const head = front.querySelector('.os-head');
      const title = box(head?.querySelector('b'));
      const control = head && rects(head,'a,button')[0];
      if (title && control) {
        root.classList.add('sg-compact');
        const left = title.right + 6, room = control.left - left - 6 - agent.offsetWidth;
        if (room >= 0) {
          const run = Math.min(140,room);
          return at(left + (room - run) / 2, box(head).top + (box(head).height - agent.offsetHeight) / 2, run);
        }
        root.classList.remove('sg-compact');
      }
    }
    const areas = occupied();
    for (const fraction of [.71,.51,.89,.33,.13]) {
      const x = dock.left + (dock.width - w) * fraction;
      const y = dock.top - h - 3;
      if (safe(areas,x,y,w,h)) return at(x,y);
    }
    for (const x of [dock.right + 9,dock.left - w - 9,innerWidth - w - 8,8]) {
      for (const y of [dock.top, dock.top - h - 7, top + 8]) {
        if (safe(areas,x,y,w,h)) return at(x,y);
      }
    }
    return false;
  }
  function positionPanel(el) {
    const a = box(agent), w = el.offsetWidth, h = el.offsetHeight;
    const center = fitted(a.left + (a.width - w) / 2, 8, innerWidth - w - 8);
    const side = el === note && front ? a.bottom - h : a.top + (a.height - h) / 2;
    const mid = fitted(side, 8, innerHeight - h - 8);
    const choices = [[center, a.top - h - 6], [a.left - w - 8, mid], [a.right + 8, mid], [center, a.bottom + 6]];
    // Automatic notes yield to links, controls and windows. A visitor can
    // always read the same context by opening the assistant explicitly.
    const areas = el === note ? occupied() : [];
    let spot = choices.find(([x,y]) => safe(areas,x,y,w,h));
    if (!spot && el === note) return false;
    const [x,y] = spot || [center,mid];
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
    return true;
  }
  function openMenu() {
    if (!menu.hidden) { closeMenu(true); return; }
    dismiss();
    menu.hidden = false;
    agent.setAttribute('aria-expanded','true');
    rest();
    positionPanel(menu);
    choices.get('chat').focus({preventScroll:true});
  }
  function closeMenu(focus = false) {
    if (menu.hidden) return;
    menu.hidden = true;
    agent.setAttribute('aria-expanded','false');
    rest();
    if (focus) agent.focus({preventScroll:true});
  }
  function dismiss() {
    clearTimeout(toastTimer);
    note.hidden = true;
    note.textContent = '';
    rest();
  }
  function showPending() {
    if (!pending || root.hidden || !available() || !menu.hidden || muted || DK.RM) return;
    const {id, text} = pending;
    pending = null;
    if (announced.has(id) || (lastNotice && Date.now() - lastNotice < 45000)) return;
    note.textContent = text;
    note.hidden = false;
    if (!positionPanel(note)) { dismiss(); return; }
    lastNotice = Date.now();
    announced.add(id);
    rest();
    toastTimer = setTimeout(dismiss, 6200);
  }
  function notify(id, text) {
    if (muted || DK.RM || announced.has(id) || !text || $('gw')?.dataset.companion === 'hidden') return;
    // A letter takes priority over an app hint if the desktop is still starting.
    if (pending?.id.startsWith('mail.') && !id.startsWith('mail.')) return;
    pending = {id, text};
    clearTimeout(delay);
    delay = setTimeout(showPending, 1600);
  }
  function layout() {
    frame = 0;
    if (!available()) {
      root.hidden = true;
      closeMenu();
      dismiss();
      return;
    }
    const returned = root.hidden;
    root.hidden = false;
    front = desktop.querySelector('.os-win.front:not([hidden])');
    app = front?.dataset.window || focusedApp;
    if (!place()) { root.hidden = true; closeMenu(); dismiss(); return; }
    if (!menu.hidden) positionPanel(menu);
    if (!note.hidden && !positionPanel(note)) dismiss();
    const key = app || space;
    if (returned || key !== previous) {
      if (key !== previous && !note.hidden) dismiss();
      if (key !== previous && previous && (app || key !== 'city')) {
        const text = app === 'mail' ? mailText() : tips[key];
        notify('app.' + key, text);
      }
      previous = key;
      rest();
      if (returned && pending) {
        clearTimeout(delay);
        delay = setTimeout(showPending, 1800);
      }
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(layout);
  }

  agent.onclick = openMenu;
  $('sg-close').onclick = () => closeMenu(true);
  root.addEventListener('focusout', e => {
    if (e.relatedTarget && !root.contains(e.relatedTarget)) closeMenu();
  });
  document.addEventListener('pointerdown', e => {
    if (!root.contains(e.target)) {
      closeMenu();
      if (!note.hidden) dismiss();
    }
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || root.hidden || (menu.hidden && note.hidden)) return;
    if (!menu.hidden) closeMenu(true);
    else dismiss();
    e.preventDefault();
    e.stopPropagation();
  }, true);
  document.addEventListener('dk-desktop', e => {
    if (e.detail?.space) space = e.detail.space;
    focusedApp = e.detail?.app || null;
    if (e.detail?.live === false) closeMenu();
    schedule();
  });
  document.addEventListener('dk-window-move', schedule);
  let away = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) away = Date.now();
    else if (away && Date.now() - away >= 600000) {
      notify('mail.return.' + away, unread() ? mailText()
        : t('Welcome back. I kept an eye on the city.', 'Miło cię znów widzieć. Miasto pod kontrolą.'));
      away = 0;
    }
    schedule();
  });
  addEventListener('resize', schedule);
  addEventListener('pageshow', schedule);
  addEventListener('blur', () => closeMenu());
  const watcher = new MutationObserver(schedule);
  new MutationObserver(schedule).observe(document.body, {attributes:true, attributeFilter:['class']});
  watcher.observe(document.body, {subtree:true, attributes:true, attributeFilter:['open']});
  const settingsWatch = new MutationObserver(settings);
  settingsWatch.observe($('gw'), {attributes:true, attributeFilter:['data-companion','class']});
  settingsWatch.observe($('gwMute'), {attributes:true, attributeFilter:['aria-pressed']});
  const mailIcon = desktop.querySelector('[data-app="mail"]');
  if (mailIcon) new MutationObserver(context).observe(mailIcon, {attributes:true, attributeFilter:['data-count']});
  document.addEventListener('dk-ghost-update', () => {
    const newest = window.DKGhost?.mail()[0];
    if (newest && newest.id !== previousMail) notify('mail.' + newest.id, newest.title);
    previousMail = newest?.id;
    context();
  });
  settings();
  const recent = window.DKGhost?.mail().find(letter =>
    letter.id.startsWith('ghost.return.') && Date.now() - letter.date < 90000);
  if (recent) notify('mail.' + recent.id, recent.body);
  else if (unread()) notify('mail.unread', mailText());
})();
