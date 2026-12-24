// Portfolio facts come from the bilingual classifier. Only fiction uses the GPT.
(() => {
  const {RM, pl} = DK;
  const t = (en, polish) => pl ? polish : en;
  const $ = id => document.getElementById(id);
  const widget = $('gw'), panel = $('gwP'), trigger = $('gwB'), log = $('gwO');
  const input = $('gwI'), send = $('gwG'), form = $('gwF'), footer = panel.querySelector('.ft');
  const header = panel.querySelector('.hd'), title = header.querySelector('span');
  const intro = log.querySelector('.n');
  const guideName = t('Portfolio guide', 'Przewodnik po portfolio');
  const chatName = t('Ask GHOST', 'Zapytaj GHOST');
  const loadingText = t('Loading GHOST…', 'Wczytuję GHOST…');
  const avatar = () => {
    const sprite = document.createElement('span');
    sprite.className = 'gw-sprite';
    sprite.setAttribute('aria-hidden', 'true');
    sprite.innerHTML = ' .---. \n/<b> o o </b>\\\n|  <i>-</i>  |\n^v^v^v^';
    return sprite;
  };
  trigger.replaceChildren(avatar());
  trigger.title = chatName;
  trigger.setAttribute('aria-label', chatName);
  trigger.setAttribute('aria-haspopup', 'dialog');
  panel.setAttribute('aria-label', chatName);
  title.innerHTML = 'GHOST <small>3.0</small><span id="gwMood"></span>';
  header.prepend(avatar());
  const faces = {
    curious: ['o o', '-', t('Curious', 'Ciekawość')],
    cheerful: ['^ ^', 'u', t('Happy', 'Radość')],
    surprised: ['O O', 'o', t('Surprised', 'Zdziwienie')],
    worried: ['o O', '~', t('Uneasy', 'Niepokój')],
    focused: ['- -', '.', t('Thinking', 'Skupienie')],
    asleep: ['- -', 'z', t('Sleepy', 'Senność')]
  };
  function mood(name) {
    if (widget.dataset.mood === name) return;
    widget.dataset.mood = name;
    const [eyes, mouth, caption] = faces[name];
    for (const sprite of widget.querySelectorAll('.gw-sprite')) {
      sprite.querySelector('b').textContent = ' ' + eyes + ' ';
      sprite.querySelector('i').textContent = mouth;
    }
    $('gwMood').textContent = caption;
    trigger.title = chatName + ' · ' + caption;
  }
  $('gwX').insertAdjacentHTML('beforebegin',
    `<button id="gwMode" type="button" aria-controls="gwTour" aria-expanded="false">${t('Guide me', 'Oprowadź mnie')}</button>`);
  header.insertAdjacentHTML('afterend', `
    <div class="gw-location"><span id="gwSpot"></span><span id="gwCount"></span></div>
    <div id="gwProfile">
      <details id="gwMemory">
        <summary><span id="gwSummary"></span></summary>
        <div id="gwFlight">
          <p id="gwGreeting"></p>
          <a href="night-flight/?story=0203">PROJECT 02:03 <b id="gwProject"></b></a>
          <a href="night-flight/?story=silent">Silent Night <b id="gwSilent"></b></a>
          <p id="gwStats"></p>
          <p id="gwSignal" hidden></p>
          <button type="button" id="gwForget">${t('Forget my visits', 'Zapomnij wizyty')}</button>
        </div>
      </details>
      <button id="gwMute" type="button" aria-label="${t('Mute GHOST hints', 'Wycisz podpowiedzi GHOST')}"></button>
    </div>
    <div id="gwTour" hidden>
      <p id="gwTip" aria-live="polite"></p>
      <a id="gwVisit"></a>
      <div class="gw-steps">
        <button id="gwPrev" type="button">← ${t('Back', 'Wstecz')}</button>
        <button id="gwNext" type="button"></button>
      </div>
    </div>`);
  widget.insertAdjacentHTML('beforeend', `
    <div id="gwAside" hidden>
      <span id="gwWhisper"></span>
      <button type="button" id="gwHush">${t('Mute', 'Wycisz')}</button>
      <button type="button" id="gwDismiss" aria-label="${t('Dismiss hint', 'Zamknij podpowiedź')}">×</button>
    </div>`);
  intro.textContent = t(
    'Ask about the portfolio in English or Polish. Other prompts start a sci-fi scene in English, generated on this device.',
    'Pytaj o portfolio po polsku lub angielsku. Na inne tematy model tworzy na tym urządzeniu scenkę sci-fi po angielsku.');
  footer.querySelector('span').textContent = t('This tab only', 'Tylko w tej karcie');
  footer.querySelector('span').insertAdjacentHTML('afterend',
    `<button type="button" id="gwClear">${t('Clear chat', 'Wyczyść czat')}</button>`);
  const tour = $('gwTour'), mode = $('gwMode'), clear = $('gwClear');
  const prev = $('gwPrev'), next = $('gwNext'), visit = $('gwVisit');

  // The chat stays in sessionStorage. The companion keeps its journal separately.
  // Night Flight is the sole writer of the player's saves.
  const memoryKey = 'dk-ghost-visits-v2', muteKey = 'dk-ghost-muted';
  const read = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const number = (v, max = 10000000) => Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
  const bits = n => number(n).toString(2).split('1').length - 1;
  const memory = read(memoryKey), profile = $('gwProfile'), aside = $('gwAside');
  let visits = number(memory.visits), previousBadges = number(memory.badges), muted = read(muteKey) === 1;
  let silent = 0, project = 0, badges = 0, latest = '', remembered = false;
  const stageLabel = (n, end) => n === end ? t('Complete ✓', 'Ukończono ✓')
    : n ? t('Resume ', 'Wznów ') + n + '/' + (end - 1) : t('Play ↗', 'Graj ↗');
  function readProgress() {
    const up = read('nf_up'), rep = read('nf_rep_v1');
    silent = number(read('nf_silent_v1').stage, 6);
    project = number(read('nf_0203_v1').stage, 5);
    badges = bits(up.badges);
    const rank = ['Rookie', 'Courier', 'Local', 'Headliner', 'Legend'].includes(rep.rank) ? rep.rank : '';
    const stats = [t('Badges ', 'Odznaki ') + badges, t('Signals ', 'Sygnały ') + bits(up.relics)];
    if (rank) stats.push(rank + ' · ' + number(rep.xp) + ' REP');
    if (rep.jobs || rep.wins) stats.push(t('Jobs ', 'Zlecenia ') + number(rep.jobs), t('Wins ', 'Wygrane ') + number(rep.wins));
    $('gwStats').textContent = stats.join('  /  ');
    $('gwSilent').textContent = stageLabel(silent, 6);
    $('gwProject').textContent = stageLabel(project, 5);
    $('gwSummary').textContent = project && project < 5 ? '02:03 · ' + stageLabel(project, 5)
      : silent && silent < 6 ? 'Silent Night · ' + stageLabel(silent, 6)
      : t('Flight log', 'Dziennik lotów') + (badges ? ' · ' + badges + ' ✦' : '');
    $('gwGreeting').textContent = visits > 1
      ? t('Welcome back, pilot. Visit ', 'Miło cię znów widzieć. Wizyta ') + '#' + visits + '.'
      : t('Your progress on this device', 'Twoje postępy na tym urządzeniu');
    $('gwForget').hidden = !remembered;
    if (!pending) mood(badges > previousBadges || visits > 1 ? 'cheerful' : idleFace());
  }
  function idleFace() {
    const hour = new Date().getHours();
    return hour < 6 ? 'asleep' : 'curious';
  }
  function arrive(resume = false) {
    const previous = read(memoryKey);
    previousBadges = number(previous.badges);
    const reload = performance.getEntriesByType?.('navigation')[0]?.type === 'reload';
    visits = number(previous.visits) + (resume || !reload || !previous.visits ? 1 : 0);
    try {
      localStorage.setItem(memoryKey, JSON.stringify({visits, badges:bits(read('nf_up').badges)}));
      remembered = true;
    } catch { visits = 0; remembered = false; }
    readProgress();
  }
  function forgetVisits() {
    try { localStorage.removeItem(memoryKey); } catch {}
    visits = 0; previousBadges = badges; remembered = false;
    readProgress();
  }
  $('gwForget').onclick = () => {
    forgetVisits();
    $('gwMemory').querySelector('summary').focus();
  };

  // City comments never open the chat, interrupt a modal or move focus.
  const news = {
    sleigh: ['cheerful', t('No engine. Just bells. Look up!', 'Nie słyszę silnika. Tylko dzwonki. Spójrz w górę!')],
    airship: ['curious', t('I can see the whole city from that airship.', 'Z tego sterowca widzę całe miasto.')],
    blackout: ['worried', t('The grid went dark. I can still hear you.', 'Zgasły światła. Nadal cię słyszę.')],
    fireworks: ['surprised', t('That burst lit up every window!', 'Ten rozbłysk rozświetlił wszystkie okna!')],
    '0203': ['worried', t('02:03. Two signals from Ashfall. Are you listening?', '02:03. Dwa sygnały z Popieliska. Słuchasz?')]
  };
  let hintTimer, moodTimer, arrivalHint, lastHint = -Infinity, hints = 0;
  function dismiss() {
    clearTimeout(hintTimer);
    clearTimeout(arrivalHint);
    aside.hidden = true;
  }
  function silence(on, persist = true) {
    muted = on;
    if (persist) try { localStorage.setItem(muteKey, on ? '1' : '0'); } catch {}
    if (on) dismiss();
    $('gwMute').setAttribute('aria-pressed', String(muted));
    $('gwMute').textContent = muted ? t('Hints off', 'Dymki wył.') : t('Hints on', 'Dymki wł.');
  }
  function whisper(text) {
    if (muted || widget.dataset.companion === 'hidden' || document.hidden || !aside.hidden || widget.classList.contains('on') || hints >= 3
      || Date.now() - lastHint < 55000 || document.querySelector('dialog[open], #lost-channel:not([hidden]), #nav-links.open, input:focus, textarea:focus')) return;
    lastHint = Date.now();
    hints++;
    $('gwWhisper').textContent = text;
    aside.hidden = false;
    hintTimer = setTimeout(() => { if (!aside.matches(':focus-within,:hover')) dismiss(); }, 9500);
  }
  aside.onpointerleave = () => { if (!aside.matches(':focus-within')) dismiss(); };
  aside.onfocusout = e => { if (!aside.contains(e.relatedTarget)) dismiss(); };
  $('gwDismiss').onclick = dismiss;
  $('gwMute').onclick = () => silence(!muted);
  $('gwHush').onclick = () => silence(true);
  silence(muted, false);
  document.addEventListener('city-event', e => {
    const key = e.detail?.type;
    if (!Object.hasOwn(news, key)) return;
    const [face, text] = news[key];
    latest = text;
    $('gwSignal').textContent = text;
    $('gwSignal').hidden = false;
    if (!pending) {
      mood(face);
      clearTimeout(moodTimer);
      moodTimer = setTimeout(() => { if (!pending) mood(idleFace()); }, 12000);
    }
    if (key === '0203') { dismiss(); lastHint = Date.now(); }
    else if (!RM && !muted) {
      // The first skyline frame can already contain a vehicle. Leave the
      // opening screen undisturbed before calling attention to it.
      const announce = () => {
        if (latest === text && $('top').getBoundingClientRect().bottom > 120) whisper(text);
      };
      const delay = 4500 - performance.now();
      if (delay > 0) arrivalHint = setTimeout(announce, delay);
      else announce();
    }
  });
  addEventListener('storage', e => {
    if (!e.key || e.key === muteKey) silence(read(muteKey) === 1, false);
    if (!e.key || e.key.startsWith('nf_')) readProgress();
  });

  // Follow the page while the panel is open. Manual scrolling and tour buttons
  // both use the same section geometry, including the end of a short last section.
  const stops = {
    top: ['Start',
      t('Try GHOST with the first line of your own story. Watch it guess one letter at a time.',
        'Daj GHOST pierwsze zdanie swojej historii. Zobacz, jak odgaduje kolejne litery.'),
      'ghost/', t('Try the model', 'Wypróbuj model')],
    projects: [t('Featured projects', 'Wybrane projekty'),
      t('Fly through Night Flight. In Neon Rush you have 90 seconds to cross as many gates as you can.',
        'Wystartuj w Night Flight. W trybie Neon Rush masz 90 sekund na przelot przez jak najwięcej bramek.'),
      'night-flight/', 'Night Flight'],
    lab: [t('Experiments', 'Eksperymenty'),
      t('Use the filters to find games or tools. In Neural Net Playground you can watch a network learn to separate points.',
        'Filtruj gry i narzędzia. W Neural Net Playground zobaczysz, jak sieć uczy się rozdzielać punkty.'),
      'https://darkoes.github.io/neural-net-playground/', 'Neural Net Playground'],
    'playground-ai': ['AI Playground',
      t('Try five experiments with attention, driving, evolution, flocks and optimizers. Change one setting at a time.',
        'Wypróbuj pięć eksperymentów z uwagą, autopilotem, ewolucją, rojem i optymalizatorami. Zmieniaj po jednym parametrze.'),
      'playground/', t('Explore the playground', 'Otwórz eksperymenty')],
    about: [t('Skills & logs', 'Warsztat i dziennik'),
      t('GHOST remembers 128 characters at once. The first engineering log shows what it keeps when you add one more.',
        'GHOST pamięta 128 znaków naraz. Pierwszy wpis w dzienniku pokazuje, co zostaje w pamięci po dodaniu kolejnego znaku.'),
      'logs/#ghost', t('Read the log', 'Przeczytaj wpis')],
    jack: ['Terminal',
      t('Type skills for examples of the work, or help to see the available commands.',
        'Wpisz skills, aby zobaczyć przykłady pracy, albo help, aby poznać dostępne komendy.'),
      'terminal/', t('Open terminal', 'Otwórz terminal')],
    contact: [t('Contact', 'Kontakt'),
      t('Use LinkedIn to discuss a project with darkOes. For questions about the code, visit GitHub.',
        'W sprawie współpracy napisz do darkOes na LinkedIn. Pytania o kod możesz zadać na GitHubie.'),
      'https://github.com/darkOes', 'GitHub']
  };
  const sections = [...document.querySelectorAll(Object.keys(stops).map(id => '#' + id).join(','))];
  // The broadcast is opt-in. It is an authored clue, separate from GPT output.
  const broadcast = ['GHOST 24.12', '', 'night-flight/?story=silent', 'Silent Night'];
  const projectRoute = ['PROJECT 02:03', '', 'night-flight/?story=0203', 'PROJECT 02:03'];
  const routeFor = place => place === 'silent' ? broadcast : place === '0203' ? projectRoute
    : Object.hasOwn(stops, place) ? stops[place] : null;
  function ashfall() {
    const ending = read('nf_0203_v1').ending;
    if (project === 5 && ending === 'city') return t(
      'I remember that roof. You put both voices on Skyline FM. Listen for Ashfall in the city news.',
      'Pamiętam ten dach. Dzięki tobie oba głosy trafiły do Skyline FM. W wiadomościach z miasta pojawiła się wzmianka o Popielisku.');
    if (project === 5 && ending === 'roof') return t(
      'The recording stayed on the roof, just as you asked. The lights are still on in Ashfall.',
      'Nagranie zostało na dachu, zgodnie z twoją decyzją. W Popielisku wciąż świeci nasza lampa.');
    if (project === 5) return t(
      'I remember the rooftop. You chose who got to hear the final recording. PROJECT 02:03 is complete.',
      'Pamiętam ten dach. To ty decydujesz, kto usłyszy ostatnie nagranie. Misja PROJECT 02:03 ukończona.');
    if (project) return 'PROJECT 02:03 · ' + stageLabel(project, 5) + '. ' + t(
      'Two signals, one recording. I kept your place in Ashfall.',
      'Dwa sygnały, jedno nagranie. Pamiętam, gdzie skończyliśmy na Popielisku.');
    return t(
      'At 02:03 two signals reach me from Ashfall. Join them, then decide on the rooftop who gets to hear the last recording. Or type 0203 in the terminal.',
      'O 02:03 docierają do mnie dwa sygnały z Popieliska. Połącz je i zdecyduj na dachu, kto usłyszy ostatnie nagranie. Możesz też wpisać 0203 w terminalu.');
  }
  function transmission() {
    const stage = silent || Number($('silent-link').dataset.stage);
    if (stage === 6) return t(
      'The star over Winter Square is shining again. Aurora is yours. One last echo waits in the terminal.',
      'Gwiazda nad Winter Square znów świeci. Aurora należy do ciebie. W terminalu czeka ostatnie echo.');
    if (stage > 0) return t(
      'I can still hear you. The metro, the port and Studio 808 carry three lost notes. Return to Silent Night to finish the melody.',
      'Wciąż cię słyszę. Metro, port i Studio 808 skrywają trzy zagubione nuty. Wróć do Silent Night i dokończ melodię.');
    return t(
      'At midnight the star on the tree went dark. Three notes went missing. Find them in the metro, the port and Studio 808 to light up Winter Square.',
      'O północy zgasła gwiazda na choince. Brakuje trzech nut. Poszukaj ich w metrze, porcie i Studio 808, żeby rozświetlić Winter Square.');
  }
  let at = -1, frame;
  function locate(stop) {
    frame = null;
    const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let index = 0;
    if(document.body?.classList?.contains('os-live')){
      const area={files:'projects',arcade:'projects',lab:'playground-ai',flight:'projects',ghost:'top',contact:'contact',whoami:'contact',terminal:'jack',about:'about'};
      const key=area[window.DKOS?.active]||area[window.DKOS?.space]||'top';
      index=Number.isInteger(stop)&&stop>=0&&stop<sections.length?stop:Math.max(0,sections.findIndex(s=>s.id===key));
    }else for (let i = 1; i < sections.length; i++) {
      if (bottom || sections[i].getBoundingClientRect().top <= Math.max(75, innerHeight * 0.26)) index = i;
    }
    if (at === index) return;
    at = index;
    const [name, tip, href, label] = stops[sections[at].id];
    $('gwSpot').textContent = name;
    $('gwCount').textContent = (at + 1) + ' / ' + sections.length;
    $('gwTip').textContent = tip;
    visit.href = href;
    visit.textContent = label + ' ↗';
    prev.disabled = !at;
    next.textContent = at === sections.length - 1 ? t('Finish', 'Zakończ') : t('Next →', 'Dalej →');
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(()=>locate());
  }
  function showTour(enabled) {
    if (enabled) stop();
    tour.hidden = !enabled;
    log.hidden = form.hidden = footer.hidden = profile.hidden = enabled;
    if (enabled) mood('curious');
    mode.setAttribute('aria-expanded', String(enabled));
    mode.textContent = enabled ? t('Back to chat', 'Wróć do czatu') : t('Guide me', 'Oprowadź mnie');
    panel.setAttribute('aria-label', enabled ? guideName : chatName);
    if (!enabled) log.scrollTop = log.scrollHeight;
  }
  mode.onclick = () => showTour(tour.hidden);
  function goToStop(index){
    if(document.body?.classList?.contains('os-live'))locate(index);
    else sections[index]?.scrollIntoView();
  }
  prev.onclick = () => goToStop(at-1);
  next.onclick = () => {
    if (at + 1 < sections.length) goToStop(at+1);
    else { showTour(false); mode.focus(); }
  };

  // Only conversation text is stored. Rebuild all DOM nodes with textContent.
  const storageKey = 'dk-ghost-history-v1';
  const limit = 24;
  let messages = [], language = pl ? 'pl' : 'en';
  const valid = m => m && ['u', 'a', 'story'].includes(m.kind) && ['pl', 'en'].includes(m.lang)
    && typeof m.text === 'string' && m.text.length <= 1600;
  function save() {
    clear.disabled = !messages.length;
    try {
      if (messages.length) sessionStorage.setItem(storageKey, JSON.stringify(messages));
      else sessionStorage.removeItem(storageKey);
    } catch { /* The chat can still be used with storage disabled. */ }
  }
  function line(kind, text, lang, place) {
    const row = document.createElement('div'), content = document.createElement('span');
    row.className = kind;
    if (kind !== 'u') {
      const label = document.createElement('strong');
      label.textContent = kind === 'story' ? t('Generated by GHOST', 'Tekst modelu GHOST')
        : place === 'silent' ? 'GHOST // 24.12' : place === '0203' ? 'GHOST // 02:03' : guideName;
      row.append(label);
    }
    content.lang = lang;
    content.textContent = text;
    row.append(content);
    const route = kind === 'a' && typeof place === 'string' && routeFor(place);
    if (route) {
      const link = document.createElement('a');
      link.href = route[2];
      link.textContent = route[3] + ' ↗';
      row.append(link);
      if (place === 'silent') {
        const receiver = document.createElement('a');
        receiver.href = 'terminal/#24.12';
        receiver.textContent = 'Terminal → tune 24.12';
        row.append(receiver);
      }
    }
    log.append(row);
    log.scrollTop = log.scrollHeight;
    return content;
  }
  function remember(kind, text, lang, place) {
    messages.push({kind, text, lang, place});
    messages = messages.slice(-limit);
    while (log.children.length > limit + 1) intro.nextElementSibling.remove();
    save();
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (Array.isArray(saved)) messages = saved.filter(valid).slice(-limit);
  } catch { /* New tab or unavailable storage. */ }
  messages.forEach(m => line(m.kind, m.text, m.lang, m.place));
  clear.disabled = !messages.length;

  let loading, run = 0, pending, opener = trigger;
  arrive();
  addEventListener('pageshow', event => {
    if (!event.persisted) return;
    // A player can change the shared setting in Night Flight, then use Back.
    silence(read(muteKey) === 1, false);
    arrive(true);
  });
  addEventListener('pagehide', dismiss);
  if (!RM) setTimeout(() => {
    if (badges > previousBadges && visits > 1) {
      whisper(t('A new badge! I updated your flight log.', 'Nowa odznaka! Jest już w dzienniku lotów.'));
    } else if (visits > 1 && $('top').getBoundingClientRect().bottom > 120) {
      if (project && project < 5) whisper(t('Welcome back. Resume PROJECT 02:03?', 'Miło cię widzieć. Wracamy do PROJECT 02:03?'));
      else if (silent && silent < 6) whisper(t('I remember your melody from Silent Night.', 'Pamiętam twoją melodię z Silent Night.'));
      else whisper(t('Welcome back. I saved you the window seat.', 'Miło cię widzieć. Zostawiłem ci miejsce przy oknie.'));
    }
  }, 18000);
  async function load() {
    if (!window.Ghost) await import('../ghost/ghost.js');
    return window.Ghost.load('ghost/');
  }
  function stop() {
    run++;
    if (pending) {
      const text = pending.textContent;
      if (text && text !== loadingText) remember('story', text, 'en');
      else pending.parentElement.remove();
      pending = null;
    }
    log.removeAttribute('aria-busy');
    widget.classList.remove('generating');
    send.textContent = t('SEND', 'WYŚLIJ');
    mood(idleFace());
  }
  function clearChat() {
    stop();
    messages = [];
    save();
    log.replaceChildren(intro);
    language = pl ? 'pl' : 'en';
    input.value = '';
  }
  clear.onclick = () => {
    clearChat();
    input.focus();
  };
  // Only link to known public destinations. No URL is read from the chat or storage.
  function destination(text) {
    const q = text.toLowerCase().replace(/[?!. ]+$/, '');
    if (/^(where am i|what is here|what is this section|gdzie jestem|co tu jest|co to za sekcja)$/.test(q)) return sections[at].id;
    if (/^(what's next|what is next|next|co dalej|dalej)$/.test(q)) return sections[(at + 1) % sections.length].id;
    if (/\b(02[.:]?03|ashfall|popielisk[oaue])\b/.test(q)) return '0203';
    if (/\b(silent night|cicha noc|24\.12|aurora|winter square)\b/.test(q)) return 'silent';
    if (/\b(night flight|neon rush)\b/.test(q)) return 'projects';
    if (/\bai playground\b/.test(q)) return 'playground-ai';
    if (/\bneural net playground\b/.test(q)) return 'lab';
  }
  async function reply(text) {
    const id = ++run;
    const result = PortfolioGuide.route(text, language);
    language = result.lang;
    line('u', text, language);
    remember('u', text, language);
    const place = destination(text);
    const myLog = /\b(flight log|my progress|my badges|remember me|moje postępy|moje odznaki|pamiętasz mnie|dziennik lotów)\b/i.test(text);
    const event = latest && /\b(city event|what just happened|co się stało|co się dzieje)\b/i.test(text);
    if (place || myLog || event || result.reply) {
      const answer = place === '0203' ? ashfall() : place === 'silent' ? transmission()
        : place ? stops[place][0] + ' // ' + stops[place][1]
        : myLog ? [$('gwGreeting').textContent, $('gwStats').textContent, 'Silent Night · ' + $('gwSilent').textContent,
          'PROJECT 02:03 · ' + $('gwProject').textContent].join('\n')
        : event ? latest : result.reply;
      const lang = place || myLog || event ? document.documentElement.lang : language;
      mood(place === '0203' && project !== 5 ? 'worried' : 'cheerful');
      line('a', answer, lang, place);
      remember('a', answer, lang, place);
      return;
    }
    log.setAttribute('aria-busy', 'true');
    mood('focused');
    widget.classList.add('generating');
    pending = line('story', loadingText, 'en');
    send.textContent = 'STOP';
    try {
      const model = await (loading ||= load().catch(e => { loading = null; throw e; }));
      if (id !== run) return;
      const said = model.clean(text).trim() || 'Hello.';
      model.reset();
      let logits = model.feed('DOMIN. ' + said + '\n\nHELENA.'), story = '';
      for (let i = 0; i < 240; i++) {
        const token = model.pick(model.probs(logits, 0.75, 20));
        const ch = model.vocab[token];
        story += ch;
        if (story.endsWith('\n\n') || (i > 110 && /[.!?]/.test(ch))) break;
        logits = model.step(token);
        if (!RM) {
          pending.textContent = story.replace(/\s+/g, ' ').trimStart();
          log.scrollTop = log.scrollHeight;
        }
        if (!RM || i % 8 === 7) {
          await new Promise(resolve => setTimeout(resolve, RM ? 0 : 22));
          if (id !== run) return;
        }
      }
      pending.textContent = story.replace(/\s+/g, ' ').trim() || '...';
      log.scrollTop = log.scrollHeight;
      stop();
    } catch {
      if (id !== run) return;
      stop();
      line('a', t('Could not load GHOST. Try again or ask about the portfolio.',
        'Nie udało się wczytać GHOST. Spróbuj ponownie albo zapytaj o portfolio.'), document.documentElement.lang);
    }
  }

  function open(on, source = trigger, restore = true) {
    dismiss();
    widget.classList.toggle('on', on);
    trigger.setAttribute('aria-expanded', String(on));
    if (!on) {
      stop();
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      frame = null;
      if (restore) opener.focus({preventScroll:true});
      return;
    }
    opener = source;
    readProgress();
    locate();
    showTour(false);
    addEventListener('scroll', schedule, {passive:true});
    addEventListener('resize', schedule);
    (matchMedia('(pointer:coarse)').matches ? mode : input).focus({preventScroll:true});
  }
  trigger.onclick = () => open(!widget.classList.contains('on'));
  // The roaming character and the chat share one hint queue and one mute setting.
  document.addEventListener('dk-ghost', e => {
    const {page, face, hint} = e.detail || {};
    if (page === 'retire') {
      dismiss();
      if (widget.classList.contains('on')) open(false);
    } else if (page === 'react' && widget.dataset.companion !== 'hidden') {
      if (!pending && !widget.classList.contains('on') && Object.hasOwn(faces, face)) mood(face);
      if (hint && !RM) whisper(hint);
    } else if (page === 'forget') {
      dismiss();
      clearChat();
      forgetVisits();
    }
  });
  for (const receiver of [$('silent-radio'), $('ad-ghost')]) {
    receiver.hidden = false;
    receiver.onclick = () => {
      stop();
      open(true, receiver);
      const place = DK.festive() ? 'silent' : '0203';
      const text = place === 'silent' ? transmission() : ashfall(), lang = document.documentElement.lang;
      if (messages.at(-1)?.place !== place || messages.at(-1).text !== text) {
        line('a', text, lang, place);
        remember('a', text, lang, place);
      }
    };
  }
  $('ask-ghost').onclick = e => open(true, e.currentTarget);
  $('gwX').onclick = () => open(false);
  form.onsubmit = e => {
    e.preventDefault();
    if (pending) return stop();
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    reply(text);
  };
  document.addEventListener('pointerdown', e => {
    if (widget.classList.contains('on') && !widget.contains(e.target) && !$('ask-ghost').contains(e.target)) {
      open(false, trigger, false);
    }
  });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    dismiss();
    if (widget.classList.contains('on')) open(false);
  });
})();
