(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const links = [...$('picker').querySelectorAll('a')];
  let pl = false, cleanup, capture;
  try { pl = localStorage.getItem('dk-lang') === 'pl'; } catch {}
  const preferred = new URLSearchParams(location.search).get('lang');
  if (preferred === 'pl' || preferred === 'en') pl = preferred === 'pl';
  const tr = (en, polish) => pl ? polish : en;
  function snapshots(id, current) {
    const key = 'dk-playground-' + id;
    const save = $('save'), load = $('load'), status = $('storage');
    const message = (text, error = false) => {
      status.dataset.error = String(error);
      status.textContent = text;
    };
    const stamp = time => new Date(time).toLocaleString(pl ? 'pl-PL' : 'en-GB', {
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
    });
    const invalid = () => message(tr('Invalid save. Save again to replace it.', 'Błędny zapis. Zapisz ponownie, aby go zastąpić.'), true);
    function read(restore) {
      let raw;
      try { raw = localStorage.getItem(key); }
      catch {
        message(tr('Browser storage unavailable.', 'Pamięć przeglądarki jest niedostępna.'), true);
        return;
      }
      load.disabled = !raw;
      if (!raw) {
        message(tr('One local save per experiment.', 'Jeden lokalny zapis na eksperyment.'));
        return;
      }
      try {
        if (raw.length > 300000) throw Error();
        const data = JSON.parse(raw);
        if (data.version !== 1 || data.id !== id || !Number.isSafeInteger(data.time) || !data.state) throw Error();
        if (restore) restore(data.state);
        message((restore ? tr('Loaded · ', 'Wczytano · ') : tr('Saved locally · ', 'Zapis lokalny · ')) + stamp(data.time));
      } catch { invalid(); }
    }
    save.disabled = load.disabled = true;
    save.onclick = load.onclick = capture = null;
    save.textContent = tr('Save', 'Zapisz');
    load.textContent = tr('Load', 'Wczytaj');
    message('');
    return (snapshot, restore) => {
      capture = snapshot;
      if (current) {
        try { restore(current); } catch { invalid(); }
      }
      save.disabled = false;
      save.onclick = () => {
        try {
          const time = Date.now();
          const raw = JSON.stringify({version: 1, id, time, state: snapshot()});
          if (raw.length > 300000) throw Error();
          localStorage.setItem(key, raw);
          load.disabled = false;
          message(tr('Saved locally · ', 'Zapisano lokalnie · ') + stamp(time));
        } catch {
          message(tr('Save failed. Check browser storage and free space.', 'Błąd zapisu. Sprawdź pamięć przeglądarki i wolne miejsce.'), true);
        }
      };
      load.onclick = () => read(restore);
      read();
    };
  }
  function show(current) {
    cleanup?.();
    cleanup = null;
    const pages = {
      transformer: [
        tr('Transformer', 'Transformer'),
        tr('Inside GHOST', 'Wewnątrz GHOST'),
        tr('Which characters get the most attention? Explore a tiny transformer running in your browser.',
           'Które znaki mają największą wagę przy kolejnej prognozie? Zobacz mechanizm uwagi małego transformera działającego w przeglądarce.')
      ],
      optimizers: [
        tr('Optimizers', 'Optymalizacja'),
        tr('One curve, three optimizers', 'Jedna krzywa, trzy optymalizatory'),
        tr('Train three identical networks on the same samples. Watch how the update rule changes the fit and the error.',
           'Trenuj trzy identyczne sieci na tych samych próbkach. Obserwuj, jak reguła aktualizacji wag wpływa na kształt krzywej i błąd.')
      ],
      driving: [
        tr('Driving', 'Jazda'), tr('Learning to drive', 'Nauka jazdy'),
        tr('A car learns to follow a circuit through trial and error. Watch its Q-table turn sensor readings into steering decisions.',
           'Auto uczy się pokonywać tor metodą prób i błędów. Zobacz, jak tablica Q łączy wskazania czujników z wyborem skrętu.')
      ],
      evolution: [
        tr('Evolution', 'Ewolucja'), tr('Genetic flight', 'Ewolucja lotu'),
        tr('Each glider inherits a flight plan. See which mutations help the next generation reach the target.',
           'Każdy szybowiec dziedziczy plan lotu. Sprawdź, które mutacje pomagają kolejnym pokoleniom dotrzeć do celu.')
      ],
      swarm: [
        tr('Swarm', 'Rój'), tr('Swarm behavior', 'Zachowanie roju'),
        tr('Three local rules let a flock move together without a leader. Drag the beacon to steer it.',
           'Trzy lokalne reguły pozwalają stadu poruszać się bez lidera. Przeciągnij punkt, aby zmienić kierunek lotu.')
      ]
    };
    const id = links.find(a => a.hash === location.hash)?.hash.slice(1) || 'transformer';
    document.documentElement.lang = pl ? 'pl' : 'en';
    $('lang').lang = pl ? 'en' : 'pl';
    $('lang').textContent = pl ? 'EN' : 'PL';
    $('lang').setAttribute('aria-label', tr('Zmień język na polski', 'Switch to English'));
    $('notes').textContent = tr('Engineering logs', 'Dziennik projektów');
    $('back').textContent = tr('← Projects', '← Projekty');
    $('source').textContent = tr('Source ↗', 'Kod źródłowy ↗');
    $('picker').setAttribute('aria-label', tr('Experiments', 'Eksperymenty'));
    for (const link of links) {
      link.querySelector('span').textContent = pages[link.hash.slice(1)][0];
      if (link.hash === '#' + id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    $('name').textContent = pages[id][1];
    $('intro').textContent = pages[id][2];
    document.title = pages[id][1] + ' // AI Playground';
    const root = $('experiment');
    root.replaceChildren();
    root.dataset.lab = id;
    const register = snapshots(id, current);
    if (id === 'transformer') cleanup = mountAttention(root, tr, register);
    else if (id === 'optimizers') cleanup = mountOptimizers(root, tr, register);
    else cleanup = window.mountSimulation(id, root, pl, register);
  }
  $('lang').addEventListener('click', () => {
    pl = !pl;
    try { localStorage.setItem('dk-lang', pl ? 'pl' : 'en'); } catch {}
    show(capture?.());
  });
  window.addEventListener('hashchange', () => show());
  show();
})();
