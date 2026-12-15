// GHOST's local notebook stores milestones, never chat messages or game saves.
(() => {
  const {pl, RM} = DK;
  const t = (en, polish) => pl ? polish : en;
  const $ = id => document.getElementById(id);
  const emit = (page, extra = {}) => document.dispatchEvent(new CustomEvent('dk-ghost', {detail:{page, ...extra}}));
  const widget = $('gw');
  const bookKey = 'dk-ghost-journal-v1', hiddenKey = 'dk-ghost-hidden';
  const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const write = (key, value) => {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch { return false; }
  };
  const message = (title, body) => ({title, body});
  const validText = s => typeof s === 'string' && s.length > 0 && s.length <= 420;
  const validMessage = m => m && validText(m.title) && validText(m.body);
  const validTime = n => Number.isSafeInteger(n) && n > 0 && n < 8640000000000000;
  let entries, seen, local = true, forgotten = false;
  function restore() {
    const saved = read(bookKey);
    entries = Array.isArray(saved?.entries) ? saved.entries.filter(e =>
      e && validText(e.id) && validTime(e.date) && validMessage(e.en) && validMessage(e.pl)).slice(0, 96) : [];
    seen = validTime(saved?.seen) ? saved.seen : 0;
  }
  restore();
  const previousVisit=seen;
  function save() {
    if (!forgotten) local = write(bookKey, {seen, entries});
  }
  function update() {
    if ($('gh-flat')?.open) renderJournal();
    document.dispatchEvent(new CustomEvent('dk-ghost-update'));
  }
  function record(id, en, polish, letter = false) {
    if (!validText(id) || entries.some(e => e.id === id)) return false;
    const pair = (m, label) => typeof m === 'string' ? message(label, m) : message(m?.title, m?.body);
    const item = {id, en:pair(en, 'Our adventure'), pl:pair(polish, 'Nasza przygoda'), date:Date.now(), letter};
    if (!validMessage(item.en) || !validMessage(item.pl)) return false;
    forgotten = false;
    entries.unshift(item);
    if (entries.length > 96) entries.pop();
    save();
    update();
    return true;
  }
  const localized = row => {
    const {title, body} = t(row.en, row.pl);
    return {id:row.id, title, body, date:row.date};
  };
  const activities = () => entries.map(localized);
  const mail = () => entries.filter(e => e.letter).map(localized);
  const has = id => entries.some(e => e.id === id);
  const stamp = new Intl.DateTimeFormat(pl ? 'pl-PL' : 'en-GB',
    {month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'});
  function gameNotes() {
    if (forgotten) return;
    for (const [id,title,plTitle,body,plBody] of [
      ['orbit','Orbit','Orbita','For the first time, all the windows in the city fit into one pixel.','Pierwszy raz wszystkie okna miasta zmieściły się w jednym pikselu.'],
      ['walk','Moon dust','Księżycowy pył','Your prints are still there. I counted them twice.','Twoje ślady wciąż tam są. Liczyłem je dwa razy.'],
      ['station','The station','Stacja','I left a spare key at the airlock.','Zostawiłem zapasowy klucz przy śluzie.'],
      ['galaxy','The star chart','Mapa gwiazd','We drew our first route beyond the Moon.','Wyznaczyliśmy pierwszą trasę za Księżycem.'],
      ['blackhole','Event horizon','Horyzont zdarzeń','I lost a second. Did you see where it went?','Zgubiłem sekundę. Wiesz, gdzie się podziała?'],
      ['relay','Signal Relay','Przekaźnik','First signal through. The night shift is listening.','Pierwszy sygnał dotarł. Nocna zmiana nas słyszy.'],
      ['photo','Skyline FM','Skyline FM','Your first shot made the night broadcast.','Twoje pierwsze zdjęcie trafiło do nocnej audycji.']
    ])if (read('dk-found-'+id)===1) record('discovery.'+id,message(title,body),message(plTitle,plBody));
    if (read('nf_silent_v1')?.stage === 6) record('flight.silent',
      message('Silent Night', 'Three notes, a glowing tree. I can see the star from my window again.'),
      message('Silent Night', 'Trzy nuty i rozświetlona choinka. Znów widzę gwiazdę z okna.'), true);
    if (read('nf_0203_v1')?.stage === 5) record('flight.0203',
      message('02:03', 'You made the call on the roof. I left a light on for Ashfall.'),
      message('02:03', 'Na dachu zapadła twoja decyzja. Zostawiłem zapalone światło dla Popieliska.'), true);
    if (read('nf_up')?.badges > 0) record('flight.badge',
      message('Night Flight', 'A badge for the shelf. It shines even with the lights out.'),
      message('Night Flight', 'Odznaka na półkę. Błyszczy nawet przy zgaszonym świetle.'));
  }
  function arrival() {
    const now = Date.now(), hours = (now - seen) / 3600000;
    const away = seen && hours >= 6;
    seen = now;
    record('ghost.key',
      message('A spare key', 'Come upstairs. Click the little ghost or open Room in our chat. I have a window seat with your name on it.'),
      message('Zapasowy klucz', 'Wpadnij na górę. Kliknij duszka albo wybierz Pokój w czacie. Miejsce przy oknie jest twoje.'), true);
    if (away) {
      const days = Math.floor(hours / 24);
      const note = days >= 7 ? [
        'A week or more! I drew a map of the clouds. It’s out of date already.',
        'Minął co najmniej tydzień! Narysowałem mapę chmur. Już jest nieaktualna.']
        : days ? ['I kept the lamp on. It’s good to see you again.', 'Czekałem przy lampce. Dobrze cię znowu widzieć.']
        : ['While you were out, a cat moved in. It seems to own the rug now.',
          'Kiedy cię nie było, wprowadził się kot. Chyba przejął dywan.'];
      record('ghost.return.' + now, message('While you were away', note[0]),
        message('Pod twoją nieobecność', note[1]), true);
      setTimeout(() => { if (!forgotten) emit('react', {face:'cheerful', hint:t(...note)}); }, 5200);
    }
    gameNotes();
    save();
  }

  // Follow the same seven stops as the tour. Wait for scrolling to settle
  // so a quick jump down the page doesn't collect all the stops.
  const stops = {
    top: ['curious', 69, 'Skyline', 'Panorama', 'That tiny blinking window is mine.', 'To migające okienko jest moje.'],
    projects: ['cheerful', 38, 'Projects', 'Projekty', 'Can I be your co-pilot in Night Flight?', 'Mogę być twoim drugim pilotem w Night Flight?'],
    'playground-ai': ['surprised', 61, 'AI Playground', 'AI Playground', 'I tried steering the car. We need a new fence.', 'Próbowałem prowadzić auto. Potrzebny nowy płot.'],
    lab: ['focused', 31, 'Lab', 'Laboratorium', 'If anyone asks, the blinking button was already like that.', 'Jakby co, ten przycisk już wcześniej migał.'],
    about: ['curious', 66, 'Workshop', 'Warsztat', 'There’s a log about how I think. I took notes.', 'Tu jest wpis o tym, jak myślę. Zrobiłem notatki.'],
    jack: ['focused', 42, 'Terminal', 'Terminal', 'Try typing 0203. I’ll listen in.', 'Wpisz 0203. Będę nasłuchiwać.'],
    contact: ['cheerful', 56, 'Contact', 'Kontakt', 'End of the line. Tea at my place?', 'Koniec trasy. Wpadniesz do mnie na herbatę?']
  };
  const sections = [...document.querySelectorAll(Object.keys(stops).map(id => '#' + id).join(','))];
  const buddy = document.createElement('button');
  buddy.id = 'gh-buddy';
  buddy.type = 'button';
  buddy.setAttribute('aria-haspopup', 'dialog');
  const roomLabel = t('Visit GHOST’s apartment', 'Odwiedź mieszkanie GHOST');
  buddy.setAttribute('aria-label', roomLabel);
  buddy.innerHTML = '<span class="gh-line" aria-hidden="true"></span>';
  const sprite = $('gwB').querySelector('.gw-sprite');
  const walker = sprite.cloneNode(true);
  buddy.append(walker);
  document.body.append(buddy);
  const face = () => {
    if (buddy.hidden) return;
    walker.innerHTML = sprite.innerHTML;
    buddy.dataset.mood = widget.dataset.mood;
  };
  new MutationObserver(face).observe(widget, {attributes:true, attributeFilter:['data-mood']});
  let stop = '', landing;
  function settle() {
    if (buddy.hidden || document.hidden || document.body?.classList?.contains('os-live') || !sections.length) return;
    const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const here = sections.filter(el => end || el.getBoundingClientRect().top <= Math.max(75, innerHeight * .35)).at(-1) || sections[0];
    if (here.id === stop) return;
    stop = here.id;
    const [mood, height, en, polish, quote, translation] = stops[stop];
    const hint = t(quote, translation);
    buddy.style.setProperty('--perch', (RM ? 66 : height) + 'vh');
    buddy.querySelector('.gh-line').textContent = hint;
    if (!forgotten && stop !== 'top') record('visit.' + stop, message(en, quote), message(polish, translation));
    // Wide screens have a hover/focus caption. Narrow screens use the
    // existing, rate-limited chat hints, with no second overlay.
    emit('react', {face:mood, hint:stop !== 'top' && !buddy.offsetWidth ? hint : ''});
  }
  function follow() {
    clearTimeout(landing);
    if (!buddy.hidden) landing = setTimeout(settle, 520);
  }
  addEventListener('scroll', follow, {passive:true});
  addEventListener('resize', follow);
  document.addEventListener('dk-desktop', event => { if (event.detail?.live === false) follow(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { seen = Date.now(); save(); }
    else follow();
  });
  addEventListener('pagehide', () => { seen = Date.now(); save(); });

  // The furniture itself is the navigation. The same objects are reachable
  // with Tab/Enter, left and right arrows, or their numbered shortcuts.
  const things = [
    ['window', t('Window', 'Okno'), 16],
    ['plant', t('Plant', 'Kwiat'), 35],
    ['lamp', t('Lamp', 'Lampa'), 48],
    ['radio', 'Radio', 64],
    ['cat', t('Cat', 'Kot'), 86]
  ];
  const apartment = t('Room', 'Pokój'), diary = t('Journal', 'Dziennik');
  const dialog = document.createElement('dialog');
  dialog.id = 'gh-flat';
  dialog.setAttribute('aria-labelledby', 'gh-name');
  dialog.innerHTML = `
    <div class="gh-head">
      <h2 id="gh-name">GHOST <small>// ${t('APARTMENT', 'MIESZKANIE')} 03</small></h2>
      <button id="gh-close" type="button" aria-label="${t('Close', 'Zamknij')}">×</button>
    </div>
    <div class="gh-tabs">
      <button type="button" id="gh-door" aria-controls="gh-room">${apartment}</button>
      <button type="button" id="gh-book" aria-controls="gh-log">${diary} <span id="gh-count"></span></button>
    </div>
    <div id="gh-room">
      <div id="gh-scene">
        <div class="gh-wall" aria-hidden="true"></div>
        <span class="gh-desk" aria-hidden="true">.-----------------------.
|  [___]         [___]  |
|__|                 |__|</span>
        <span class="gh-rug" aria-hidden="true">/   ~ ~ ~ ~ ~ ~ ~ ~   \\
'----------------------'</span>
        <span class="gh-shelf" aria-hidden="true">  _  _  _  <i id="gh-prize"></i>
 | || || |  /
=============</span>
        ${things.map(([id, name], i) => `
          <button type="button" class="gh-thing" id="gh-${id}" aria-label="${name}" title="${name}" aria-keyshortcuts="${i + 1}">
            <b aria-hidden="true">${i + 1}</b><span aria-hidden="true"></span>
          </button>`).join('')}
        <div id="gh-host" aria-hidden="true"></div>
      </div>
      <div class="gh-caption" aria-live="polite">
        <strong id="gh-place"></strong><p id="gh-note"></p>
        <a id="gh-go" hidden></a>
      </div>
    </div>
    <div id="gh-log" hidden>
      <p>${t('Our adventures on this device', 'Nasze przygody na tym urządzeniu')}</p>
      <ol id="gh-list"></ol>
      <p id="gh-empty">${t('Our next adventure goes here.', 'Tu zapiszemy kolejną przygodę.')}</p>
    </div>
    <div class="gh-controls">
      <button id="gh-show" type="button"></button>
      <button id="gh-quiet" type="button"></button>
      <button id="gh-erase" type="button" aria-expanded="false" aria-controls="gh-confirm">${t('Forget…', 'Zapomnij…')}</button>
    </div>
    <div id="gh-confirm" hidden>
      <p>${t('Delete this journal, mail, visit count and this tab’s chat? Game progress and settings will stay.',
        'Usunąć dziennik, listy, licznik wizyt i czat tej karty? Postępy w grze i ustawienia zostaną.')}</p>
      <button type="button" id="gh-delete">${t('Delete', 'Usuń')}</button>
      <button type="button" id="gh-cancel">${t('Cancel', 'Anuluj')}</button>
    </div>
    <p id="gh-storage" role="status"></p>`;
  document.body.append(dialog);
  $('gwProfile').insertAdjacentHTML('afterend', `<div id="gh-links">
    <button id="gh-visit" type="button" aria-haspopup="dialog">${apartment} ↗</button>
    <button id="gh-read" type="button" aria-haspopup="dialog">${diary} ↗</button>
    <button id="gh-hide" type="button"></button>
  </div>`);
  const guest = sprite.cloneNode(true);
  $('gh-host').append(guest);
  let on = true, view = false, channel = false, bloom = false, awake = false, selected = -1;
  function paint() {
    const scene = $('gh-scene');
    scene.classList.toggle('dim', !on);
    scene.classList.toggle('tuned', channel);
    const winter = $('top').classList.contains('winter');
    const light = winter ? '*  . *   . * .' : '.      )    + ';
    const skyline = view ? ' |#|_  /\\  |_ | ' : '  /\\  _|:|  |#| ';
    const art = [
      ['.----------------.', '| ' + light + ' |', '|   .   +    .   |', '|' + skyline + '|',
        '|_||_||_||_||_||_|', '=================='],
      [bloom ? '  (@) ' : '   .  ', ' \\ | /', '  \\|/ ', ' [___]', '  \\_/ '],
      ['  .-.  ', ' /' + (on ? '***' : '   ') + '\\ ', '/_____' + '\\', '   |   ', '  _|_  '],
      ['      /   ', ' .-------.', ' |' + (channel ? '02:03' : '88.08') + ' O|', ' |:::::::|', " '-------'"],
      [awake ? '  !     ' : '     z Z', ' /\\_/\\  ', awake ? '( ^.^ ) ' : '( -.- ) ', ' / > <\\_', '(_____)_)']
    ];
    things.forEach(([id], i) => {
      const item = $('gh-' + id);
      item.querySelector('span').textContent = art[i].join('\n');
      item.setAttribute('aria-pressed', String([view, bloom, on, channel, awake][i]));
    });
    $('gh-prize').textContent = has('flight.badge') ? '(*)' : ' | ';
    guest.querySelector('b').textContent = !on ? ' - - ' : awake ? ' ^ ^ ' : ' o o ';
    guest.querySelector('i').textContent = !on ? 'z' : channel ? 'o' : 'u';
  }
  function narrate(name, text, url, label) {
    $('gh-place').textContent = name;
    $('gh-note').textContent = text;
    $('gh-go').hidden = !url;
    if (url) {
      $('gh-go').textContent = label + ' ↗';
      $('gh-go').href = url;
    }
  }
  function visit(index) {
    selected = index;
    const [id, label, position] = things[index];
    $('gh-host').style.left = position + '%';
    if (id === 'window') view = !view;
    if (id === 'lamp') on = !on;
    if (id === 'plant') bloom = !bloom;
    if (id === 'cat') awake = !awake;
    if (id === 'radio') channel = !channel;
    paint();
    const lines = {
      window: view
        ? ['See the blue line? The last train is still running.', 'Widzisz niebieską linię? Ostatni pociąg wciąż jeździ.']
        : ['The wind carried a melody from Winter Square.', 'Wiatr przyniósł melodię z Winter Square.'],
      plant: bloom
        ? ['A flower! All it needed was one drop of pixel rain.', 'Zakwitł! Wystarczyła jedna kropla pikselowego deszczu.']
        : ['It folds up its petals when it gets shy.', 'Kiedy się wstydzi, zwija płatki.'],
      lamp: on
        ? ['There. Now you can see the cat hairs on everything.', 'O, teraz widać kocią sierść na wszystkim.']
        : ['Lights out. The city still paints stripes on my ceiling.', 'Ciemno. Miasto wciąż maluje mi paski na suficie.'],
      radio: channel
        ? ['Two voices through the static. Ashfall is calling.', 'Dwa głosy pośród szumu. Odzywa się Popielisko.']
        : ['Back to my station. The cat gets to pick the next song.', 'Znów moja stacja. Następną piosenkę wybiera kot.'],
      cat: awake
        ? ['Prrrr. That’s the engine of the whole place.', 'Mrrrr. To silnik napędzający całe mieszkanie.']
        : ['He’s asleep again. Please tiptoe.', 'Znów zasnął. Teraz chodzimy na palcach.']
    };
    const route = id === 'radio' && channel ? ['night-flight/?story=0203', 'PROJECT 02:03']
      : id === 'window' ? (view ? ['night-flight/?entry=city', 'Night Flight']
        : ['night-flight/?story=silent', 'Silent Night']) : [];
    const line = lines[id];
    narrate(label, t(...line), ...route);
    record('room.' + id, message('Apartment 03', line[0]), message('Mieszkanie 03', line[1]));
    if (things.every(([name]) => has('room.' + name)) && record('room.complete',
      message('Another spare key', 'You found all five corners of my room. The cat voted. You live here now.'),
      message('Drugi zapasowy klucz', 'Znasz już wszystkie pięć zakamarków. Kot zagłosował. Od dziś tu mieszkasz.'), true)) {
      $('gh-note').textContent += t(' A letter just arrived in our journal!', ' W dzienniku czeka nowy list!');
    }
  }
  things.forEach(([id], i) => { $('gh-' + id).onclick = () => visit(i); });
  dialog.addEventListener('keydown', e => {
    if ($('gh-room').hidden || !$('gh-confirm').hidden || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (/^[1-5]$/.test(e.key)) visit(Number(e.key) - 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const direction = e.key === 'ArrowLeft' ? -1 : 1;
      const i = things.findIndex(([id]) => e.target.id === 'gh-' + id);
      const current = i === -1 ? selected : i;
      const next = current === -1 ? (direction < 0 ? things.length - 1 : 0)
        : (current + direction + things.length) % things.length;
      $('gh-' + things[next][0]).focus();
    }
  });

  function renderJournal() {
    $('gh-count').textContent = entries.length;
    $('gh-empty').hidden = !!entries.length;
    $('gh-list').replaceChildren(...entries.map(row => {
      const item = document.createElement('li');
      const date = document.createElement('time');
      date.dateTime = new Date(row.date).toISOString();
      date.textContent = stamp.format(row.date);
      const name = document.createElement('strong');
      const note = document.createElement('p');
      const {title, body} = localized(row);
      name.textContent = (row.letter ? t('Mail / ', 'List / ') : '') + title;
      note.textContent = body;
      item.append(date, name, note);
      return item;
    }));
  }
  function visibility(hide, persist = true) {
    buddy.hidden = hide;
    widget.dataset.companion = hide ? 'hidden' : 'visible';
    if (persist) write(hiddenKey, hide ? 1 : 0);
    if (hide) $('gwDismiss').click();
    else { face(); stop = ''; follow(); }
    const label = hide ? t('Show GHOST', 'Pokaż GHOST') : t('Hide GHOST', 'Ukryj GHOST');
    $('gh-hide').textContent = $('gh-show').textContent = label;
  }
  function syncMute() {
    const muted = $('gwMute').getAttribute('aria-pressed') === 'true';
    $('gh-quiet').textContent = muted ? t('Unmute', 'Włącz dymki') : t('Mute', 'Wycisz');
    buddy.classList.toggle('muted', muted);
  }
  $('gh-hide').onclick = $('gh-show').onclick = () => visibility(!buddy.hidden);
  $('gh-quiet').onclick = () => { $('gwMute').click(); syncMute(); };
  new MutationObserver(syncMute).observe($('gwMute'), {attributes:true, attributeFilter:['aria-pressed']});
  function confirmErase(show) {
    $('gh-confirm').hidden = !show;
    $('gh-erase').setAttribute('aria-expanded', String(show));
    if (show) $('gh-cancel').focus();
  }
  $('gh-erase').onclick = () => confirmErase($('gh-confirm').hidden);
  $('gh-cancel').onclick = () => { confirmErase(false); $('gh-erase').focus(); };
  function resetRoom() {
    on = true;
    view = channel = bloom = awake = false;
    selected = -1;
    $('gh-host').style.left = '50%';
    paint();
    narrate('GHOST', t('Pick an object or press 1–5. I’ll show you around.',
      'Kliknij przedmiot lub naciśnij 1–5. Oprowadzę cię.'));
  }
  function forget() {
    forgotten = true;
    entries = [];
    seen = 0;
    emit('forget');
    resetRoom();
    update();
  }
  $('gh-delete').onclick = () => {
    const removed = write(bookKey, null);
    forget();
    confirmErase(false);
    $('gh-storage').textContent = removed ? t('Memories cleared.', 'Wspomnienia wyczyszczone.')
      : t('Storage unavailable. Cleared in this page only.', 'Brak dostępu do pamięci. Wyczyszczono tylko na tej stronie.');
    $('gh-erase').focus();
  };
  function open(journal) {
    if (!dialog.open) emit('retire');
    $('gh-room').hidden = journal;
    $('gh-log').hidden = !journal;
    $('gh-door').setAttribute('aria-pressed', String(!journal));
    $('gh-book').setAttribute('aria-pressed', String(journal));
    confirmErase(false);
    if (!journal) {
      record('room.entry', message('Apartment 03', 'Our first visit. The cat pretended to be asleep.'),
        message('Mieszkanie 03', 'Pierwsze odwiedziny. Kot udawał, że śpi.'));
      paint();
    }
    $('gh-storage').textContent = local ? t('Stored on this device only.', 'Zapis tylko na tym urządzeniu.')
      : t('Storage unavailable. This page only.', 'Brak dostępu do pamięci. Tylko na tej stronie.');
    syncMute();
    renderJournal();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    (journal ? $('gh-book') : $('gh-door')).focus({preventScroll:true});
  }
  const openHome = () => open(false), openJournal = () => open(true);
  $('gh-door').onclick = $('gh-visit').onclick = buddy.onclick = openHome;
  $('gh-book').onclick = $('gh-read').onclick = openJournal;
  $('gh-close').onclick = () => dialog.close();
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  document.addEventListener('dk-ghost', e => {
    if (e.detail?.page === 'home') openHome();
    if (e.detail?.page === 'journal') openJournal();
  });
  addEventListener('storage', e => {
    if (!e.key || e.key === hiddenKey) visibility(read(hiddenKey) === 1, false);
    if (!e.key || e.key === bookKey) {
      if (e.newValue == null) forget();
      else { forgotten = false; restore(); update(); }
    }
    if (['nf_up','nf_0203_v1','nf_silent_v1'].includes(e.key)||e.key?.startsWith('dk-found-')) gameNotes();
  });
  addEventListener('pageshow', event => {
    if (!event.persisted) return;
    if (local) restore();
    visibility(read(hiddenKey) === 1, false);
    if (!forgotten) arrival();
  });
  window.DKGhost = {openHome, openJournal, mail, activities, record, previousVisit};
  arrival();
  resetRoom();
  syncMute();
  visibility(read(hiddenKey) === 1, false);
})();
