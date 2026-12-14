(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const links = [...$('picker').querySelectorAll('a')];
  let pl = false, cleanup;
  try { pl = localStorage.getItem('dk-lang') === 'pl'; } catch {}
  const tr = (en, polish) => pl ? polish : en;
  function show() {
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
    if (id === 'transformer') cleanup = mountAttention(root, tr);
    else if (id === 'optimizers') cleanup = mountOptimizers(root, tr);
    else cleanup = window.mountSimulation(id, root, pl);
  }
  $('lang').addEventListener('click', () => {
    pl = !pl;
    try { localStorage.setItem('dk-lang', pl ? 'pl' : 'en'); } catch {}
    show();
  });
  window.addEventListener('hashchange', show);
  show();
})();
