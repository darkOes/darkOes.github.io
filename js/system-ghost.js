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
    <div id="sg-marker" hidden aria-hidden="true"></div>
    <section id="sg-tour" hidden aria-labelledby="sg-topic">
      <div class="sg-title">
        <strong id="sg-topic"></strong><small id="sg-progress"></small>
        <button id="sg-leave" type="button" aria-label="${t('Close tour', 'Zamknij przewodnik')}">×</button>
      </div>
      <p id="sg-hint" aria-live="polite" aria-atomic="true"></p>
      <div class="sg-steps">
        <button id="sg-prev" type="button"></button>
        <button id="sg-try" type="button">${t('Open', 'Otwórz')} ↗</button>
        <button id="sg-next" type="button"></button>
      </div>
    </section>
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
    ['hide', '–', t('Hide', 'Ukryj')],
    ['tour', '→', t('Desktop tour', 'Oprowadź mnie')],
    ['explain', '?', t('Project guide', 'Przewodnik po projekcie')]
  ];
  const tips = {
    terminal: t('Try moon --orbit. I packed for two.', 'Wpisz moon --orbit. Spakowałem nas oboje.'),
    universe: t('I can still see our roof from here.', 'Wciąż widzę stąd nasz dach.'),
    moon: t('See the Earth? The whole city fits on my fingertip.', 'Widzisz Ziemię? Całe miasto mieści się na czubku palca.'),
    relay: t('Can you get my signal through?', 'Pomożesz mi przesłać sygnał?'),
    fm: t('A soundtrack for the skyline? I’ll keep time.', 'Muzyka do panoramy? Ja wybijam rytm.'),
    chat: t('Ask me about the city or our last flight.', 'Zapytaj mnie o miasto albo nasz ostatni lot.'),
    home: t('Five things to find. Start with the cat.', 'W domu jest pięć niespodzianek. Zacznij od kota.'),
    settings: t('You can turn off my hints here in my menu.', 'Moje dymki możesz wyciszyć w tym menu.'),
    advent: t('I’ll save our finds in the journal.', 'Zapiszę nasze odkrycia w dzienniku.'),
    flight: t('Two signals. One roof. Listen for 02:03.', 'Dwa sygnały. Jeden dach. Nasłuchuj o 02:03.'),
    files: t('Choose “How it works” for my project guide.', 'Wybierz „Jak to działa”, a oprowadzę Cię po projekcie.'),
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
  const tour = $('sg-tour'), marker = $('sg-marker'), next = $('sg-next'), prev = $('sg-prev'), tryIt = $('sg-try');
  const tourKey = 'dk-os-ghost-tour-v1';
  const stops = [
    ['files', t('Projects', 'Projekty'),
      t('Filter by topic or search by name. Try “Night Flight”.', 'Filtruj według tematu lub wpisz nazwę. Spróbuj „Night Flight”.')],
    ['whoami', 'WHOAMI',
      t('Meet darkOes, the person behind this city.', 'Poznaj darkOes, autora tego miasta.')],
    ['arcade', 'Arcade',
      t('Pick a game. The dock will still be here when you’re done.', 'Wybierz grę. Po rundzie wrócisz tu przez dolny pasek.')],
    ['search', t('Shortcuts', 'Skróty'),
      t('Press Ctrl+K or ⌘K to find an app. On a phone, tap the magnifier.', 'Wciśnij Ctrl+K lub ⌘K, by znaleźć aplikację. Na telefonie dotknij lupy.')]
  ];
  let step = -1, invitationTimer, invited = false;
  try { invited = !!localStorage.getItem(tourKey); } catch { invited = true; }
  function rememberTour(status) {
    invited = true;
    clearTimeout(invitationTimer);
    try { localStorage.setItem(tourKey,status); } catch {}
  }

  let space = 'city', focusedApp = null, app = null, front = null, muted = false, napping = false;
  let frame = 0, sleepTimer, toastTimer, delay, lastNotice = 0, pending = null;
  let previous = '', previousMail = window.DKGhost?.mail()[0]?.id;
  const announced = new Set();
  const unread = () => Number(desktop.querySelector('[data-app="mail"][data-count]')?.dataset.count) || 0;
  const mailText = () => t('Unread letters', 'Nieprzeczytane listy') + ' · ' + unread();
  const available = () => document.body.classList.contains('os-live') && !document.hidden &&
    !document.body.classList.contains('city-open') && $('gw')?.dataset.companion !== 'hidden' &&
    !document.querySelector('dialog[open]:not(#dk-os),#dk-lock[open],#gw.on,#os-apps:not([hidden])');
  function expression() {
    const mode = !tour.hidden || !note.hidden ? 'news' : !menu.hidden ? 'idle' : napping ? 'sleep'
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
    choices.get('explain').hidden = !Object.hasOwn(window.DKProjectGuide || {},app);
    dot.hidden = muted || !count || napping || !menu.hidden || !tour.hidden;
    agent.setAttribute('aria-label', menuName + (count && !muted ? '. ' + text : ''));
  }
  function choose(action) {
    if (action === 'mute') {
      $('gwMute').click();
      settings();
      return;
    }
    closeMenu(true);
    if (action === 'tour') { showStep(0); return; }
    if (action === 'explain') { window.DKOS?.explain(app); return; }
    if (action === 'hide') {
      $('gh-hide').click();
      desktop.querySelector('[data-app="ghost"],[data-app="home"]')?.focus({preventScroll:true});
      return;
    }
    window.DKOS?.open(action);
  }
  function settings() {
    muted = $('gwMute')?.getAttribute('aria-pressed') === 'true';
    if (muted) {
      pending = null;
      if (step < 0 && !tour.hidden) leaveTour(false);
      dismiss();
    }
    context();
    schedule();
  }
  function rest() {
    clearTimeout(sleepTimer);
    napping = false;
    if (!front && menu.hidden && note.hidden && tour.hidden && !root.hidden) {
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
      ...rects(desktop,'.os-win:not([hidden]),.os-shortcut,.os-top,.os-dock,.os-drawer:not([hidden])'),
      ...rects(document,'#top a,#top button,#top .os-identity,#top .tag,#top .title,#top .role,#top .intro,#top .model-info,#sky-map b,#sky-ads b,#lost-channel:not([hidden])')
    ];
  }
  function place() {
    const dock = box(desktop.querySelector('.os-dock'));
    const bar = desktop.querySelector('.os-top'), navbar = box(bar);
    const top = navbar?.bottom || 0;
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
        obstacles.push(...rects(document,'#top .os-identity,#lost-channel:not([hidden])'));
        const run = DK.RM ? 0 : Math.min(179, r.width * .35);
        for (const fraction of [.21,.6,.04]) {
          const left = r.left + fraction * (r.width - run - w);
          if (safe(obstacles, left, r.top - h - 2, w + run, h)) return at(left, r.top - h - 2, run);
        }
      }
    }
    const areas = occupied();
    const home = box(desktop.querySelector('.os-dock [data-app="ghost"]'));
    const spots = [.71,.51,.89,.33,.13].map(f => dock.left + (dock.width - w) * f);
    if (home?.width) spots.unshift(home.left + (home.width - w) / 2);
    for (const x of spots) {
      const y = dock.top - h - 3;
      if (safe(areas,x,y,w,h)) return at(x,y);
    }
    for (const x of [dock.right + 9,dock.left - w - 9,innerWidth - w - 8,8]) {
      for (const y of [dock.top, dock.top - h - 7, top + 8]) {
        if (safe(areas,x,y,w,h)) return at(x,y);
      }
    }
    // Without a free spot beside the dock, share the title bar with the window.
    if (front) {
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
    // Narrow layouts can leave only a gap in the top bar. Use the small
    // sprite there, keeping all navigation controls and labels clear.
    if (navbar?.height >= 35) {
      root.classList.add('sg-compact');
      const taken = rects(bar,'button,a,time,.os-current,.os-spaces,.os-tray');
      const y = navbar.top + (navbar.height - agent.offsetHeight) / 2;
      const width = agent.offsetWidth, height = agent.offsetHeight;
      for (let x = navbar.right - width - 8; x >= navbar.left + 8; x -= 5) {
        if (safe(taken,x,y,width,height)) return at(x,y);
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
  // The invitation only uses vacant skyline. Once accepted, keep the dock,
  // the top bar and the selected app control accessible on narrow screens.
  function positionTour(compact = false) {
    const intro = step < 0;
    tour.classList.toggle('sg-small',intro && compact);
    if (intro) next.textContent = compact ? t('Desktop tour','Oprowadź mnie') : t('Let’s go','Zaczynamy');
    const target = intro ? null : desktop.querySelector(
      step === stops.length - 1 ? '.os-top .os-tool[data-app="search"]' :
      '.os-dock .os-shortcut[data-app="' + stops[step][0] + '"]');
    const rect = box(target);
    marker.hidden = !rect?.width || !rect.height;
    if (!marker.hidden) Object.assign(marker.style, {
      left:rect.left + 'px', top:rect.top + 'px', width:rect.width + 'px', height:rect.height + 'px'
    });
    const anchor = box(agent), point = marker.hidden ? anchor : rect;
    const w = tour.offsetWidth, h = tour.offsetHeight, gap = 7;
    const bar = box(desktop.querySelector('.os-top')), dock = box(desktop.querySelector('.os-dock'));
    const low = (bar?.bottom || 0) + gap;
    const high = (dock?.top || innerHeight) - h - gap;
    const x = fitted(point.left + (point.width - w) / 2, gap, innerWidth - w - gap);
    const y = fitted(point.top + (point.height - h) / 2, low, high);
    const near = point.top > innerHeight / 2 ? high : low;
    const candidates = [
      [x,point.top - h - gap],[x,point.bottom + gap],
      [point.left - w - gap,y],[point.right + gap,y],[x,near]
    ];
    // If the ghost is directly above the highlighted dock icon, put the card
    // beside it. The icon itself always stays clickable.
    for (const edge of [anchor.left - w - gap,anchor.right + gap]) candidates.push([edge,near]);
    if (!intro) {
      for (const edge of [gap, innerWidth - w - gap, x]) {
        candidates.push([edge,near],[edge,near === low ? high : low]);
      }
    }
    const empty = [anchor,...occupied()];
    let spot = candidates.find(([x,y]) => safe(empty,x,y,w,h));
    if (!spot && intro) return !compact && positionTour(true);
    if (!spot) {
      const fixed = [anchor,bar,dock,...rects(desktop,'.os-head')].filter(Boolean);
      spot = candidates.find(([x,y]) => safe(fixed,x,y,w,h));
    }
    const [left,top] = spot || [x, fitted(near, gap, innerHeight - h - gap)];
    tour.style.left = Math.round(left) + 'px';
    tour.style.top = Math.round(top) + 'px';
    return true;
  }
  function showStep(index) {
    const intro = index < 0;
    if (!intro) rememberTour('started');
    step = index;
    pending = null;
    dismiss();
    tour.classList.toggle('sg-invite',intro);
    $('sg-topic').textContent = intro ? 'GHOST' : stops[index][1];
    $('sg-progress').textContent = intro ? t('4 stops', '4 kroki') : (index + 1) + ' / ' + stops.length;
    $('sg-hint').textContent = intro ? t('Want a quick desktop tour?', 'Oprowadzić cię po pulpicie?') : stops[index][2];
    prev.textContent = index <= 0 ? t('Skip', 'Pomiń') : t('Back', 'Wstecz');
    next.textContent = intro ? t('Let’s go', 'Zaczynamy') : index === stops.length - 1 ? t('Done', 'Koniec') : t('Next', 'Dalej');
    tryIt.hidden = intro;
    if (!intro) tryIt.setAttribute('aria-label', t('Open ', 'Otwórz ') + stops[index][1]);
    tour.hidden = false;
    rest();
    if (!positionTour()) { leaveTour(false,'menu'); return; }
    tour.scrollTop = 0;
    if (intro) rememberTour('offered');
    else next.focus({preventScroll:true});
  }
  function invite() {
    clearTimeout(invitationTimer);
    if (invited || muted || DK.RM || front || space !== 'city') return;
    invitationTimer = setTimeout(() => {
      if (invited || muted || !available() || root.hidden || front || space !== 'city' ||
        !note.hidden || !menu.hidden || !tour.hidden || document.querySelector('input:focus,textarea:focus')) return;
      showStep(-1);
    }, 3500);
  }
  function leaveTour(restore, status = 'skipped') {
    if (tour.hidden) return;
    rememberTour(status);
    step = -1;
    tour.hidden = marker.hidden = true;
    lastNotice = Date.now();
    rest();
    if (restore) agent.focus({preventScroll:true});
  }
  $('sg-leave').onclick = () => leaveTour(true);
  prev.onclick = () => step <= 0 ? leaveTour(true) : showStep(step - 1);
  next.onclick = () => step === stops.length - 1 ? leaveTour(true,'done') : showStep(step + 1);
  tryIt.onclick = () => {
    if (step < 0) return;
    const key = stops[step][0];
    if (step === stops.length - 1) leaveTour(true,'done');
    window.DKOS?.open(key);
    if (!tour.hidden) next.focus({preventScroll:true});
    schedule();
  };
  function openMenu() {
    leaveTour(false);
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
    if (!pending || root.hidden || !available() || !menu.hidden || !tour.hidden || muted || DK.RM) return;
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
    if (!tour.hidden || muted || DK.RM || announced.has(id) || !text || $('gw')?.dataset.companion === 'hidden') return;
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
      if (!document.hidden) leaveTour(false);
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
    if (!tour.hidden && ((step < 0 && front) || !positionTour())) leaveTour(false);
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
      invite();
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
      if (step < 0) leaveTour(false);
      if (!note.hidden) dismiss();
    }
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || root.hidden || (tour.hidden && menu.hidden && note.hidden)) return;
    if (!tour.hidden) leaveTour(tour.contains(document.activeElement));
    else if (!menu.hidden) closeMenu(true);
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
  if ($('os-apps')) watcher.observe($('os-apps'), {attributes:true, attributeFilter:['hidden']});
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
  else if (unread() && invited) notify('mail.unread', mailText());
})();
