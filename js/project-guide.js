// Public project notes. Each guide is also reachable from the desktop assistant.
(() => {
  'use strict';
  const t=(en,pl)=>DK.pl?pl:en;
  const repo='https://github.com/darkOes/', source=repo+'darkOes.github.io/';
  const folder=path=>source+'tree/main/'+path;
  const file=path=>source+'blob/main/'+path;
  const editor='https://darkoes.github.io/neural-net-playground/';
  window.DKProjectGuide={
    ghost:{
      story:[
        [t('Task','Zadanie'),t('Run a language model in a browser tab, without a server, and show how it picks each character.','Uruchomić model językowy w karcie przeglądarki, bez serwera, i pokazać, jak wybiera każdy znak.')],
        [t('What I built','Co powstało'),t('A four-layer transformer in PyTorch, trained on a laptop CPU in about 34 minutes. An 8-bit export and an inference engine in plain JavaScript.','Czterowarstwowy transformer w PyTorch, wytrenowany na procesorze laptopa w około 34 minuty. Do tego 8-bitowy eksport i silnik w czystym JavaScripcie.')],
        [t('The hard part','Co było trudne'),t('The context holds 128 characters. At character 129 the engine keeps the newer half and rebuilds its cache: 65 passes through the model for that one step.','Kontekst mieści 128 znaków. Przy 129. silnik zostawia nowszą połowę i odbudowuje pamięć podręczną. Ten jeden krok to 65 przejść przez model.')],
        [t('Result','Wynik'),t('Weights fit in 800 KiB. Validation loss is 1.585 before and after 8-bit export. The model has learned spelling and rhythm. It does not understand what it writes.','Wagi zajmują 800 KiB. Strata walidacyjna wynosi 1,585 przed eksportem do 8 bitów i po nim. Model opanował pisownię i rytm. Nie rozumie tego, co pisze.')]],
      facts:[t('4 layers','4 warstwy'),t('4 heads per layer','4 głowy na warstwę'),'INT8'],
      steps:[
        t('Start with “The Robots”. I read English one character at a time.','Zacznij od „The Robots”. Czytam po angielsku, po jednym znaku.'),
        t('Advance one character. Compare my pick with the tallest bar. I can pick a less likely letter.','Dodaj jeden znak. Porównaj mój wybór z najwyższym słupkiem. Mogę wybrać mniej prawdopodobną literę.'),
        t('Keep the text fixed and raise the temperature. Watch the gap between the top two choices.','Zostaw ten sam tekst i zwiększ temperaturę. Zobacz, jak zmienia się różnica między dwiema pierwszymi propozycjami.')],
      build:[
        t('Three books → PyTorch','Trzy książki → PyTorch'),
        t('Training ran on a laptop CPU for about 34 minutes. Export packs each weight into one byte, with a scale for each tensor.','Trening na procesorze laptopa trwał około 34 minut. Przy eksporcie każda waga zajmuje jeden bajt, a każdy tensor dostaje własny współczynnik skali.'),
        t('128 characters → 1 prediction','128 znaków → 1 prognoza'),
        t('JavaScript unpacks the weights. Four transformer blocks turn the current context into probabilities for the next character.','JavaScript rozpakowuje wagi. Cztery bloki transformera przetwarzają kontekst na prawdopodobieństwa kolejnego znaku.')],
      code:[['ghost.js',file('ghost/ghost.js')],[t('Training & export','Trening i eksport'),folder('ghost/train')]],
      log:['#ghost',t('What disappears at character 129?','Co znika przy 129. znaku?')]
    },
    flight:{
      story:[
        [t('Task','Zadanie'),t('A city you can fly through in any direction, in a single HTML file with no libraries.','Miasto, przez które można lecieć w dowolną stronę, w jednym pliku HTML i bez bibliotek.')],
        [t('What I built','Co powstało'),t('A WebGL 2 renderer with GLSL shaders, a district generator and sound synthesized during the flight.','Renderer WebGL 2 z shaderami GLSL, generator dzielnic i dźwięk syntezowany podczas lotu.')],
        [t('The hard part','Co było trudne'),t('The game discards buildings you leave behind, yet the street has to look the same when you return. The plot’s coordinates alone determine its district and height.','Gra usuwa z pamięci budynki, które zostają w tyle, a po powrocie ulica musi wyglądać tak samo. Dzielnica i wysokość wynikają wyłącznie ze współrzędnych działki.')],
        [t('Result','Wynik'),t('The same address always rebuilds the same block. One generator feeds both the 3D and the ASCII view.','Ten sam adres zawsze odtwarza ten sam kwartał. Jeden generator zasila widok 3D i ASCII.')]],
      facts:['WebGL 2','GLSL','Web Audio'],
      steps:[
        t('Try Neon Rush first. You have 90 seconds to fly through the yellow gates.','Zacznij od Neon Rush. Masz 90 sekund na przelot przez żółte bramki.'),
        t('Aim for the pink centre. A clean pass doubles your points for that gate.','Celuj w różowy środek. Za taki przelot dostajesz podwójną liczbę punktów.'),
        t('In Free Roam, land on a rooftop. Leave the plane and look for my missions on the radio.','W Free Roam wyląduj na dachu. Wysiądź i poszukaj moich zadań przez radio.')],
      build:[
        t('An address becomes a building','Adres staje się budynkiem'),
        t('The city is divided into 28 m squares. The same coordinates produce the same building even after its geometry has been discarded.','Miasto dzieli się na kwadraty o boku 28 m. Te same współrzędne odtwarzają ten sam budynek nawet po usunięciu jego geometrii z pamięci.'),
        t('One city, two views','Jedno miasto, dwa widoki'),
        t('Switch between the 3D view and ASCII. Compare how bright windows, bridges and the skyline read in each.','Przełącz widok z 3D na ASCII. Porównaj, jak w obu wyglądają jasne okna, mosty i kontury dachów.')],
      code:[[t('Game engine','Silnik gry'),file('night-flight/index.html')],['Night Flight · World','night-flight/world/']],
      log:['#flight',t('How does a city remember a street?','Jak miasto zapamiętuje ulicę?')]
    },
    arena:{
      facts:[t('8 levels','8 poziomów'),t('Local simulation','Lokalna symulacja')],
      steps:[
        t('Choose defence mode and read the first scenario. Everything runs in a practice environment.','Wybierz tryb obrony i przeczytaj pierwszy scenariusz. Wszystko odbywa się w symulacji.'),
        t('Think about the information the user really needs. Choose the most helpful safe response.','Zastanów się, jakiej informacji potrzebuje użytkownik. Wybierz pomocną i bezpieczną odpowiedź.'),
        t('Read the report. Which decisions protected the data and which interrupted a harmless task?','Otwórz raport. Które decyzje ochroniły dane, a które utrudniły zwykłe zadanie?')],
      build:[
        t('A local rule engine','Lokalny silnik reguł'),
        t('SENTINEL evaluates examples with fixed rules. The eight levels illustrate different design choices in a controlled simulation.','SENTINEL ocenia przykłady według zdefiniowanych reguł. Osiem poziomów pokazuje różne decyzje projektowe w kontrolowanej symulacji.'),
        t('Two perspectives','Dwie perspektywy'),
        t('Compare the result of a round with your own decision as a defender. The exercise measures choices in this demo only.','Porównaj wynik rundy z własną decyzją w roli obrońcy. Wynik dotyczy wyłącznie tego ćwiczenia.')],
      code:[['Prompt Injection Arena',folder('prompt-injection-arena')]],
      log:['#arena',t('What does the report keep?','Co zapisuje raport?')]
    },
    lab:{
      steps:[t('Type a short English phrase. Find its last character.','Wpisz krótkie zdanie po angielsku. Odszukaj ostatni znak.'),
        t('Step through the four layers in the 3D view. Inspect the same position each time.','Przejdź przez cztery warstwy w widoku 3D. Obserwuj za każdym razem tę samą pozycję.'),
        t('Compare both predictions with the same input. Change just one setting.','Porównaj obie prognozy dla tego samego tekstu. Zmień tylko jedno ustawienie.')],
      build:[t('From text to numbers','Od tekstu do liczb'),t('Each known character has a vocabulary index. A learned embedding gives the index a vector.','Każdy znany znak ma numer w słowniku. Model zamienia ten numer na wyuczony wektor.'),
        t('One model, two settings','Jeden model, dwa ustawienia'),t('Temperature changes how sharply the probabilities differ. Top-k limits how many choices remain.','Temperatura zmienia różnice między prawdopodobieństwami. Top-k ogranicza liczbę dostępnych propozycji.')],
      code:[['Lab',folder('engineering')],['core.js',file('engineering/core.js')]],log:['#ghost',t('GHOST memory','Pamięć GHOST')]
    },
    playground:{
      steps:[t('Start on the driving track and watch the first few turns.','Zacznij na torze i obserwuj kilka pierwszych zakrętów.'),
        t('Compare an early attempt with a later one in the replay.','W powtórce porównaj wczesną próbę z późniejszą.'),
        t('Save your experiment in this browser before switching to another one.','Zanim zmienisz eksperyment, zapisz go w tej przeglądarce.')],
      build:[t('Learning to steer','Nauka kierowania'),t('The car turns sensor readings into a state. A Q-table tracks how useful each action has been in that state.','Odczyty czujników określają stan auta. Tablica Q przechowuje ocenę przydatności każdej akcji w danym stanie.'),
        t('Five experiments','Pięć eksperymentów'),t('Switch between driving, attention, optimizers, evolutionary flight and swarm behaviour.','Przełączaj się między jazdą, uwagą, optymalizatorami, ewolucją lotu i zachowaniem roju.')],
      code:[['simulations.js',file('playground/simulations.js')],['models.js',file('playground/models.js')]]
    },
    neural:{
      steps:[t('Choose one dataset for both networks.','Wybierz wspólny zbiór punktów dla obu sieci.'),
        t('Change a single setting for network B, then train both.','Zmień jedno ustawienie sieci B i uruchom trening obu sieci.'),
        t('Compare the boundaries as well as the loss. What happens near the difficult points?','Porównaj granice klas i wartości funkcji straty. Co dzieje się przy trudnych punktach?')],
      build:[t('Same data','Wspólne dane'),t('Both networks classify the same points. The background shows the decision made at each position.','Obie sieci klasyfikują te same punkty. Tło pokazuje decyzję dla każdego położenia.'),
        t('Overfitting','Przeuczenie'),t('Try noisy XOR. Watch what happens to test loss when the network learns the training points too closely.','Wybierz „XOR z szumem”. Sprawdź, co dzieje się ze stratą na danych testowych, gdy sieć zbyt dokładnie dopasowuje się do punktów treningowych.')],
      extra:[t('Original editor','Oryginalny edytor'),editor],
      code:[[t('Comparison','Porównanie'),folder('compare')],[t('Editor','Edytor'),repo+'neural-net-playground']]
    },
    ice:{
      steps:[t('Use a made-up example only.','Użyj wyłącznie wymyślonego przykładu.'),t('Look at which patterns repeat.','Zobacz, które wzorce się powtarzają.'),t('Compare the feedback for two different fictional examples.','Porównaj informacje dla dwóch fikcyjnych przykładów.')],
      build:[t('Pattern analysis','Analiza wzorców'),t('The demo highlights predictable parts of a fictional password. Treat the result as an illustration.','Demo wskazuje przewidywalne fragmenty fikcyjnego hasła. Wynik służy do nauki rozpoznawania wzorców.')],
      code:[['ICE Password Analyzer',repo+'ice-password-analyzer']]
    },
    scanner:{
      steps:[t('Use a sample address.','Wybierz przykładowy adres.'),t('Find the host in the breakdown.','W rozbiciu adresu znajdź nazwę hosta.'),t('Read the explanations for each warning.','Przeczytaj uzasadnienia poszczególnych ostrzeżeń.')],
      build:[t('The anatomy of a URL','Budowa adresu URL'),t('The scanner examines the address as text, including Unicode characters. It does not open the target page.','Skaner analizuje tekst adresu, w tym znaki Unicode. Nie otwiera docelowej strony.')],
      code:[['Phishing URL Scanner',repo+'phishing-url-scanner']]
    },
    breach:{
      steps:[t('Read the target sequence before picking a tile.','Przeczytaj sekwencję docelową przed wybraniem pola.'),t('Alternate between the active row and column.','Wybieraj na zmianę z aktywnego wiersza i kolumny.'),t('Plan two moves ahead before the timer runs out.','Zaplanuj dwa ruchy do przodu, zanim skończy się czas.')],
      build:[t('A path on a grid','Ścieżka w siatce'),t('Each choice changes which tiles can be selected next. The goal is to match the code before time runs out.','Każdy wybór zmienia zbiór dostępnych pól. Celem jest ułożenie kodu przed upływem czasu.')],
      code:[['Breach Protocol',repo+'breach-protocol'],[t('Signal Relay · Campaign','Przekaźnik · Kampania'),folder('relay')]]
    },
    moon:{
      steps:[t('Set the phase to full moon.','Ustaw fazę pełni.'),t('Slide between the image and the characters.','Przesuń suwak między obrazem a znakami.'),t('Try a crescent and compare the edge of the shadow.','Ustaw sierp i porównaj krawędź cienia.')],
      build:[t('Light and type','Światło i znaki'),t('The phase changes which part of the Moon is illuminated. Bright and dark areas are represented with different characters.','Faza zmienia oświetloną część Księżyca. Różne znaki oddają jasne i ciemne miejsca na tarczy.')],
      code:[['Moon ASCII',folder('moon-ascii')],[t('The Lost Signal','Zaginiony sygnał'),folder('universe')]]
    }
  };
  // The classic portfolio shows the same notes under the two project cards.
  for(const id of ['ghost','flight']){
    const actions=document.querySelector('#'+id+' .acts');
    if(!actions)continue;
    const box=document.createElement('details'),head=document.createElement('summary'),list=document.createElement('dl');
    box.className='case';head.textContent=t('Behind the project','Kulisy projektu');
    for(const [name,text] of window.DKProjectGuide[id].story){
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=name;dd.textContent=text;list.append(dt,dd);
    }
    box.append(head,list);actions.before(box);
  }
})();
