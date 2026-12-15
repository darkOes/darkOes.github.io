(() => {
  'use strict';
  const $=id=>document.getElementById(id),url=new URL(location.href),args=url.searchParams;
  const load=key=>{try{return localStorage.getItem(key)}catch{return null}};
  const save=(key,v)=>{try{localStorage.setItem(key,v)}catch{}};
  const pl=(args.get('lang')||args.get('dk-lang')||load('dk-lang')||navigator.language).startsWith('pl');
  const lang=pl?'pl':'en',t=(en,polish)=>pl?polish:en;
  const embed=args.get('embed')==='os'&&parent!==window;
  const modes=['signal','galaxy','blackhole'],names=[
    t('Signal','Sygnał'),t('Galaxy','Galaktyka'),t('Black hole','Czarna dziura')
  ];
  document.documentElement.lang=lang;
  $('home').href='../?boot=city&dk-lang='+lang;
  $('console').href='../terminal/?lang='+lang;
  $('lang').textContent=pl?'EN':'PL';
  $('lang').title=pl?'English':'Polski';
  if(embed){
    for(const [id,type] of [['home','dk-home'],['console','dk-resume']]){
      $(id).onclick=e=>{
        if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
        e.preventDefault();parent.postMessage({type},location.origin);
      };
    }
  }
  const title=t('The Lost Signal','Zaginiony sygnał');
  const pages=[
    t('Every night at 02:03, the last rooftop in the city sends a single note into space.',
      'Co noc o 02:03 z ostatniego dachu w mieście płynie w kosmos jedna nuta.'),
    t('Tonight, three silent planets answered. Each holds a fragment of a familiar voice.',
      'Tej nocy odpowiedziały trzy milczące planety. Każda przechowuje fragment znajomego głosu.'),
    t('Your ship, Kiri, can hear the echoes. Your little navigator GHOST thinks they are calling you home.',
      'Twój statek Kiri słyszy echa. Twój mały nawigator GHOST sądzi, że wzywają cię do domu.')
  ];
  const worlds=['Vela','Ochra','Mirai','Luna','Haven','Nox','0+2=1'];
  const messages=[
    t('I hear rain on a glass roof. The first note opens a route to Luna.','Słyszę deszcz na szklanym dachu. Pierwsza nuta otwiera drogę na Lunę.'),
    t('A midnight train, far below us. I found a station between its footsteps.','Daleko pod nami jedzie nocny pociąg. Między uderzeniami kół znalazłem stację.'),
    t('Someone humming into a radio. Their last note bends around a black hole.','Ktoś nuci do mikrofonu. Ostatnia nuta zakrzywia się wokół czarnej dziury.')
  ];
  const clues=[
    t('The blue ocean repeats a sound from the city.','Niebieski ocean powtarza dźwięk z miasta.'),
    t('A steady rhythm travels under the dunes.','Pod wydmami rozchodzi się jednostajny rytm.'),
    t('I hear a voice inside the rose-coloured clouds.','Słyszę głos w różowych chmurach.'),
    t('A lunar relay. Follow it into low orbit.','Księżycowy przekaźnik. Podążaj za nim na niską orbitę.'),
    t('The lights of a tiny outpost. We can dock here.','Światła niewielkiej placówki. Możemy tu zadokować.'),
    t('A dark star bends the light behind it.','Ciemna gwiazda zakrzywia światło, które dociera zza niej.'),
    t('I can hear all three echoes here. Let’s find out who is listening.','Słyszę tutaj wszystkie trzy echa. Sprawdźmy, kto nas słucha.')
  ];
  const tones=[22,81,35],dial=$('dial'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const render=window.OrbitalSky($('stars'));
  let mask=Number(load('dk-kiri-echoes'))&7;
  const heard=i=>!!(mask&(1<<i)),nextEcho=()=>[0,1,2].find(i=>!heard(i))??6;
  const locked=i=>i===6?mask!==7:i>=3&&!heard(i-3);
  const markers=worlds.map((name,i)=>{
    const b=document.createElement('button');b.append(document.createElement('span'));
    b.onclick=()=>choose(i);$('markers').append(b);return b;
  });
  const s={scene:'intro',t:0,progress:0,index:nextEcho(),from:nextEcho(),markers,dx:0,dy:0,tilt:70,mass:15,ascii:false};
  let mode,playing=!motion.matches,view=true,handle=0,last=0,page=0,age=0,dirty=true;
  const visible=()=>view&&!document.hidden;
  const label=(el,text)=>{el.title=text;el.setAttribute('aria-label',text)};
  const set=(id,text)=>{$(id).textContent=text};
  const show=(id,yes)=>{$(id).hidden=!yes};
  label($('prev'),t('Previous','Wstecz'));label($('next'),t('Next','Dalej'));
  label($('console'),t('Return to terminal','Wróć do terminala'));
  label($('ascii'),t('ASCII rendering','Obraz ASCII'));
  $('ascii').onclick=()=>{
    s.ascii=!s.ascii;$('ascii').setAttribute('aria-pressed',String(s.ascii));invalidate();
  };
  $('storyTitle').textContent=t('The lost\nsignal','Zaginiony\nsygnał');
  set('massLabel',t('Mass','Masa'));set('tiltLabel',t('Tilt','Kąt'));
  set('dialLabel',t('Receiver · MHz','Odbiornik · MHz'));

  // A quiet five-note motif. Nothing is created until the music button is used.
  let sound,bus,beat=0,loop=0,enabled=false;
  function note(hz,duration,volume,offset=0){
    if(!enabled||!visible())return;
    const osc=sound.createOscillator(),gain=sound.createGain(),now=sound.currentTime+offset;
    osc.frequency.value=hz;osc.type='sine';osc.connect(gain);gain.connect(bus);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(volume,now+.07);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    osc.start(now);osc.stop(now+duration+.01);
  }
  function phrase(){
    if(!enabled||!visible())return;
    const base=[110,82.407,98,73.416][Math.floor(beat/8)%4];
    if(beat%4===0){note(base,4,.065);note(base*1.5,3.8,.028,.16);}
    const multiple=[2,3,4,0,4.5,0,5,3,2,0,4.5,4,0,3,0,2][beat%16];
    if(multiple)note(base*multiple,2.4,.039);
    beat++;loop=setTimeout(phrase,630);
  }
  function audio(){
    clearTimeout(loop);
    if(!sound)return;
    if(enabled&&visible()){sound.resume().catch(()=>{});phrase();}
    else sound.suspend().catch(()=>{});
  }
  label($('music'),t('Music','Muzyka'));
  $('music').onclick=()=>{
    try{
      if(!sound){sound=new (window.AudioContext||window.webkitAudioContext)();bus=sound.createGain();bus.connect(sound.destination);}
      enabled=!enabled;audio();
      $('music').setAttribute('aria-pressed',String(enabled));set('music',enabled?'♫':'♪');
    }catch{set('music','×');label($('music'),t('Audio unavailable','Brak obsługi dźwięku'));}
  };
  function locationMode(key){
    mode=key;
    if(visible())save('dk-found-'+key,'1');
    for(const [i,name] of modes.entries()){
      const el=$(name);
      if(name===key)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
      set(name,names[i]);
    }
    document.title=(key==='signal'?title:names[modes.indexOf(key)])+' // darkOes.exe';
    args.set('mode',key);args.set('lang',lang);
    try{history.replaceState(null,'',url.href)}catch{}
    const alternate=new URL(url.href);alternate.searchParams.set('lang',pl?'en':'pl');$('lang').href=alternate.href;
  }
  function crawl(){
    const line=document.createElement('div');line.textContent=pages[page];
    $('crawl').replaceChildren(line);age=0;
    set('ribbon','0 + 2 = 1   /   0'+(page+1));
  }
  function say(name,words){set('place',name);set('talk',words)}
  let refine;
  function chart(){
    if(s.tilt!==+$('tilt').value){
      clearTimeout(refine);s.preview=true;
      refine=setTimeout(()=>{s.preview=false;if(s.scene==='hole')invalidate();},180);
    }
    s.mass=+$('mass').value;s.tilt=+$('tilt').value;
    set('massValue',s.mass+' M☉');set('tiltValue',s.tilt+'°');
    $('mass').setAttribute('aria-valuetext',s.mass+t(' solar masses',' mas Słońca'));
    $('tilt').setAttribute('aria-valuetext',s.tilt+'°');
    set('hint',t('Schwarzschild radius ≈ ','Promień Schwarzschilda ≈ ')+(2.953*s.mass).toFixed(1)+' km');
    invalidate();
  }
  function tune(){
    if(s.scene!=='orbit'||s.index>2||heard(s.index))return;
    const n=+dial.value,target=tones[s.index],diff=target-n;
    const close=Math.abs(diff)<=4;
    $('wave').querySelector('i').style.left=target+'%';
    $('wave').querySelector('b').style.left=n+'%';
    const text=(80+.2*n).toFixed(1)+' MHz   '+(close?t('● Tuned','● Zestrojono'):diff>0?t('Higher →','Wyżej →'):t('← Lower','← Niżej'));
    set('reading',text);dial.setAttribute('aria-valuetext',text);
    $('action').disabled=!close;
    if(close)note(220+s.index*55,.35,.04);
    invalidate();
  }
  function choose(i){
    s.index=(i+7)%7;const k=s.index;
    markers.forEach((b,j)=>{
      b.setAttribute('aria-pressed',String(j===k));
      b.firstChild.textContent=locked(j)?(j===6?'0+2=1':'? 0'+(j+1)):(j<3&&heard(j)?'✓ ':'')+worlds[j];
    });
    const sealed=locked(k);
    const words=k===6?t('Collect three echoes to unlock the central signal.','Zbierz trzy echa, aby odblokować sygnał w centrum.'):
      t('Secret route. First recover the echo on ','Sekretna trasa. Najpierw odbierz echo na planecie ')+worlds[k-3]+'.';
    say(sealed?t('Unknown signal','Nieznany sygnał'):worlds[k],sealed?words:clues[k]);
    const target=sealed?(k===6?nextEcho():k-3):k;
    set('action',t('Jump to ','Skok do ')+worlds[target]+' →');
    invalidate();
  }
  function stage(scene){
    s.scene=scene;s.dx=s.dy=0;
    const k=s.index,map=scene==='map',intro=scene==='intro',hole=scene==='hole',orbit=scene==='orbit';
    const tuning=orbit&&k<3&&!heard(k),portal=orbit&&[3,4,6].includes(k);
    const active=document.activeElement;
    show('markers',map);show('story',intro);show('charts',hole);
    show('receiver',tuning);show('tuner',tuning);show('hint',!tuning);
    show('prev',intro||map);show('next',intro||map);show('link',portal);show('action',!portal);
    $('action').disabled=scene==='jump';
    set('tally',t('ECHOES ','ECHA ')+[0,1,2].filter(heard).length+' / 3');
    set('caller','GHOST   /   '+t('NAVIGATOR','NAWIGATOR'));
    set('hint','');
    if(intro){
      page=0;crawl();set('sector','KIRI   /   02:03');
      say(t('Incoming transmission','Nadchodzi transmisja'),t('Pilot, help me find three echoes. Tap ♪ to hear the ship’s music.','Pomóż mi znaleźć trzy echa. Włącz ♪, by usłyszeć muzykę na pokładzie.'));
      set('action',t('Launch →','Start →'));
    }else if(map){
      set('sector',t('Star atlas','Atlas gwiazd')+' / 07');
      set('hint',t('Select a star or use ← →  ·  Enter to jump','Wybierz gwiazdę lub użyj ← →  ·  Enter uruchamia skok'));
      choose(k);
    }else if(hole){
      set('sector',t('Nox / Shadow','Nox / Cień'));chart();
      say(t('Beyond the light','Gdzie znika światło'),t('Tilt the glowing disk and change the mass. The radius is calculated for a non-rotating black hole. The image is an illustration.','Zmień nachylenie dysku i masę. Promień obliczam dla nierotującej czarnej dziury. Obraz jest ilustracją.'));
      set('action',t('Galaxy map →','Mapa galaktyki →'));
    }else if(orbit){
      set('sector','KIRI  /  '+worlds[k]);
      if(tuning){
        say(worlds[k],t('Move the cyan line into the gold band, then record the echo. Use the slider or ← →.','Przesuń błękitną kreskę na złote pasmo i zapisz echo. Użyj suwaka lub ← →.'));
        set('action',t('Record echo','Zapisz echo'));dial.value=50;tune();
      }else if(k<3){
        say(worlds[k]+'  ✓',messages[k]+(mask===7?t(' The centre is open.',' Centrum jest otwarte.'):''));
        set('action',t('Galaxy map →','Mapa galaktyki →'));
      }else if(portal){
        if(k===6){
          say(t('A message from home','Wiadomość z domu'),t('Rain. A train. Your voice. The city recorded our last night together. Now every rooftop can hear it.','Deszcz. Pociąg. Twój głos. Miasto zapisało naszą ostatnią wspólną noc. Teraz słychać ją na każdym dachu.'));
          $('link').href=$('home').href;$('link').onclick=$('home').onclick;
          set('link',t('Return to the city →','Wróć do miasta →'));
          for(let i=0;i<5;i++)note([220,330,440,495,660][i],2,.046,i*.32);
        }else{
          say(worlds[k],clues[k]);
          $('link').onclick=null;$('link').href='../moon-ascii/?lang='+lang+'&mode='+(k===3?'orbit':'station')+(embed?'&embed=os':'');
          set('link',k===3?t('Enter orbit →','Wejdź na orbitę →'):t('Dock →','Dokuj →'));
        }
      }
    }else{
      set('sector',t('Hyperspace','Nadprzestrzeń'));say(worlds[k],t('Engaging the jump drive…','Uruchamiam napęd skokowy…'));
      set('action',t('In transit','Trwa lot'));
    }
    if(active?.closest('[hidden]')||active===$('action')&&tuning){
      (tuning?dial:portal?$('link'):$('action')).focus({preventScroll:true});
    }
    invalidate();
  }
  function open(key){
    locationMode(key);
    if(key==='signal'){s.index=nextEcho();stage('intro');}
    else if(key==='galaxy')stage('map');
    else stage('hole');
  }
  function arrive(){
    s.from=s.index;
    if(s.index===5)open('blackhole');else stage('orbit');
  }
  function jump(){
    if(locked(s.index))s.index=s.index===6?nextEcho():s.index-3;
    s.progress=0;note(82,1.8,.109);note(164,1.4,.05,.22);
    if(!playing)return arrive();
    stage('jump');
  }
  function act(){
    if(s.scene==='intro'||s.scene==='map')return jump();
    if(s.scene==='jump')return;
    if(s.scene==='orbit'&&s.index<3&&!heard(s.index)){
      if(Math.abs(+dial.value-tones[s.index])>4)return;
      mask|=1<<s.index;save('dk-kiri-echoes',String(mask));note(440,1.4,.07);note(660,1,.04,.15);
      stage('orbit');return;
    }
    s.index=nextEcho();open('galaxy');
  }
  function step(dir){
    if(s.scene==='intro'){page=(page+dir+3)%3;crawl();}
    else if(s.scene==='map')choose(s.index+dir);
    else if(!$('receiver').hidden){dial.value=+dial.value+dir*2;tune();}
    else if(s.scene==='hole'){$('tilt').value=+$('tilt').value+dir*3;chart();}
  }
  for(const key of modes)$(key).onclick=()=>open(key);
  $('action').onclick=act;$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
  dial.oninput=tune;$('tilt').oninput=$('mass').oninput=chart;
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    const key=e.key;
    if(key==='Escape'&&s.scene!=='map'){e.preventDefault();s.index=nextEcho();open('galaxy');return;}
    if(e.target.tagName==='INPUT'){
      if(key==='Enter'&&e.target===dial){e.preventDefault();act();}
      return;
    }
    if(key==='ArrowLeft'||key==='ArrowRight'){
      e.preventDefault();step(key==='ArrowLeft'?-1:1);
      if(s.scene==='map')markers[s.index].focus({preventScroll:true});
    }else if((key==='Enter'||key===' ')&&!e.repeat){
      if(markers.includes(e.target)&&s.index===markers.indexOf(e.target)){e.preventDefault();act();}
      else if(e.target===document.body){e.preventDefault();$('link').hidden?act():$('link').click();}
    }
  });
  $('sky').onpointermove=e=>{
    if(s.scene!=='orbit'||!playing)return;
    const r=$('sky').getBoundingClientRect();
    s.dx=2*(e.clientX-r.left)/r.width-1;s.dy=2*(e.clientY-r.top)/r.height-1;
  };
  function invalidate(){
    dirty=true;if(!handle&&visible())handle=requestAnimationFrame(frame);
  }
  function frame(now){
    handle=0;if(!visible())return;
    const elapsed=last?now-last:0;
    if(dirty||elapsed>=(s.ascii?64:31)){
      const dt=playing?Math.min(elapsed*.001,.095):0;
      last=now;dirty=false;s.t+=dt;
      if(s.scene==='jump'){
        s.progress=Math.min(1,s.progress+dt/1.82);
        if(s.progress>=1)arrive();
      }else if(s.scene==='intro'&&(age+=dt)>=6.4){page=(page+1)%3;crawl();}
      render(s);
    }
    if(playing&&!handle)handle=requestAnimationFrame(frame);
  }
  function animate(on){
    playing=on;last=0;document.body.classList.toggle('moving',playing&&visible());
    $('motion').setAttribute('aria-pressed',String(on));
    label($('motion'),t('Motion','Animacja'));set('motion',playing?'Ⅱ':'▶');
    if(!playing&&s.scene==='jump')arrive();
    invalidate();
  }
  function visibility(){
    if(handle)cancelAnimationFrame(handle);handle=0;last=0;
    document.body.classList.toggle('moving',playing&&visible());
    if(visible()){save('dk-found-'+mode,'1');invalidate();}
    audio();
  }
  $('motion').onclick=()=>animate(!playing);
  motion.addEventListener?.('change',()=>animate(!motion.matches));
  document.addEventListener('visibilitychange',visibility);
  addEventListener('message',e=>{
    if(!embed||e.source!==parent||e.origin!==location.origin||e.data?.type!=='dk-visible'||typeof e.data.visible!=='boolean')return;
    view=e.data.visible;visibility();
  });
  addEventListener('resize',invalidate);
  if(window.ResizeObserver)new ResizeObserver(invalidate).observe($('sky'));
  open(modes.includes(args.get('mode'))?args.get('mode'):'signal');
  animate(playing);
})();
