/* Midnight Line • local December calendar and three city postcards */
(() => {
  'use strict';
  const pl = window.DK?.pl ?? document.documentElement.lang === 'pl';
  const t = (en, polish) => pl ? polish : en;
  const two = n => String(n).padStart(2, '0');
  const label = n => t('December ' + n, n + ' grudnia');
  const days = [
    ['tram', t('The paper ticket','Papierowy bilet'),
      t('A blue ticket slid out of the machine. Where the destination should be, someone had written “Home, wherever that is.”',
        'Z automatu wysunął się niebieski bilet. W miejscu celu podróży ktoś dopisał „Do domu, gdziekolwiek jest”.')],
    ['mast', t('Three knocks','Trzy stuknięcia'),
      t('Every hour, the roof antenna knocks three times. Tonight somebody in the building across the street knocked back.',
        'Co godzinę antena na dachu stuka trzy razy. Dziś ktoś z bloku naprzeciwko odpowiedział stukaniem.')],
    ['pines', t('The smallest tree','Najmniejsza choinka'),
      t('A fir is growing in a crack on platform four. The stationmaster put a single gold earring on its only branch.',
        'Ze szczeliny na peronie czwartym wyrasta jodła. Na jej jedynej gałązce zawiadowca zawiesił złoty kolczyk.')],
    ['tower', t('Occupied','Ktoś tam jest'),
      t('The old lighthouse is miles from the water. A student still climbs it every night to water the basil in the lantern room.',
        'Do morza jest stąd daleko. Co wieczór student wspina się na starą latarnię, żeby podlać bazylię przy reflektorze.')],
    ['ship', t('Cab 03','Taksówka 03'),
      t('A pilot draws slow circles over the hospital. From the third floor, the trail of her taxi looks just like a halo.',
        'Pilotka zatacza powolne koła nad szpitalem. Z trzeciego piętra smuga za taksówką wygląda jak aureola.')],
    ['roof', t('The red mitten','Czerwona rękawiczka'),
      t('Someone hung a lost mitten from the roof rail. By morning its twin was there, holding it by the thumb.',
        'Ktoś zawiesił zgubioną rękawiczkę na barierce dachu. Rano wisiała obok druga. Trzymały się za kciuki.')],
    ['bridge', t('One extra minute','Jeszcze minuta'),
      t('The bridge operator waits one extra minute before lifting the span. That’s how long it takes the baker to cross on his bicycle.',
        'Most podnosi się minutę później niż w rozkładzie. Tyle czasu potrzebuje piekarz, żeby przejechać na drugi brzeg rowerem.')],
    ['cafe', t('Reserved','Rezerwacja'),
      t('Min puts an empty bowl in the kiosk window. It means there’s soup left for anyone whose shift ran late.',
        'Min wystawia pustą miskę w oknie kiosku. To znak, że została zupa dla tych, którym przeciągnęła się zmiana.')],
    ['dish', t('Ocean weather','Pogoda na oceanie'),
      t('The radio dish catches a weather forecast from a fishing boat. Fine snow here. Flying fish over there.',
        'Antena przechwytuje prognozę z kutra rybackiego. Tu drobny śnieg. Tam latające ryby.')],
    ['moon', t('Half a moon','Pół księżyca'),
      t('One half of the moon hangs in the sky. The other half rolls down the train windows as we pull out of the station.',
        'Połówka księżyca wisi na niebie. Druga toczy się po oknach pociągu, kiedy ruszamy ze stacji.')],
    ['clock', t('Borrowed time','Pożyczony czas'),
      t('The clock above the depot is running backwards. “Just until everyone gets a day off,” says the mechanic.',
        'Zegar nad zajezdnią chodzi do tyłu. „Tylko do czasu, aż każdy dostanie wolne” mówi mechanik.')],
    ['wheel', t('The top cabin','Górna gondola'),
      t('The winter wheel stopped with a couple at the very top. They unfurled a tiny banner. “Take your time.”',
        'Diabelski młyn stanął z parą na samej górze. Rozwinęli mały transparent. „Nie spieszcie się”.')],
    ['roof', t('Balcony choir','Chór balkonowy'),
      t('A kettle whistles a high note. Two neighbours join in. By the time the tea is ready, a whole street is humming.',
        'Czajnik gwiżdże wysoką nutę. Dołącza dwóch sąsiadów. Zanim herbata się zaparzy, nuci już cała ulica.')],
    ['tram', t('The empty seat','Wolne miejsce'),
      t('A parcel travels alone on the midnight tram. At every stop somebody adds a little ribbon to the knot.',
        'Nocnym tramwajem podróżuje samotna paczka. Na każdym przystanku ktoś dowiązuje do niej małą wstążkę.')],
    ['tower', t('Ink on the snow','Atrament na śniegu'),
      t('A line of paw prints curls around the lighthouse. From above it spells a perfect question mark.',
        'Ślady łap zawijają się wokół starej latarni. Z góry widać idealny znak zapytania.')],
    ['bridge', t('A second sky','Drugie niebo'),
      t('The river froze overnight. A skater tests the ice by drawing a constellation between the reflections of the lamps.',
        'Przez noc zamarzła rzeka. Łyżwiarka rysuje konstelację pomiędzy odbiciami lamp.')],
    ['wheel', t('Seven colours','Siedem kolorów'),
      t('The operator lights one cabin per day of the week. We always spot Sunday first. It’s the one in pyjamas.',
        'Operator zapala po jednej gondoli na każdy dzień tygodnia. Niedzielę poznajemy od razu. Ma na sobie piżamę.')],
    ['dish', t('Voicemail','Poczta głosowa'),
      t('The observatory has saved a message from last winter. At first it sounds like static. Turn it up and you can hear skates.',
        'W obserwatorium zostało nagranie z zeszłej zimy. Najpierw słychać szum. Trochę głośniej i można rozpoznać łyżwy.')],
    ['clock', t('Eleven chimes','Jedenaście uderzeń'),
      t('The tower bell rings eleven times at midnight. The last note is carried down the stairs in a blue velvet box.',
        'O północy dzwon bije jedenaście razy. Ostatni dźwięk ktoś znosi po schodach w niebieskim aksamitnym pudełku.')],
    ['cafe', t('Secret ingredient','Tajemny składnik'),
      t('Min slips a handwritten recipe into every order. The last line reads “Invite someone who lives upstairs.”',
        'Min dokłada do zamówień odręcznie spisany przepis. W ostatniej linijce widnieje „Zaproś kogoś z piętra wyżej”.')],
    ['pines', t('A forest for one','Prywatny las'),
      t('The tram driver has painted tiny firs on her windscreen. On the longest night her route runs through a forest.',
        'Motornicza namalowała małe jodły na szybie tramwaju. W najdłuższą noc jej trasa prowadzi przez las.')],
    ['ship', t('Special delivery','Specjalna przesyłka'),
      t('A courier lands beside the radio mast. Inside a blue velvet box the missing twelfth note is still ringing.',
        'Przy maszcie radiowym ląduje kurier. W niebieskim aksamitnym pudełku wciąż wybrzmiewa brakujące dwunaste uderzenie.')],
    ['mast', t('Sound check','Próba dźwięku'),
      t('Every antenna turns towards platform four. Someone has clipped a microphone to the little tree’s golden earring.',
        'Wszystkie anteny obracają się ku peronowi czwartemu. Do złotego kolczyka małej jodły ktoś przypiął mikrofon.')],
    ['eve', t('The twelfth note','Dwunasta nuta'), '']
  ];
  const gifts = [
    ['comet', t('A comet in turquoise','Turkusowa kometa'),
      t('A sliver of the first snowstorm of the season. Keep the sky that only lasted a second.',
        'Okruch pierwszej śnieżycy tej zimy. Zachowaj niebo, które trwało tylko sekundę.')],
    ['aurora', t('A violet dawn','Fioletowy świt'),
      t('A flight recorder caught ribbons of light above the old city. Here’s one frame from the pilot’s window.',
        'Rejestrator lotu uchwycił wstęgi światła nad starym miastem. To jeden kadr z okna pilotki.')],
    ['orbital', t('A ring of gold','Złoty pierścień'),
      t('For one night a stray planet exchanged places with the moon. A souvenir from its first and only orbit.',
        'Zabłąkana planeta na jedną noc zamieniła się miejscami z księżycem. Pamiątka z jej jedynego okrążenia.')]
  ];
  const transmission = [
    t('Platform four, Christmas Eve. The last tram has stopped for us.', 'Peron czwarty, Wigilia. Ostatni tramwaj zatrzymał się dla nas.'),
    t('Min has brought soup. The driver has brought the forest.', 'Min przyniosła zupę. Motornicza przywiozła las.'),
    t('Here’s the note we saved for you. Listen for it in the snow.', 'Tę nutę zachowaliśmy dla Ciebie. Posłuchaj, jak brzmi w śniegu.'),
    t('There’s a seat beside the window. Merry Christmas, wherever home is.', 'Przy oknie jest wolne miejsce. Wesołych Świąt, gdziekolwiek jest Twój dom.')
  ];
// Each drawing is self-contained so a downloaded postcard needs no web fonts or scripts.
  function postcard(kind, number, name, stamp) {
    const ink='#071422', deep='#020e1a', gold='#ffd27e', snow='#e1f4ff', cyan='#70eaf2', cream='#ffebbe';
    const themes=[['#102343','#3194a2'],['#211842','#996291'],['#0b2142','#386cac'],['#302344','#cb765e']];
    const [sky,haze]=themes[kind==='aurora'?1:kind==='comet'?0:kind==='orbital'?3:number%4];
    let seed=number*8329+2512;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
    const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
    const shape=(d,c)=>`<path d="${d}" fill="${c}"/>`;
    const wire=(d,c,w=2)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
    const star=(x,y,s,c=gold)=>`<g transform="translate(${x} ${y}) scale(${s})">${shape('M0-15L2-2L11 0L2 2L0 15L-2 2L-11 0L-2-2Z',c)}</g>`;
    const tree=(x,y,size)=>`<g transform="translate(${x} ${y}) scale(${size})">${
      shape('M-3 0H3V-11H36L20-36H29L13-58H21L0-95L-21-58H-13L-29-36H-20L-36-11H-3Z',deep)+
      wire('M-36-11L-20-36H-29L-13-58H-21L0-95L9-79',snow,2)}</g>`;
    const moonX=number%2?175:447;
    let art=rect(0,0,640,384,'url(#daSky)');
    let flakes='';
    for(let i=0;i<148;i++)flakes+=`M${Math.floor(random()*640)} ${Math.floor(random()*327)}h${1+Math.floor(random()*2)}`;
    art+=wire(flakes,snow,1.3);
    if(kind==='aurora'||kind==='eve'){
      art+=`<g opacity=".63">${shape('M-30 170Q110-4 281 102T670 57V0H-30Z','url(#daAurora)')+
        shape('M-20 185Q93 41 273 120T694 46V0H-20Z','url(#daAurora)')}</g>`;
    } else if(kind==='comet'){
      art+=shape('M556 0L218 143L624 0Z','url(#daTail)')+wire('M222 143L580 0',cyan,2)+circle(215,145,60,'url(#daGlow)')+star(215,145,2.1,snow);
    } else if(kind==='orbital'){
      art+=`<g transform="rotate(-17,334,128)">${circle(334,128,80,gold)+shape('M259 103Q360 55 404 169A80 80 0 0 0 259 103',snow)+
        wire('M254 111C60 147 527 168 516 128Q512 114 414 111',gold,7)+wire('M147 126C98 181 548 157 521 129',snow,2)}</g>`+star(225,181,1.1,snow);
    } else {
      art+=circle(moonX,111,113,'url(#daGlow)')+circle(moonX,111,kind==='moon'?76:42,snow);
      if(kind==='moon')art+=circle(moonX+31,94,71,sky);
      art+=star(622-moonX,64,.85)+star(255,131,.48,snow);
    }
    for(let layer=0;layer<2;layer++){
      let towers='',lit='',cool='';
      for(let x=-5;x<645;){
        const w=14+Math.floor(random()*37), h=30+Math.floor(random()*(layer?85:121));
        const y=(layer?303:280)-h;
        towers+=`M${x} ${y}h${w}v${h}h-${w}Z`;
        if(random()>.42)towers+=`M${x+6} ${y}v-16h2v16Z`;
        for(let i=4;i<w-3;i+=7)for(let j=y+8;j<275;j+=10){
          if(random()<.63)continue;
          const win=`M${x+i} ${j}h3`;
          if(random()<.65)cool+=win;else lit+=win;
        }
        x+=w+Math.floor(random()*4);
      }
      art+=`<g opacity="${layer ? .95 : .53}">${shape(towers,layer?ink:'#264061')+wire(lit,gold,4)+wire(cool,'#4192ae',4)}</g>`;
    }
    art+=rect(0,281,640,103,deep)+rect(0,280,640,3,snow);
    if(kind==='tram' || kind==='info' || kind==='eve'){
      art+=wire('M0 148Q320 205 640 147M30 281V94M23 118H87M574 281V93M507 118H584',ink,5);
      art+=shape('M98 197H434L478 225V272H87V211Z','#103649')+
        wire('M87 215L98 197H434L478 225M280 197L308 174L346 197',snow,4);
      for(let i=0;i<8;i++)art+=rect(103+i*41,213,33,27,i%3?gold:cream);
      art+=rect(91,248,382,5,cyan)+rect(437,224,31,16,gold)+circle(465,261,8,snow)+circle(475,261,40,'url(#daGlow)');
      for(const x of [140,174,395,428])art+=circle(x,275,9,deep);
      if(kind==='eve')art+=tree(536,287,1.55)+star(536,140,1.3)+star(512,217,.6)+star(555,249,.7);
    }else if(kind==='mast'){
      art+=wire('M257 280L326 82L390 280M278 220H372L301 158H351L278 220M325 80V43M278 105H374M254 138H398',deep,8)+
        circle(325,43,41,'url(#daGlow)')+circle(325,43,6,gold)+wire('M299 26Q286 45 301 62M350 26Q366 43 352 62',cyan,3);
    }else if(kind==='dish'){
      art+=wire('M260 281L331 199L398 280M305 176L239 104L390 157Z',ink,8)+
        shape('M201 197Q384 318 430 82Z',deep)+wire('M201 197L430 82',snow,6)+star(239,104,1.2);
    }else if(kind==='pines'){
      for(const [x,s] of [[53,1.55],[143,1.1],[227,.9],[385,1.87],[484,1.43],[585,2.14]])art+=tree(x,289,s);
      art+=star(385,111,1.4)+star(403,202,.65)+star(353,245,.56)+star(402,233,.5);
    }else if(kind==='clock'||kind==='tower'){
      art+=shape('M265 281L292 113H353L375 281Z',deep)+rect(273,117,95,11,ink)+shape('M265 110L322 49L377 110Z',deep);
      if(kind==='clock')art+=rect(274,107,94,95,deep)+circle(321,154,37,cream)+wire('M321 123V154L302 169',deep,6);
      else art+=shape('M306 121L45 79V182L306 134Z','url(#daTail)')+rect(289,108,66,33,gold)+rect(318,107,5,36,deep);
      art+=rect(312,221,15,28,gold)+star(322,51,.7);
    }else if(kind==='ship'){
      art+=shape('M0 178L285 155V166Z',cyan)+wire('M0 190L304 168',snow,2)+
        shape('M256 122L324 144L361 125L467 152L403 176H273L301 157Z',deep)+
        shape('M349 145L364 130L426 146Z',cyan)+wire('M289 165H393L445 156',gold,4)+star(464,153,.7,snow);
    }else if(kind==='roof'){
      art+=rect(137,160,343,125,deep)+rect(125,155,370,7,snow)+wire('M147 155V91Q286 201 467 101V155',ink,4);
      for(let i=0;i<7;i++)art+=rect(158+i*45,184,29,69,i%3?gold:ink)+rect(171+i*45,184,3,69,deep);
      art+=wire('M134 219H482M134 243H482',deep,5)+star(307,139,1.35);
    }else if(kind==='bridge'){
      art+=wire('M0 220Q104 182 158 104Q342 312 476 104Q578 215 640 220M158 282V91M476 282V91',deep,9);
      art+=rect(0,229,640,18,deep)+rect(0,229,640,4,gold);
      for(const x of [158,476])art+=circle(x,93,29,'url(#daGlow)')+circle(x,93,5,gold);
    }else if(kind==='cafe'){
      art+=rect(149,148,340,136,deep)+rect(172,174,294,66,gold)+rect(317,174,8,66,ink);
      for(let i=0;i<15;i++)art+=rect(132+i*25,131,25,i%2?38:42,i%2?'#da584e':snow);
      art+=shape('M257 211H298Q278 259 257 211',deep)+wire('M269 202Q257 197 273 182M283 202Q268 195 286 180',snow,4);
      art+=circle(320,125,27,deep)+star(320,125,1.35);
    }else if(kind==='wheel'){
      art+=wire('M253 281L327 162L397 281',deep,11)+'<circle cx="327" cy="162" r="100" stroke="#031428" stroke-width="6" fill="none"/>';
      for(let i=0;i<12;i++){
        const x=Math.round(327+100*Math.sin(i*Math.PI/6)),y=Math.round(162+100*Math.cos(i*Math.PI/6));
        art+=wire(`M327 162L${x} ${y}`,deep,3)+rect(x-10,y-2,20,19,deep)+rect(x-7,y+1,14,9,i%2?cyan:gold);
      }
      art+=circle(327,162,11,gold);
    }
    const safe=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="384" viewBox="0 0 640 384" aria-hidden="true">
      <defs>
      <linearGradient id="daSky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient>
      <linearGradient id="daTail"><stop stop-color="${cyan}" stop-opacity=".85"/><stop offset="1" stop-color="${gold}" stop-opacity=".05"/></linearGradient>
      <linearGradient id="daAurora" x2="0" y2="1"><stop stop-color="#57ffd0" stop-opacity="0"/><stop offset="1" stop-color="#75efbf"/></linearGradient>
      <radialGradient id="daGlow"><stop stop-color="${gold}" stop-opacity=".74"/><stop offset="1" stop-color="${gold}" stop-opacity="0"/></radialGradient>
      </defs>
      ${art}${star(590,333,1.3)}
      <g font-family="monospace" font-weight="bold"><text x="30" y="319" fill="${gold}" font-size="17" letter-spacing="2">${safe(stamp)}</text>
      <text x="28" y="355" fill="${snow}" font-size="29">${safe(name)}</text></g>
    </svg>`;
  }
// January–November displays the previous Christmas. A fresh season starts on December 1.
  function season(date = new Date()) {
    const archive = date.getMonth() !== 11;
    const year = date.getFullYear() - Number(archive);
    return { year, archive, unlocked: archive ? 24 : Math.min(date.getDate(), 24),
      today: !archive && date.getDate() <= 24 ? date.getDate() : 0 };
  }
  let calendar = season(), saved = true, boundaryTimer;
  const key = () => 'dk-advent-v1-' + calendar.year;
  const memories = new Map();
  function collection() {
    if (!memories.has(calendar.year)) memories.set(calendar.year, {days:new Set(), gifts:new Set()});
    const record = memories.get(calendar.year);
    try {
      const storage = JSON.parse(localStorage.getItem(key()));
      for (const [field,min,max] of [['days',1,24],['gifts',0,2]]) {
        if (Array.isArray(storage?.[field])) for (const value of storage[field])
          if (Number.isInteger(value) && value>=min && value<=max) record[field].add(value);
      }
    } catch { saved = false; }
    return record;
  }
  let book = collection();
  function notify() {
    document.dispatchEvent(new CustomEvent('dk-advent',{detail:{...calendar,
      days:[...book.days].filter(n=>n<=calendar.unlocked), gifts:[...book.gifts]}}));
  }
  function discover(field, value) {
    book=collection();
    if (book[field].has(value)) return;
    book[field].add(value);
    try {
      localStorage.setItem(key(), JSON.stringify({days:[...book.days],gifts:[...book.gifts]}));
      saved=true;
    } catch { saved=false; }
    notify();
    const gift=field==='gifts', id=gift?'gift-'+value:'day-'+two(value);
    const en=gift?'City gift '+(value+1):value===24?'Christmas Eve transmission':'December '+value;
    const polish=gift?'Prezent w mieście '+(value+1):value===24?'Wigilijna transmisja':value+' grudnia';
    window.DKGhost?.record?.('advent-'+calendar.year+'-'+id,en,polish);
  }
  const dialog=document.createElement('dialog');
  dialog.id='dkAdvent';
  dialog.setAttribute('aria-labelledby','dkAdventTitle');
  dialog.innerHTML=`<div class="da-wrap">
    <header class="da-head"><div><div class="da-kicker" id="daSeason"></div>
      <h2 id="dkAdventTitle">${t('Midnight Line','Nocna linia')}</h2></div>
      <button type="button" class="da-close" autofocus aria-label="${t('Close calendar','Zamknij kalendarz')}">×</button></header>
    <div class="da-layout">
      <div class="da-month">
        <div class="da-row"><strong id="daCount"></strong><span id="daDate"></span></div>
        <div class="da-grid" role="group" aria-label="${t('Advent calendar','Kalendarz adwentowy')}"></div>
        <div class="da-row"><strong id="daGiftCount"></strong><span>${t('City gifts','Prezenty w mieście')}</span></div>
        <div class="da-gifts"></div>
        <p class="da-hint">${t('Look for three little parcels in the city above the portfolio.','Wypatruj trzech paczek w mieście nad portfolio.')}</p>
      </div>
      <div class="da-card">
        <button type="button" class="da-back" data-back>← ${t('Calendar','Kalendarz')}</button>
        <div class="da-image"></div>
        <div class="da-info" aria-live="polite"></div>
        <div class="da-actions"></div>
      </div>
    </div>
    <div class="da-unsaved" role="status" hidden>${t('Storage unavailable. Discoveries stay in this tab only.','Zapis niedostępny. Odkrycia pozostaną tylko w tej karcie.')}</div>
  </div>`;
  document.body.appendChild(dialog);
  const el=sel=>dialog.querySelector(sel);
  const symbols={
    lock:'<path d="M5 8V5a3 3 0 0 1 6 0v3M3 8h10v6H3z"/>',
    found:'<path d="M2 8l4 4 8-9"/>',
    star:'<path d="M8 0L10 6L16 8L10 10L8 16L6 10L0 8L6 6Z" fill="currentColor" stroke="none"/>',
    gift:'<path d="M2 8h12v6H2zM1 5h14v3H1zM8 5v9M8 5C4-5 0 5 8 5C12-5 16 5 8 5Z"/>'
  };
  const icon=id=>`<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">${symbols[id]}</svg>`;
  let page='intro', selected=0;
  let audio=null, audioFrame=0;
  function silence() {
    cancelAnimationFrame(audioFrame);
    const previous=audio;audio=null;
    if(previous)previous.close().catch(()=>{});
    dialog.classList.remove('da-playing');
    el('[data-play]')?.setAttribute('aria-pressed','false');
    if(el('[data-play]'))el('[data-play]').textContent=t('▷ Play with sound','▷ Odtwórz z dźwiękiem');
    el('.da-verse')?.removeAttribute('data-line');
  }
  // An original four-phrase bell motif. No context or oscillator exists before Play.
  async function listen() {
    const button=el('[data-play]');
    if(!button || !dialog.open || page!=='day' || selected!==24 || calendar.unlocked<24)return;
    if(audio){silence();return;}
    let ctx;
    try {
      const Audio=window.AudioContext||window.webkitAudioContext;
      ctx=audio=new Audio();
      button.textContent=t('■ Stop','■ Zatrzymaj');button.setAttribute('aria-pressed','true');
      await ctx.resume();
      if(audio!==ctx)return;
      const start=ctx.currentTime+.08, beat=.62;
      const phrases=[[62,69,71,74,null,69,66,null],[67,71,74,78,null,76,74,null],
        [59,66,69,71,null,74,76,null],[62,69,74,81,null,78,74,null]];
      function tone(n,at,level,duration) {
        const osc=ctx.createOscillator(), envelope=ctx.createGain();
        osc.frequency.value=440*2**((n-69)/12);
        envelope.gain.setValueAtTime(0,at);
        envelope.gain.linearRampToValueAtTime(level,at+.025);
        envelope.gain.exponentialRampToValueAtTime(.0001,at+duration);
        osc.connect(envelope);envelope.connect(ctx.destination);
        osc.start(at);osc.stop(at+duration+.01);
      }
      phrases.forEach((notes,i)=>{
        const at=start+i*8*beat;
        tone(notes[0]-12,at,.072,4.7);tone(notes[0]-5,at+.07,.041,4.5);
        notes.forEach((n,j)=>{
          if(n===null)return;
          const time=at+j*beat;
          tone(n,time,.075,2.4);tone(n+12,time+.012,.018,.95);
          tone(n,time+.29,.016,1.3);
        });
      });
      if(!window.DK?.RM)dialog.classList.add('da-playing');
      function tick(){
        if(audio!==ctx)return;
        const seconds=ctx.currentTime-start;
        if(seconds>21.3){silence();return;}
        const verse=el('.da-verse');
        if(verse)verse.dataset.line=String(Math.max(0,Math.min(3,Math.floor(seconds/(8*beat)))));
        audioFrame=requestAnimationFrame(tick);
      }
      tick();
    } catch {
      if(ctx && audio!==ctx)return;
      silence();button.textContent=t('Audio unavailable','Dźwięk niedostępny');button.disabled=true;
    }
  }
function renderMonth() {
    const {today,archive,unlocked,year}=calendar;
    const opened=[...book.days].filter(day=>day<=unlocked).length;
    el('#daSeason').textContent=t('ADVENT CALENDAR','KALENDARZ ADWENTOWY')+' / '+year;
    el('#daCount').textContent=t('Signals','Sygnały')+' · '+opened+'/24';
    el('#daDate').textContent=archive?t('Archive','Archiwum'):today?label(today):t('All available','Dostępne wszystkie');
    el('.da-grid').innerHTML=days.map(([,title],index)=>{
      const day=index+1, locked=day>unlocked, found=!locked && book.days.has(day);
      const hint=locked?t('Locked until ','Blokada do ')+label(day):label(day)+(found?' · '+title:t(' · Open',' · Otwórz'));
      return `<button type="button" class="da-door${found?' da-found':''}" data-day="${day}"
        aria-label="${hint}" title="${hint}" aria-pressed="${page==='day' && selected===day}"
        ${today===day?'aria-current="date"':''} ${locked?'disabled':''}>
        ${two(day)}${icon(locked?'lock':found?'found':'star')}</button>`;
    }).join('');
    el('#daGiftCount').textContent=t('Found','Odkryte')+' · '+book.gifts.size+'/3';
    el('.da-gifts').innerHTML=gifts.map(([,title],index)=>{
      const found=book.gifts.has(index);
      return `<button type="button" data-gift="${index}" aria-pressed="${page==='gift' && selected===index}"
       aria-label="${found?title:t('Hidden gift ','Ukryty prezent ')+(index+1)}" ${found?'':'disabled'}>
       ${icon(found?'found':'gift')} ${two(index+1)}</button>`;
    }).join('');
    el('.da-unsaved').hidden=saved;
  }
  function render(focus=false){
    silence();
    renderMonth();
    const {archive,year,today,unlocked}=calendar;
    const detail=page==='day'||page==='gift', eve=page==='day' && selected===24;
    dialog.dataset.view=page;
    const token=t('MIDNIGHT LINE','NOCNA LINIA');
    const intro=page==='locked'
      ? ['mast',t('Christmas Eve','Wigilia'),t('The antenna goes live on December 24, at midnight local time. Listen to an earlier signal while you wait.',
        'Antena ruszy 24 grudnia o północy czasu lokalnego. Do tego czasu możesz odczytać wcześniejsze sygnały.')]
      : ['info',t('Platform four','Peron czwarty'),archive?
        t('The full season is here. Open any date to read a story and keep its illustrated postcard.',
          'Cały sezon jest dostępny. Wybierz dowolny dzień, przeczytaj opowieść i zachowaj ilustrowaną pocztówkę.'):
        t('A winter story in 24 postcards. One signal opens each midnight, local time. The last carries a song.',
          'Zimowa historia w 24 pocztówkach. Kolejny sygnał pojawia się o północy czasu lokalnego. Ostatni niesie melodię.')];
    const [motif,title,text]=page==='day'?days[selected-1]:page==='gift'?gifts[selected]:intro;
    const serial=page==='day'?two(selected)+'.12.'+year:page==='gift'?t('GIFT ','PREZENT ')+two(selected+1):String(year);
    const art=postcard(motif, page==='day'?selected:page==='gift'?25+selected:0, title,token+' / '+serial);
    el('.da-image').innerHTML=art;
    el('.da-info').innerHTML=`<h3 tabindex="-1">${title}</h3>`+
      (eve?`<div class="da-verse">${transmission.map(line=>'<p>'+line+'</p>').join('')}</div>`:'<p>'+text+'</p>');
    let actions='';
    if(!detail){
      const first=days.findIndex((_,i)=>i<unlocked && !book.days.has(i+1))+1;
      const next=today && !book.days.has(today)?today:first||today||24;
      actions=`<button type="button" class="da-primary" data-open="${next}">${t('Open ','Otwórz ')+label(next)} →</button>`;
    }else{
      if(eve)actions=`<button type="button" class="da-primary" data-play aria-pressed="false">${t('▷ Play with sound','▷ Odtwórz z dźwiękiem')}</button>`;
      actions+=`<button type="button" data-download>↓ ${t('Postcard','Pocztówka')} SVG</button>`;
      if(page==='day' && selected<unlocked)
        actions+=`<button type="button" class="da-primary" data-open="${selected+1}">${t('Next','Dalej')} →</button>`;
    }
    el('.da-actions').innerHTML=actions;
    if(detail)el('[data-download]').onclick=()=>{
      const url=URL.createObjectURL(new Blob([art],{type:'image/svg+xml;charset=utf-8'}));
      const link=document.createElement('a');
      link.download='midnight-line-'+year+'-'+page+'-'+two(page==='day'?selected:selected+1)+'.svg';
      link.href=url;document.body.appendChild(link);link.click();link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),2000);
    };
    if(focus && dialog.open) {
      const current=page==='intro'?el('.da-close'):el('.da-info h3');
      current.focus({preventScroll:true});dialog.scrollTop=0;
    }
  }
  function sync() {
    const now=season();
    const changed=now.year!==calendar.year || now.today!==calendar.today || now.archive!==calendar.archive;
    if(changed){
      const newYear=now.year!==calendar.year;
      calendar=now;book=collection();
      if(newYear || (page==='day' && selected>calendar.unlocked) || (page==='locked' && calendar.unlocked===24)){
        page='intro';selected=0;
      }
      notify();
    }
    return changed;
  }
  function refresh(){
    if(sync() && dialog.open)render(true);
    clearTimeout(boundaryTimer);
    const now=new Date(), next=new Date(now);
    next.setHours(24,0,0,100);
    boundaryTimer=window.setTimeout(refresh,Math.max(500,next-now));
  }
  function show(view,index=0) {
    sync();book=collection();
    if(view==='day'){
      if(!Number.isInteger(index)||index<1||index>24)return false;
      if(index>calendar.unlocked){view='locked';index=0;}
      else discover('days',index);
    }
    if(view==='gift'){
      if(!Number.isInteger(index)||index<0||index>=gifts.length)return false;
      discover('gifts',index);
    }
    page=view;selected=index;
    if(!dialog.open)dialog.showModal();
    render(true);
    return view!=='locked';
  }
  el('.da-close').onclick=()=>dialog.close();
  // Keep the browser's native Escape dismissal local to this top-layer dialog.
  dialog.addEventListener('keydown',event=>{
    if(event.key==='Escape')event.stopPropagation();
  });
  dialog.addEventListener('close',silence);
  dialog.addEventListener('click',event=>{
    if(event.target===dialog){dialog.close();return;}
    const button=event.target.closest('button');
    if(!button || button.disabled)return;
    const data=button.dataset;
    if('day' in data || 'open' in data)show('day',Number(data.day ?? data.open));
    if('gift' in data && book.gifts.has(Number(data.gift)))show('gift',Number(data.gift));
    if('back' in data){
      const last=page==='day'?el('.da-grid [aria-pressed="true"]'):el('.da-gifts [aria-pressed="true"]');
      const selector=last?.dataset.day?'[data-day="'+last.dataset.day+'"]':last?'[data-gift="'+last.dataset.gift+'"]':null;
      show('intro');
      if(selector)el(selector)?.focus({preventScroll:true});
    }
    if('play' in data)listen();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)silence();else refresh();
  });
  window.addEventListener('pagehide',silence);
  window.addEventListener('pageshow',refresh);
  window.addEventListener('storage',event=>{
    if(event.key!==key())return;
    if(event.newValue===null)memories.delete(calendar.year);
    book=collection();
    if(dialog.open)renderMonth();
    notify();
  });
  window.DKAdvent=Object.freeze({
    open:()=>show('intro'),
    gift:index=>show('gift',index),
    hasGift:index=>{sync();return book.gifts.has(index);},
    eve:()=>show('day',24)
  });
  refresh();
})();
