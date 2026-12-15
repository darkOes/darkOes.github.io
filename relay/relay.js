(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const ownLang=new URLSearchParams(location.search).get('lang');
  const embedded=window.self!==window.top && new URLSearchParams(location.search).get('embed')==='os';
  const storage='dk-relay-v1';
  const get=key=>{try{return localStorage.getItem(key);}catch{return null;}};
  let pl=(['pl','en'].includes(ownLang)?ownLang:get('dk-lang'))==='pl';
  const t=(en,polish)=>pl?polish:en;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const reduced=()=>motion.matches||document.documentElement.classList.contains('lite');
  document.documentElement.classList.toggle('lite',get('dk-lite')==='1');
  const translations=Array.from(document.querySelectorAll('[data-pl]'),node=>[node,node.textContent]);
  const utcDay=()=>new Date().toISOString().slice(0,10);
  const story=[
    [
      ['The silent pier','Ciche molo'],
      ['Five seconds vanished from the city recording at midnight. The harbour lamp still remembers the first one.',
       'O północy z nagrania miasta zniknęło pięć sekund. Portowa latarnia wciąż pamięta pierwszą.'],
      ['One second back. A bell, then footsteps on wet boards. Someone was running for a train.',
       'Mamy pierwszą sekundę. Dzwonek, potem kroki na mokrych deskach. Ktoś biegł na pociąg.']
    ],[
      ['Last platform','Ostatni peron'],
      ['The station clock stopped at 00:00. The platform lights kept time. Follow both in order.',
       'Zegar na dworcu stanął o 00:00. Lampy na peronie dalej odmierzały czas. Zapal obie po kolei.'],
      ['A door slides shut. A voice says “wait”. I know that voice. Follow the tracks over the canal.',
       'Zasuwają się drzwi. Ktoś woła „czekaj”. Znam ten głos. Leć wzdłuż torów nad kanałem.']
    ],[
      ['Canal bridge','Most nad kanałem'],
      ['Three lights in the water. Not every mirror belongs to the route.',
       'Trzy światła w wodzie. Część luster nie leży na naszej trasie.'],
      ['That was me on the platform. But I’ve never left this tower. Who was on the other end?',
       'To mój głos na peronie. A przecież od zawsze siedzę w tej wieży. Kto był po drugiej stronie?']
    ],[
      ['Crossing lines','Skrzyżowanie'],
      ['The next echo is under the interchange. Light can cross its own path on an empty street.',
       'Kolejne echo dobiega spod wiaduktu. Na pustej ulicy światło może przeciąć własny tor.'],
      ['Someone answered in five short pulses. It was your signal, just before it reached me.',
       'Ktoś odpowiedział pięcioma krótkimi impulsami. To twój sygnał, chwilę zanim do mnie dotarł.']
    ],[
      ['Window 05','Okno 05'],
      ['Your signal is coming back from the rooftop. One last second. Let’s find out what we said.',
       'Twój sygnał wraca z dachu. Została sekunda. Posłuchajmy, co sobie powiedzieliśmy.'],
      ['“Wait for me.” “Always.” Five seconds restored. The train rolls on. Our window stays lit.',
       '„Zaczekaj na mnie”. „Zawsze”. Mamy całe pięć sekund. Pociąg rusza. W naszym oknie pali się światło.']
    ]
  ];
  const clamp=(n,max,fallback=0)=>Number.isInteger(n)&&n>=0&&n<=max?n:fallback;
  function load() {
    try{return JSON.parse(get(storage))||{};}catch{return {};}
  }
  const raw=load(), progress={story:[],chapter:0,daily:null};
  for(let i=0;i<Relay.count;i++){
    const r=raw.story?.[i];
    progress.story.push(r&&typeof r==='object'?{...r}:{});
  }
  const complete=i=>Number.isInteger(progress.story[i]?.best)&&progress.story[i].best>=0;
  const unlocked=i=>i===0||complete(i-1);
  progress.chapter=clamp(raw.chapter,Relay.count-1);
  if(!unlocked(progress.chapter))progress.chapter=0;
  if(raw.daily?.key===utcDay())progress.daily={...raw.daily};
  let saved=true,board,record,last,view=null,frame=0,timer=null,stopAt=-1,highlight=null;
  let buttons=[];
  const isDaily=()=>typeof board.key==='string';
  const mask=()=>view?view.mask:record.mask;
  function save() {
    try{
      localStorage.setItem(storage,JSON.stringify(progress));
      if(complete(0))localStorage.setItem('dk-found-relay','1');
      saved=true;
    }catch{saved=false;}
  }
  function open(key) {
    stop();
    board=Relay.board(key);
    if(isDaily()) {
      if(progress.daily?.key!==key)progress.daily={key};
      record=progress.daily;
    }else{
      progress.chapter=key;
      record=progress.story[key];
    }
    const max=(1<<board.mirrors.length)-1;
    record.mask=clamp(record.mask,max,board.initial);
    record.turns=clamp(record.turns,1e6);
    record.tries=clamp(record.tries,1e6);
    record.best=clamp(record.best,1e6,null);
    const previous=clamp(record.last,max,null);
    last=previous===null?null:Relay.run(board,previous);
    view=last?.success&&record.mask===last.mask?last:null;
    frame=view?view.frames.length-1:0;
    highlight=null;
    save();build();localize();
  }
  function label(node,text){node.title=text;node.setAttribute('aria-label',text);}
  function localize() {
    const lang=pl?'pl':'en';
    document.documentElement.lang=lang;
    document.title=t('Signal Relay','Przekaźnik')+' · darkOes OS';
    for(const [node,en] of translations)node.textContent=t(en,node.dataset.pl);
    $('home').href='../?boot=city&dk-lang='+lang;
    $('lang').textContent=pl?'EN':'PL';
    label($('lang'),t('Zmień język na polski','Switch to English'));
    for(const [key,en,polish] of [
      ['help','How to play','Jak grać'],['close','Close','Zamknij'],
      ['board','Relay map','Mapa przekaźników'],['reset','Reset mirrors','Ustaw lustra od początku'],
      ['back','Previous frame','Poprzednia klatka'],['next','Next frame','Następna klatka'],
      ['frame','Replay position','Pozycja powtórki']
    ])label($(key),t(en,polish));
    $('story').setAttribute('aria-pressed',String(!isDaily()));
    $('daily').setAttribute('aria-pressed',String(isDaily()));
    $('routeInfo').textContent=board.size+' × '+board.size+'. '+
      t('Light enters from the left on row ','Sygnał wchodzi z lewej w wierszu ')+(board.start+1)+
      t(' and must exit on the right on row ',' i ma wyjść z prawej w wierszu ')+(board.end+1)+'. '+
      t('Visit the beacons at ','Odwiedź kolejno latarnie na polach ')+board.lamps.map(([x,y])=>Relay.coordinate(x,y)).join(', ')+'. '+
      t('Avoid the rooftops at ','Omijaj dachy na polach ')+board.cells.filter(c=>c.wall).map(c=>Relay.coordinate(c.x,c.y)).join(', ')+'.';
    $('episodes').replaceChildren();
    if(!isDaily())story.forEach(([title],i)=>{
      const button=document.createElement('button');
      button.type='button';
      button.textContent=(complete(i)?'✓ ':'')+'0'+(i+1);
      button.disabled=!unlocked(i);
      button.setAttribute('aria-pressed',String(board.key===i));
      label(button,(i+1)+' · '+t(...title)+(button.disabled?t(' · locked',' · zablokowane'):''));
      button.onclick=()=>open(i);
      $('episodes').append(button);
    });
    render();
  }

  // Cell coordinates are independent of CSS size, also used to align the
  // native mirror buttons with the map at any viewport width.
  const X=x=>65+60*x,Y=y=>52+60*y;
  function point({x,y}) {
    const n=board.size;
    return [x<0?14:x>=n?X(n-1)+51:X(x),y<0?10:y>=n?Y(n-1)+35:Y(y)];
  }
  function build() {
    const n=board.size,w=60*n+70,h=60*n+34;
    $('map').setAttribute('viewBox','0 0 '+w+' '+h);
    $('board').style.aspectRatio=w+' / '+h;
    let art=`<defs>
      <linearGradient id="stone" x2="0" y2="1"><stop stop-color="#203447"/><stop offset="1" stop-color="#101c29"/></linearGradient>
      <linearGradient id="glass" x2="1" y2="1"><stop stop-color="#283d62"/><stop offset="1" stop-color="#101c33"/></linearGradient>
      <pattern id="dash" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M1 1h2" stroke="#264352"/></pattern>
      <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>`;
    for(let i=0;i<n;i++){
      art+=`<text class="axis" x="${X(i)}" y="13">${String.fromCharCode(65+i)}</text>
        <text class="axis" x="14" y="${Y(i)+(i===board.start?-15:4)}">${i+1}</text>`;
    }
    for(const c of board.cells) {
      const {x,y}=c;
      art+=`<g transform="translate(${X(x)} ${Y(y)})">
        <rect x="-28" y="-28" width="56" height="56" rx="5" fill="#101d2d" stroke="#1b3042"/>`;
      if(c.wall) {
        art+=`<rect x="-23" y="-23" width="46" height="46" rx="3" fill="url(#stone)" stroke="#425166"/>
          <path d="M-19-12v-7h27M19 11v8h-27" stroke="#657789" fill="none"/>
          <path d="M-6-6l12 12M-6 6 6-6" fill="none" stroke="#91a2bc" stroke-width="2.8"/>`;
      } else if(c.mirror!==undefined) {
        art+='<rect x="-26" y="-26" width="52" height="52" rx="6" fill="url(#glass)" stroke="#5983b1"/>';
      } else {
        art+='<path d="M-26 0H26M0-26V26" stroke="#243950" stroke-dasharray="2 5"/>';
        for(let i=0;i<4;i++){
          const side=(x*13+y*7+i*19)%8;
          const tone=(x*7+y*13+i)%5===0?'#334566':'#1c3046';
          art+=`<g transform="rotate(${i*90})"><rect x="-22" y="-22" width="${9+side}" height="12" rx="1" fill="${tone}"/>
            <path d="M-19-19h2m2 0h1m-5 3h2" stroke="${side===3?'#ac8662':'#416284'}"/></g>`;
        }
      }
      art+='</g>';
    }
    art+=`<g transform="translate(14 ${Y(board.start)})">
      <path d="M-8-10 3 0-8 10M1-10 12 0 1 10" fill="none" stroke="#71ffdf" stroke-width="3"/></g>
      <g transform="translate(${X(n-1)+51} ${Y(board.end)})">
      <circle r="10" fill="#112334" stroke="#ffdb85" stroke-width="2.8"/><circle id="port" r="4" fill="#ffc76d"/></g>
      <g id="trail"></g>`;
    board.lamps.forEach(([x,y],i)=>{
      art+=`<g transform="translate(${X(x)} ${Y(y)})" class="lamp" id="lamp${i}">
        <circle r="19" fill="#151c27" stroke-width="1" stroke-dasharray="2 5"/>
        <circle r="14" fill="#151c27" stroke-width="1.8"/><text y="5.6">${i+1}</text></g>`;
    });
    art+='<g id="pulse"></g>';
    $('map').innerHTML=art;
    buttons=board.mirrors.map(({x,y},i)=>{
      const b=document.createElement('button');b.type='button';b.className='mirror';
      Object.assign(b.style,{left:100*(X(x)-28)/w+'%',top:100*(Y(y)-28)/h+'%',width:5600/w+'%',height:5600/h+'%'});
      b.innerHTML=`<svg viewBox="0 0 56 56" aria-hidden="true">
        <path d="M8 16V8h8m24 40h8v-8" fill="none" stroke="#7ea3c7" stroke-width="1.6"/>
        <g class="blade">
          <path d="M11 45 45 11" stroke="#061328" stroke-width="11" stroke-linecap="round"/>
          <path d="M11 45 45 11" stroke="#82baff" stroke-width="7" stroke-linecap="round"/>
          <path d="M11 44 44 11" stroke="#f8ffff" stroke-width="2.8"/>
          <circle cx="11" cy="45" r="2" fill="#263d66"/><circle cx="45" cy="11" r="2" fill="#263d66"/>
        </g></svg>`;
      b.onclick=()=>rotate(i);
      b.onkeydown=e=>{
        const dir={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
        if(!dir)return;
        e.preventDefault();
        const targets=board.mirrors.map((c,id)=>{
          const dx=c.x-x,dy=c.y-y;
          const f=dx*dir[0]+dy*dir[1],s=Math.abs(dx*dir[1]-dy*dir[0]);
          return {id,d:f>0?f+s*2:Infinity};
        }).sort((a,b)=>a.d-b.d);
        const j=Number.isFinite(targets[0].d)?targets[0].id:(i+dir[0]+dir[1]+buttons.length)%buttons.length;
        buttons[j].focus({preventScroll:true});
      };
      return b;
    });
    $('mirrors').replaceChildren(...buttons);
  }

  function draw() {
    const f=view?.frames[frame],lit=f?.lit||0;
    const fault=view&&frame===view.at;
    const finished=view&&frame===view.frames.length-1;
    const hit=finished&&!view.success;
    const current=mask();
    $('board').dataset.state=hit?'miss':finished?'win':view?'moving':'ready';
    $('port').classList.toggle('on',!!finished&&!hit);
    buttons.forEach((b,i)=>{
      const bit=(current>>i)&1,{x,y}=board.mirrors[i];
      b.classList.toggle('flip',!!bit);
      b.classList.toggle('hint',highlight===i);
      b.classList.toggle('fault',!!fault&&f.mirror===i);
      b.classList.toggle('lit',!!view&&view.frames.some((step,j)=>j<=frame&&step.mirror===i));
      label(b,t('Mirror ','Lustro ')+Relay.coordinate(x,y)+' · '+(bit?'\\':'/')+' · '+t('Rotate','Obróć'));
      b.disabled=!!timer || !!view&&view.mask!==record.mask;
    });
    board.lamps.forEach((_,i)=>$('lamp'+i).classList.toggle('on',i<lit));
    $('lamps').textContent=t('Lit ','Światła ')+lit+' / '+board.lamps.length;
    const path=view?view.frames.slice(0,frame+1):[{x:-1,y:board.start}];
    const points=path.map(p=>point(p).join(',')).join(' ');
    const [x,y]=point(path.at(-1));
    const color=hit||fault?'#ff8b9b':'#6fffe0';
    $('trail').innerHTML=view?
      `<polyline points="${points}" stroke="#0bdad2" stroke-width="8" opacity=".58" filter="url(#glow)"/>
       <polyline points="${points}" stroke="#7fffea" stroke-width="3.5"/>
       <polyline points="${points}" stroke="#efffff" stroke-width="1" stroke-dasharray="3 9"/>`:
      `<path d="M22 ${Y(board.start)}H${X(board.cells.find(c=>c.y===board.start&&(c.wall||c.mirror!==undefined))?.x??0)-18}" stroke="#6fffe0" stroke-dasharray="4 5" opacity=".6"/>`;
    $('pulse').innerHTML=view?
      `<circle cx="${x}" cy="${y}" r="8" opacity=".4" fill="${color}" filter="url(#glow)"/>
       <circle cx="${x}" cy="${y}" r="${f.kind==='lamp'?21:8}" fill="none" stroke="${color}" stroke-width="2.5"/>`
      +(hit?`<path transform="translate(${x} ${y})" d="M-5-5 5 5M-5 5 5-5" stroke="${color}" stroke-width="3"/>`:''):'';
  }
  function verdict() {
    const final=view.frames.at(-1);
    const reason={
      edge:t('The beam left the grid.','Promień opuścił planszę.'),
      wall:t('A rooftop stopped the beam.','Dach zatrzymał promień.'),
      loop:t('The beam is looping.','Promień krąży w pętli.'),
      dark:t('The receiver needs every beacon.','Odbiornik czeka na wszystkie światła.'),
      order:t('The lights came on out of order.','Zła kolejność świateł.')
    };
    return reason[final.kind]+' '+t('Use “Show first error” to find the turn that sent it off course.',
      'Wybierz „Pokaż błąd”, by znaleźć pierwszy zły skręt.');
  }
  function describe() {
    const f=view?.frames[frame],done=view&&frame===view.frames.length-1;
    if(highlight!==null) {
      const c=board.mirrors[highlight];
      return [t('Hint','Podpowiedź'),
        t('Turn the highlighted mirror at ','Obróć zaznaczone lustro ')+Relay.coordinate(c.x,c.y)+t('. Then send the signal again.','. Potem wyślij sygnał ponownie.'),'^ ^'];
    }
    if(!view) {
      const ready=board.solutions.includes(record.mask);
      let text=t('Use the mirror tiles to steer the beam. Some tiles can be left alone.',
        'Płytki z lustrami kierują promieniem. Nie każde lustro trzeba obracać.');
      if(board.key===0)text=record.turns===0?
        t('See C4, the lower mirror? Tap it once. The slash should point up to the right. Then send.',
          'Widzisz dolne lustro C4? Kliknij je raz. Kreska ma iść w prawo do góry. Teraz wyślij sygnał.'):
        t('A slash / turns a rightward beam up. A backslash \\ sends it down.',
          'Gdy światło leci w prawo, lustro / kieruje je w górę, a \\ w dół.');
      if(last&&record.mask!==last.mask)text=t('Your edits are safe. Replay shows the previous attempt.',
        'Zmiany są zachowane. Powtórka pokaże poprzednią próbę.');
      if(ready&&highlight===null&&last?.success&&record.mask===last.mask)text=t('That route is clear. Try another path or send it again.',
        'Znam tę drogę. Spróbuj innej albo wyślij sygnał ponownie.');
      return [t('Listening','Nasłuch'),text,'o o'];
    }
    if(done&&view.success)return [t('Signal received','Sygnał odebrany'),
      isDaily()?t('Today’s route is lit. Another signal arrives at 00:00 UTC.','Dzisiejsza trasa świeci. Kolejny sygnał o 00:00 UTC.'):
      t(...story[board.key][2]),'^ ^'];
    if(frame===view.at){
      return [t('First error','Pierwszy błąd')+' · '+Relay.coordinate(f.x,f.y),
        t('This turn ruled out every route. Rotate this mirror or revisit an earlier turn.',
          'Ten skręt wykluczył wszystkie trasy. Obróć to lustro albo zmień wcześniejszy skręt.'),'o O'];
    }
    if(done)return [t('Signal lost','Sygnał utracony'),verdict(),'o O'];
    if(timer)return [t('Transmitting','Transmisja'),t('Following the light across the city…','Śledzę światło nad miastem…'),'• •'];
    const direction=[t('up','w górę'),t('right','w prawo'),t('down','w dół'),t('left','w lewo')][f.d];
    return [t('Paused','Pauza'),(frame?Relay.coordinate(f.x,f.y):t('Source','Źródło'))+' · '+
      t('Light travels ','Światło biegnie ')+direction+'.','- -'];
  }
  function render() {
    draw();
    const [status,message,eyes]=describe();
    $('ghost').textContent=' .---. \n/ '+eyes+' \\\n|  '+(eyes==='^ ^'?'u':'-')+'  |\n^v^v^v^';
    if($('status').textContent!==status)$('status').textContent=status;
    if($('message').textContent!==message)$('message').textContent=message;
    $('channel').textContent=isDaily()?t('Daily','Dzień')+' · '+board.key.slice(5):
      t('Grid ','Sieć ')+'0'+(board.key+1);
    $('moves').textContent=record.turns;
    $('tries').textContent=t('Attempts ','Próby ')+record.tries;
    $('chapter').textContent=isDaily()?board.key+' · UTC':
      t('Chapter ','Rozdział ')+'0'+(board.key+1)+' / 0'+Relay.count;
    $('district').textContent=isDaily()?t('Midnight shift','Nocna zmiana'):t(...story[board.key][0]);
    $('lore').textContent=isDaily()?t('Everyone gets the same route today. Try to light it in as few turns as possible.',
      'Dzisiaj każdy ma tę samą trasę. Zapal ją jak najmniejszą liczbą obrotów.'):t(...story[board.key][1]);
    $('saved').textContent=!saved?t('Storage unavailable · this session only','Brak pamięci · tylko ta sesja'):
      record.best!==null?t('Best · ','Rekord · ')+record.best+t(' turns',' obr.'):'';
    const end=view&&frame===view.frames.length-1;
    const success=end&&view.success;
    $('send').textContent=!view?t('Send signal →','Wyślij sygnał →'):
      !end?t('Show result →','Pokaż wynik →'):
      !success?t('Edit route','Popraw trasę'):
      isDaily()?t('Play again','Zagraj ponownie'):
      board.key===Relay.count-1?t('Daily puzzle →','Plansza dnia →'):t('Next chapter →','Kolejny rozdział →');
    $('hint').disabled=!!timer||!!success;
    $('review').hidden=!view;
    $('replay').disabled=!last||!!timer;
    $('reset').disabled=!!timer;
    $('error').hidden=!view||view.success;
    $('edit').hidden=!!end&&!success;
    $('episodes').hidden=isDaily();
    if(view) {
      $('frame').max=view.frames.length-1;
      $('frame').value=frame;
      $('time').textContent=frame+'/'+(view.frames.length-1);
      $('back').disabled=frame===0;
      $('next').disabled=end;
      $('play').textContent=timer?'Ⅱ':'▶';
      label($('play'),timer?t('Pause','Pauza'):t('Play','Odtwórz'));
    }
  }

  function edit() {
    stop();view=null;highlight=null;frame=0;
  }
  function rotate(index) {
    if(timer||view&&view.mask!==record.mask)return;
    edit();
    record.mask^=1<<index;record.turns++;
    save();render();
  }
  function reset(){
    edit();record.mask=board.initial;record.turns=0;
    save();render();
  }
  function stop(){
    clearInterval(timer);timer=null;
  }
  function seek(index) {
    if(!view)return;
    stop();frame=Math.max(0,Math.min(index,view.frames.length-1));render();
  }
  function play(until) {
    if(!view)return;
    stop();
    stopAt=until;
    if(reduced()){seek(until);return;}
    timer=setInterval(()=>{
      frame++;
      if(frame>=stopAt)stop();
      render();
    },210);
    render();
  }
  function replay() {
    if(!last||timer)return;
    highlight=null;view=last;frame=0;
    play(view.success?view.frames.length-1:view.at);
  }
  function send() {
    if(view) {
      if(frame!==view.frames.length-1)return seek(view.frames.length-1);
      if(!view.success){edit();render();return;}
      if(isDaily())return reset();
      return open(board.key===Relay.count-1?utcDay():board.key+1);
    }
    last=Relay.run(board,record.mask);
    record.last=record.mask;record.tries++;
    if(last.success) {
      record.best=Math.min(record.best??Infinity,record.turns);
      if(!isDaily())progress.chapter=Math.min(Relay.count-1,board.key+1);
    }
    save();
    view=last;frame=0;highlight=null;
    play(last.frames.length-1);
    localize();
  }
  $('story').onclick=()=>open(progress.chapter);
  $('daily').onclick=()=>open(utcDay());
  $('send').onclick=send;
  $('replay').onclick=replay;
  $('hint').onclick=()=>{
    edit();
    const attempt=Relay.run(board,record.mask);
    if(attempt.at>=0)highlight=attempt.frames[attempt.at].mirror;
    render();
    if(attempt.success)$('message').textContent=t('The route looks good. Send the signal!','Trasa wygląda dobrze. Wyślij sygnał!');
  };
  $('reset').onclick=reset;
  $('frame').oninput=e=>seek(Number(e.target.value));
  $('back').onclick=()=>seek(frame-1);
  $('next').onclick=()=>seek(frame+1);
  $('play').onclick=()=>{
    if(timer)return seek(frame);
    if(frame===view.frames.length-1)frame=0;
    play(view.at>frame?view.at:view.frames.length-1);
  };
  $('error').onclick=()=>seek(view.at);
  $('edit').onclick=()=>{edit();render();$('send').focus({preventScroll:true});};
  $('help').onclick=()=>{stop();render();$('manual').showModal();};
  $('close').onclick=()=>$('manual').close();
  $('home').onclick=e=>{
    if(embedded){e.preventDefault();window.parent.postMessage({type:'dk-home'},location.origin);}
  };
  $('lang').onclick=()=>{
    pl=!pl;
    try{
      const url=new URL(location.href);
      url.searchParams.set('lang',pl?'pl':'en');
      history.replaceState(null,'',url);
      if(!embedded)localStorage.setItem('dk-lang',pl?'pl':'en');
    }catch{}
    localize();
  };
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||$('manual').open)return;
    if(e.key==='Escape'&&view){e.preventDefault();edit();render();$('send').focus({preventScroll:true});}
    if(e.key.toLowerCase()==='s'&&!view){e.preventDefault();send();}
    if(e.key.toLowerCase()==='r'){e.preventDefault();replay();}
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&timer)seek(frame);
  });
  motion.addEventListener?.('change',()=>{if(reduced()&&timer)seek(stopAt);});
  open(new URLSearchParams(location.search).get('mode')==='daily'?utcDay():progress.chapter);
})();
