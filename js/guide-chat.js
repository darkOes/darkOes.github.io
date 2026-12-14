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
  title.textContent = 'GHOST';
  header.prepend(avatar());
  $('gwX').insertAdjacentHTML('beforebegin',
    `<button id="gwMode" type="button" aria-controls="gwTour" aria-expanded="false">${t('Guide me', 'Oprowadź mnie')}</button>`);
  header.insertAdjacentHTML('afterend', `
    <div class="gw-location"><span id="gwSpot"></span><span id="gwCount"></span></div>
    <div id="gwTour" hidden>
      <p id="gwTip" aria-live="polite"></p>
      <a id="gwVisit"></a>
      <div class="gw-steps">
        <button id="gwPrev" type="button">← ${t('Back', 'Wstecz')}</button>
        <button id="gwNext" type="button"></button>
      </div>
    </div>`);
  intro.textContent = t(
    'Ask about the portfolio in English or Polish. Other prompts start a sci-fi scene in English, generated on this device.',
    'Pytaj o portfolio po polsku lub angielsku. Na inne tematy model tworzy na tym urządzeniu scenkę sci-fi po angielsku.');
  footer.querySelector('span').textContent = t('This tab only', 'Tylko w tej karcie');
  footer.querySelector('span').insertAdjacentHTML('afterend',
    `<button type="button" id="gwClear">${t('Clear chat', 'Wyczyść czat')}</button>`);
  const tour = $('gwTour'), mode = $('gwMode'), clear = $('gwClear');
  const prev = $('gwPrev'), next = $('gwNext'), visit = $('gwVisit');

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
  const routeFor = place => place === 'silent' ? broadcast : Object.hasOwn(stops, place) ? stops[place] : null;
  function transmission() {
    const stage = Number($('silent-link').dataset.stage);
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
  function locate() {
    frame = null;
    const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let index = 0;
    for (let i = 1; i < sections.length; i++) {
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
    if (!frame) frame = requestAnimationFrame(locate);
  }
  function showTour(enabled) {
    if (enabled) stop();
    tour.hidden = !enabled;
    log.hidden = form.hidden = footer.hidden = enabled;
    mode.setAttribute('aria-expanded', String(enabled));
    mode.textContent = enabled ? t('Back to chat', 'Wróć do czatu') : t('Guide me', 'Oprowadź mnie');
    panel.setAttribute('aria-label', enabled ? guideName : chatName);
    if (!enabled) log.scrollTop = log.scrollHeight;
  }
  mode.onclick = () => showTour(tour.hidden);
  prev.onclick = () => sections[at - 1]?.scrollIntoView();
  next.onclick = () => {
    if (at + 1 < sections.length) sections[at + 1].scrollIntoView();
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
      label.textContent = kind === 'story' ? t('Generated by GHOST', 'Tekst modelu GHOST') : place === 'silent' ? 'GHOST // 24.12' : guideName;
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
  }
  clear.onclick = () => {
    stop();
    messages = [];
    save();
    log.replaceChildren(intro);
    language = pl ? 'pl' : 'en';
    input.value = '';
    input.focus();
  };
  // Only link to known public destinations. No URL is read from the chat or storage.
  function destination(text) {
    const q = text.toLowerCase().replace(/[?!. ]+$/, '');
    if (/^(where am i|what is here|what is this section|gdzie jestem|co tu jest|co to za sekcja)$/.test(q)) return sections[at].id;
    if (/^(what's next|what is next|next|co dalej|dalej)$/.test(q)) return sections[(at + 1) % sections.length].id;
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
    if (place || result.reply) {
      const answer = place === 'silent' ? transmission() : place ? stops[place][0] + ' // ' + stops[place][1] : result.reply;
      const lang = place ? document.documentElement.lang : language;
      line('a', answer, lang, place);
      remember('a', answer, lang, place);
      return;
    }
    log.setAttribute('aria-busy', 'true');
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
    locate();
    showTour(false);
    addEventListener('scroll', schedule, {passive:true});
    addEventListener('resize', schedule);
    (matchMedia('(pointer:coarse)').matches ? mode : input).focus({preventScroll:true});
  }
  trigger.onclick = () => open(!widget.classList.contains('on'));
  for (const receiver of [$('silent-radio'), $('ad-ghost')]) {
    receiver.hidden = false;
    receiver.onclick = () => {
      stop();
      open(true, receiver);
      const text = transmission(), lang = document.documentElement.lang;
      if (messages.at(-1)?.place !== 'silent' || messages.at(-1).text !== text) {
        line('a', text, lang, 'silent');
        remember('a', text, lang, 'silent');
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
    if (e.key === 'Escape' && widget.classList.contains('on')) open(false);
  });
})();
