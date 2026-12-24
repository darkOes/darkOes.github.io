// darkOes OS: the city is the system. Every place is a building, the metro line is the only menu.
(() => {
  'use strict';
  const {pl,RM}=DK, t=(en,p)=>pl?p:en;
  const $=(s,root=document)=>root.querySelector(s);
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  const button=(cls,text,run)=>{const b=el('button',cls,text);b.type='button';b.onclick=run;return b;};
  const GHOST='<svg viewBox="2 2 20 20" aria-hidden="true"><path fill="currentColor" d="M7 2h10v2h3v3h2v15h-4v-3h-4v3h-4v-3H6v3H2V7h2V4h3z"/><g class="eyes"><path d="M7 8h3v5H7zM14 8h3v5h-3z"/></g></svg>';
  const ZOOM=3.6;
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
  const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
  let flights=read('dk-city-flights',true)!==false;
  const places={
    city:{name:t('City','Miasto'),tone:'#68f6e2',say:t('Pick a stop or click a lit sign. I’ll take you there.','Wybierz przystanek albo kliknij szyld. Zabiorę cię tam.')},
    projects:{name:t('Projects','Projekty'),place:t('Gallery','Galeria'),tone:'#ffc478',say:t('My favourite wall. Swipe or use the arrows to walk along it.','Moja ulubiona ściana. Przesuń palcem albo użyj strzałek.')},
    ghost:{name:'GHOST',place:t('My flat','Moje mieszkanie'),tone:'#cbadff',say:t('This is my place. Type on the monitor and I’ll pick the next letter.','To moje mieszkanie. Napisz coś na monitorze, a wybiorę kolejną literę.')},
    lab:{name:'AI Lab',place:t('Workshop','Pracownia'),tone:'#c6f97a',say:t('Pick an experiment. The projector shows what it does.','Wybierz eksperyment. Projektor pokaże, co robi.')},
    arcade:{name:'Arcade',place:t('Game hall','Salon gier'),tone:'#8fc7ff',say:t('No coins needed. Every machine in here works.','Monety niepotrzebne. Każdy automat działa.')},
    whoami:{name:'WHOAMI',place:t('Rooftop','Dach'),tone:'#ffadd6',say:t('The person who built all this. The links work.','Osoba, która to wszystko zbudowała. Linki działają.')}
  };
  const city=$('.city'), sky=$('#city'), body=document.body;
  const seen=new Set((()=>{try{return JSON.parse(sessionStorage.getItem('dk-miasto'))||[];}catch{return [];}})());
  let here='city', busy=false, wanted=null;

  // The city takes the whole screen. Its own controls rest while the metro is in charge.
  if(!DKCity.expanded)DKCity.open();
  for(const n of [...city.children])if(n!==sky&&!n.matches('#sky-ads,#moon-link,.lit-windows'))n.inert=true;
  // hero.js closes its panorama on Escape and traps Tab. Neither applies here.
  window.addEventListener('keydown',e=>{
    if(!e.altKey&&!e.shiftKey&&(e.ctrlKey||e.metaKey)&&e.code==='KeyK'){e.preventDefault();e.stopImmediatePropagation();search();return;}
    if($('dialog[open]'))return;
    if(e.key==='Tab')e.stopImmediatePropagation();
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();back();return;}
    const step=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
    if(!step||e.ctrlKey||e.altKey||e.metaKey||story||running||e.target.closest?.('input,textarea,.mt-panel,#gw'))return;
    if(here==='projects'){e.preventDefault();walk(step);}
    if(here==='arcade'){e.preventDefault();stroll(step);}
  },true);

  // Shell
  const ui=el('div','mt');body.append(ui);
  const top=el('header','mt-top');
  const brand=button('mt-brand','',()=>go('city'));brand.innerHTML='<b aria-hidden="true">&gt;_</b> darkOes OS';
  const where=el('span','mt-where');where.setAttribute('aria-live','polite');
  const tools=el('div','mt-tools');
  const te3n=el('a','','TE3N ↗');te3n.href='https://www.te3n.life/pl';te3n.target='_blank';te3n.rel='noopener';
  const lang=button('',pl?'EN':'PL',()=>$('#lang').click());lang.setAttribute('aria-label',pl?'English version':'Wersja polska');
  const ICON={search:'M10 17a7 7 0 1 1 .01 0m5-2 6 6',radio:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',mail:'M2 5h20v14H2zM2 6l10 8L22 6',
    system:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4h4v4H7zM13 10h4v4h-4zM7 16h4v4H7z'};
  const tool=(id,label,run)=>{
    const b=button('mt-tool','',run);b.title=label;b.setAttribute('aria-label',label);
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+ICON[id]+'"/></svg>';return b;
  };
  const tabs={radio:tool('radio','Skyline FM',()=>panel('radio')),mail:tool('mail',t('Mail','Poczta'),()=>panel('mail')),
    system:tool('system',t('Settings','Ustawienia'),()=>panel('system'))};
  const tune=el('span','mt-tune');tabs.radio.append(tune);
  lang.className='mt-lang';
  tools.append(te3n,tool('search',t('Search','Szukaj')+' (Ctrl K)',()=>search()),...Object.values(tabs),lang);top.append(brand,where,tools);

  const intro=el('div','mt-intro');
  intro.append(el('h1','','darkOes.exe'),el('p','mt-role','AI ENGINEER // NETRUNNER'),el('p','',$('.intro').textContent));
  const see=button('mt-main',t('See projects','Zobacz projekty')+' →',()=>go('projects'));intro.append(see);

  const metro=el('nav','mt-metro');metro.setAttribute('aria-label',t('Metro line','Linia metra'));
  const line=el('div','mt-line'),train=el('span','mt-train'),talk=el('p','mt-talk');
  train.innerHTML=GHOST;talk.setAttribute('role','status');
  const stops={};
  for(const [key,p] of Object.entries(places)){
    const b=button('mt-stop','',()=>go(key));b.style.setProperty('--tone',p.tone);
    b.append(el('i'),el('span','',p.name));
    stops[key]=b;line.append(b);
  }
  line.append(train);metro.append(talk,line);

  // Signs live inside the city, so they follow its parallax and the camera.
  const signs={},houses={};
  for(const [key,p] of Object.entries(places)){
    if(!p.place)continue;
    const s=button('mt-sign','',()=>go(key));s.style.setProperty('--tone',p.tone);
    s.append(el('b','',p.name),el('small','',p.place));
    // The whole building opens the place. The board on it carries the name and the focus.
    const h=el('div','mt-house');h.onclick=()=>go(key);
    for(const n of [s,h]){
      n.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){DKCity.shine(key);s.classList.add('on');}});
      n.addEventListener('pointerleave',()=>{DKCity.shine(null);s.classList.remove('on');});
    }
    s.addEventListener('focus',()=>DKCity.shine(key));s.addEventListener('blur',()=>DKCity.shine(null));
    s.dataset.place=key;city.append(h,s);signs[key]=s;houses[key]=h;
  }
  function pin(){
    for(const key in signs){
      const b=DKCity.places[key];
      Object.assign(signs[key].style,{left:b.x+b.w/2+'px',top:b.signY+'px',width:b.w-(innerWidth<760?8:22)+'px',height:b.board+'px'});
      Object.assign(houses[key].style,{left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px'});
    }
  }

  // Rooms
  const rooms={};
  function room(key){
    const r=el('section','mt-room mt-'+key);r.hidden=true;r.tabIndex=-1;
    r.style.setProperty('--tone',places[key].tone);
    r.setAttribute('aria-label',places[key].name+' · '+places[key].place);
    const view=el('canvas','mt-view');view.setAttribute('aria-hidden','true');
    const set=el('div','mt-set');set.setAttribute('aria-hidden','true');set.append(el('i','mt-glass'),el('i','mt-floor'));
    const inside=el('div','mt-inside');
    r.append(view,set,inside);rooms[key]={box:r,view,inside};return inside;
  }

  // Projects: one long wall of lit posters.
  const hall=room('projects');
  const shelf=(()=>{
    const root=el('div');DKGallery(root,'files',()=>{});
    return [...root.querySelectorAll('.pg-card')].map(c=>({
      id:c.dataset.project,spare:c.hidden||!!c.closest('[hidden]'),title:c.querySelector('.pg-title').firstChild.textContent,
      text:c.querySelector('.pg-description').textContent,tags:[...c.querySelectorAll('.pg-tags span')].map(n=>n.textContent),
      href:c.getAttribute('href')}));
  })();
  const works=shelf.filter(w=>!w.spare);
  const wall=el('div','mt-wall'),plate=el('div','mt-plate');
  const prev=button('mt-step','←',()=>walk(-1)),next=button('mt-step','→',()=>walk(1));
  prev.setAttribute('aria-label',t('Previous project','Poprzedni projekt'));next.setAttribute('aria-label',t('Next project','Następny projekt'));
  const name=el('h2'),count=el('span','mt-count'),about=el('p'),tags=el('p','mt-tags'),acts=el('div','mt-acts');
  const info=el('div','mt-info');info.setAttribute('aria-live','polite');info.append(name,about,tags,acts);
  const nav=el('div','mt-nav');nav.append(prev,count,next);plate.append(info,nav);
  const sheet=el('div','mt-story');sheet.hidden=true;hall.append(wall,plate,sheet);
  let at=0,story=false,running=false;
  works.forEach((w,i)=>{
    const p=button('mt-poster','',()=>i===at?open(w):walk(i-at));
    p.setAttribute('aria-label',w.title);
    const art=el('span','mt-art');art.append(DKProjectArt(w.id));p.append(art);
    w.poster=p;wall.append(p);
  });
  // Swipe along the wall. A swipe must not also open the poster under the finger.
  let grab=null,swiped=false;
  wall.addEventListener('pointerdown',e=>{grab=e.clientX;swiped=false;});
  addEventListener('pointerup',e=>{
    if(grab==null)return;
    const d=e.clientX-grab;grab=null;
    if(Math.abs(d)>40){swiped=true;walk(d<0?1:-1);setTimeout(()=>{swiped=false;},60);}
  });
  addEventListener('pointercancel',()=>{grab=null;});
  wall.addEventListener('click',e=>{if(swiped){e.stopPropagation();e.preventDefault();}},true);
  function walk(step){
    at=Math.max(0,Math.min(works.length-1,at+step));
    works.forEach((w,i)=>{
      const d=i-at;w.poster.style.setProperty('--d',d);w.poster.style.setProperty('--a',Math.abs(d));
      w.poster.style.setProperty('--turn',Math.sign(d));
      w.poster.style.zIndex=20-Math.abs(d);w.poster.tabIndex=d?-1:0;
      w.poster.classList.toggle('on',!d);w.poster.classList.toggle('far',Math.abs(d)>2);
    });
    const w=works[at];
    name.textContent=w.title;about.textContent=w.text;tags.textContent=w.tags.join('  ·  ');
    count.textContent=(at+1)+' / '+works.length;prev.disabled=!at;next.disabled=at===works.length-1;
    acts.replaceChildren();
    if(w.href.startsWith('https:')){
      const a=el('a','mt-main',t('Launch','Uruchom')+' ↗');a.href=w.href;a.target='_blank';a.rel='noopener';acts.append(a);
    }else acts.append(button('mt-main',(w.id==='ghost'?t('Visit GHOST','Odwiedź GHOST'):t('Launch','Uruchom'))+' →',()=>open(w)));
    if(DKProjectGuide[w.id])acts.append(button('mt-second',DKProjectGuide[w.id].story?t('Behind the project','Kulisy projektu'):t('How it works','Jak to działa'),()=>tell(w)));
  }
  function tell(w){
    const g=DKProjectGuide[w.id];if(!g)return;
    const rows=g.story||g.build.reduce((all,v,i)=>(i%2?all[all.length-1].push(v):all.push([v]),all),[]);
    const close=button('mt-second','← '+t('Back to the wall','Wróć do galerii'),()=>shut());
    const list=el('div','mt-rows');
    for(const [a,b] of rows){const d=el('div');d.append(el('h3','',a),el('p','',b));list.append(d);}
    const links=el('p','mt-links');
    for(const [label,url] of g.code||[]){const a=el('a','',label+' ↗');a.href=url;a.target='_blank';a.rel='noopener';links.append(a);}
    sheet.replaceChildren(close,el('h2','',w.title),list,links);
    sheet.hidden=false;story=true;wall.inert=plate.inert=true;close.focus({preventScroll:true});
  }
  function shut(){sheet.hidden=true;story=false;wall.inert=plate.inert=false;works[at].poster.focus({preventScroll:true});}

  // A project runs full screen above the hall. The metro stays within reach.
  const stage=el('div','mt-stage');stage.hidden=true;
  function embed(path){
    const url=new URL(path,location.href);url.searchParams.set('embed','os');url.searchParams.set('lang',pl?'pl':'en');return url.href;
  }
  let origin=null;
  // Links inside an embedded project stay in the system. Other sites get their own tab.
  const ROOT=new URL('./',location.href).pathname;
  function follow(e,base){
    const link=e.target.closest?.('a[href]');
    if(!link||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||link.hasAttribute('download'))return;
    const to=new URL(link.getAttribute('href'),base),inside=to.origin===location.origin&&to.pathname.startsWith(ROOT);
    const path=to.pathname.slice(ROOT.length);
    if(inside&&(path===''||path==='index.html')){
      if(base===document.baseURI&&!to.search)return;
      e.preventDefault();launch(to.searchParams.get('boot')||to.hash.slice(1)||'city');return;
    }
    const key=inside&&Object.keys(PATHS).find(k=>PATHS[k][1]===path);
    if(inside&&path==='ghost/'&&!to.hash&&base===document.baseURI){e.preventDefault();leave();go('ghost');return;}
    if(key||inside&&path==='ghost/'){
      if(base!==document.baseURI&&new URL(base).pathname===to.pathname)return;
      e.preventDefault();leave();run(key?PATHS[key][0]:'GHOST',path+to.search+to.hash);return;
    }
    // Pages without a place of their own still open here.
    if(inside){
      if(base===document.baseURI){e.preventDefault();leave();run([...link.childNodes].filter(n=>n.nodeName!=='TIME').map(n=>n.textContent).join('').replace(/[↗→]/g,'').trim()||'darkOes',path+to.search+to.hash);}
      return;
    }
    if(link.target!=='_blank'){link.target='_blank';link.rel='noopener';}
  }
  const leave=()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();if(gw.classList.contains('on'))native('gwX').click();};
  function wire(f){
    f.addEventListener('load',()=>{
      const doc=f.contentDocument;if(!doc)return;
      const path=new URL(doc.URL).pathname.slice(ROOT.length),known=Object.values(PATHS).find(p=>p[1]===path);
      const caption=stage.querySelector('.mt-bar b');
      // A flight can continue to the Moon and beyond inside the same frame.
      if(caption&&known&&stage.contains(f)&&f.dataset.path&&f.dataset.path!==path)caption.textContent=f.title=known[0];
      f.dataset.path=path;f.dataset.lit='';pause();
      doc.addEventListener('click',e=>follow(e,doc.baseURI));
      doc.addEventListener('keydown',e=>{
        if(path==='terminal/')return;
        if((e.ctrlKey||e.metaKey)&&e.code==='KeyK'){e.preventDefault();search();}
        else if(e.key==='Escape'&&path!=='night-flight/'&&!e.defaultPrevented&&!doc.querySelector('dialog[open]')){e.preventDefault();back();}
      });
    });
  }
  // A game underneath a panel, the search or the chat waits.
  function pause(){
    const f=stage.querySelector('iframe');if(!f||f.dataset.path==null)return;
    const on=!document.hidden&&!$('dialog[open]')&&!shown&&!gw.classList.contains('on');
    if(f.dataset.lit===String(on))return;
    f.dataset.lit=on;f.contentWindow.postMessage({type:'dk-visible',visible:on},location.origin);
  }
  function run(title,path){
    const f=el('iframe');f.title=title;f.src=embed(path);f.allow='fullscreen; autoplay';wire(f);
    const bar=el('div','mt-bar'),exit=button('mt-second','← '+(here==='city'?places.city.name:places[here].place),()=>stop());
    bar.append(exit,el('b','',title));
    if(!running)origin=document.activeElement;
    // Games bring their own score.
    if(path.startsWith('night-flight'))window.DKRadio?.stop();
    stage.replaceChildren(bar,f);stage.hidden=false;running=true;
    if(rooms[here])rooms[here].box.inert=true;intro.inert=true;exit.focus({preventScroll:true});
  }
  function open(w){
    if(w.id==='ghost')return go('ghost');
    if(w.href.startsWith('https:')){window.open(w.href,'_blank','noopener');return;}
    run(w.title,w.href);
  }
  function stop(){
    stage.replaceChildren();stage.hidden=true;running=false;
    if(rooms[here])rooms[here].box.inert=false;intro.inert=here!=='city';
    const f=origin;origin=null;(f?.isConnected&&f!==body?f:brand).focus({preventScroll:true});
  }
  walk(0);

  // GHOST: a night flat with a working monitor.
  const flat=room('ghost');
  const host=el('div','mt-host');host.innerHTML=GHOST;host.append(el('span','mt-host-name','GHOST'),el('small','',t('819,328 parameters','819 328 parametrów')));
  const monitor=el('div','mt-monitor'),screen=el('div','mt-screen');monitor.append(screen,el('i','mt-stand'));flat.append(host,monitor);
  function power(){
    if(screen.firstChild)return;
    const f=el('iframe');f.title='GHOST';f.src=embed('ghost/');wire(f);screen.append(f);
  }

  host.append((()=>{
    const row=el('div','mt-host-acts');
    row.append(button('mt-second',t('Chat','Porozmawiaj'),()=>chat()),button('mt-second',t('Look around','Rozejrzyj się'),()=>DKGhost.openHome()),
      button('mt-second',t('Journal','Dziennik'),()=>DKGhost.openJournal()));
    return row;
  })());

  // Posters without artwork of their own get a line of type.
  const TYPE={terminal:'>_',relay:'◇──◆──◇',universe:'·  ✦  ·',effects:'01 10 11'};
  const art=id=>TYPE[id]?el('span','mt-type',TYPE[id]):DKProjectArt(id);

  // AI Lab: a bench of experiments and one projector.
  const bench=room('lab');
  const tests=[...['lab','playground','neural','arena'].map(id=>shelf.find(w=>w.id===id)),
    {id:'terminal',title:'Terminal',text:t('Type help. The city answers, and a few commands are not on the list.','Wpisz help. Miasto odpowie, a kilku poleceń nie ma na liście.'),tags:['Shell','JavaScript'],href:'terminal/'},
    shelf.find(w=>w.id==='logs')];
  const rack=el('div','mt-rack'),beam=el('div','mt-beam'),holo=el('div','mt-holo'),note=el('div','mt-note');
  rack.setAttribute('role','group');rack.setAttribute('aria-label',t('Experiments','Eksperymenty'));
  beam.append(holo,el('i','mt-cone'),el('i','mt-base'));bench.append(rack,beam,note);
  tests.forEach((w,i)=>{
    const b=button('mt-tube','',()=>project(i));b.append(el('i'),el('span','',w.title));w.tube=b;rack.append(b);
  });
  function project(i){
    const w=tests[i];
    tests.forEach(x=>x.tube.setAttribute('aria-pressed',String(x===w)));
    holo.replaceChildren(art(w.id));
    const row=el('div','mt-acts');row.append(button('mt-main',t('Launch','Uruchom')+' →',()=>open(w)));
    note.replaceChildren(el('h2','',w.title),el('p','',w.text),el('p','mt-tags',w.tags.join('  ·  ')),row);
  }
  note.setAttribute('aria-live','polite');project(0);

  // Arcade: a row of cabinets. The whole machine is the start button.
  const hallway=room('arcade');
  const cabinets=(()=>{
    const root=el('div');DKGallery(root,'arcade',()=>{});
    const list=[...root.querySelectorAll('.pg-card')].map(c=>({id:c.dataset.project,title:c.querySelector('.pg-title').firstChild.textContent,
      text:c.querySelector('.pg-description').textContent,href:c.getAttribute('href')}));
    return [...list,
      {id:'relay',title:'Signal Relay',text:t('Carry the signal across the grid. A new puzzle every day.','Przeprowadź sygnał przez sieć. Codziennie nowa zagadka.'),href:'relay/'},
      {id:'universe',title:t('The Lost Signal','Zaginiony sygnał'),text:t('Fly past the Moon and see how far the signal goes.','Poleć za Księżyc i sprawdź, dokąd dociera sygnał.'),href:'universe/'},
      {id:'effects',title:t('Terminal FX','Efekty terminala'),text:t('Character rain and other night shows.','Deszcz znaków i inne nocne pokazy.'),href:'effects/'}];
  })();
  const row=el('div','mt-row');
  const NEON=['#fcee0a','#ffc583','#b7ceff','#fdadd0','#8fc7ff','#ffe7ad','#ffcb84','#cbadff','#87f7c5'];
  cabinets.forEach((w,i)=>{
    const b=button('mt-cab','',()=>open(w));b.style.setProperty('--neon',NEON[i%NEON.length]);
    b.setAttribute('aria-label',w.title+'. '+w.text);
    const tube=el('span','mt-tube-screen');tube.append(art(w.id));
    const deck=el('span','mt-deck');deck.append(el('i'),el('i'),el('i'));
    b.append(el('b','',w.title),tube,deck,el('span','mt-cab-text',w.text),el('span','mt-start',w.href.startsWith('https:')?'START ↗':'START'));
    b.addEventListener('focus',()=>b.scrollIntoView({block:'nearest',inline:'nearest'}));
    row.append(b);
  });
  const aisle=el('div','mt-aisle'),less=button('mt-step','←',()=>stroll(-1)),more=button('mt-step','→',()=>stroll(1));
  less.setAttribute('aria-label',t('Machines on the left','Automaty po lewej'));more.setAttribute('aria-label',t('Machines on the right','Automaty po prawej'));
  aisle.append(less,more);hallway.append(row,aisle);
  function stroll(step){row.scrollBy({left:step*Math.max(250,row.clientWidth*.6),behavior:RM?'auto':'smooth'});}
  function ends(){less.disabled=row.scrollLeft<4;more.disabled=row.scrollLeft>row.scrollWidth-row.clientWidth-4;}
  row.addEventListener('scroll',ends,{passive:true});
  row.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){row.scrollLeft+=e.deltaY;e.preventDefault();}},{passive:false});

  // WHOAMI: the original portrait and words, on a billboard above the street.
  const roof=room('whoami');
  const src=$('#contact'),lines=src.querySelectorAll('.term > .l.o');
  const board=el('div','mt-board'),bio=el('div','mt-bio');
  board.append(src.querySelector('.portrait-frame'),el('i','mt-leg'),el('i','mt-leg'));
  bio.append(el('h2','','darkOes'),el('p','mt-role','AI ENGINEER // NETRUNNER'),el('p','mt-lead',lines[0].textContent),el('p','mt-lead',lines[1].textContent),
    src.querySelector('.cta'),src.querySelector('.build-log'),src.querySelector('.stack'));
  roof.append(board,bio);

  // One side panel: radio, mail and settings.
  const desk=el('aside','mt-panel');desk.hidden=true;
  const head=el('div','mt-panel-head'),title=el('h2'),shutter=button('mt-tool','×',()=>panel(null));
  shutter.setAttribute('aria-label',t('Close panel','Zamknij panel'));head.append(title,shutter);
  const panes={radio:el('div','mt-pane'),mail:el('div','mt-pane'),system:el('div','mt-pane')};
  desk.append(head,...Object.values(panes));
  let shown=null;
  function panel(key){
    if(key===shown)key=null;
    const from=shown;shown=key;desk.hidden=!key;pause();
    for(const k in panes){panes[k].hidden=k!==key;tabs[k].setAttribute('aria-expanded',String(k===key));}
    if(!key){if(from)tabs[from].focus({preventScroll:true});return;}
    title.textContent=tabs[key].title;desk.setAttribute('aria-label',tabs[key].title);
    if(key==='radio')tuner();
    if(key==='mail')inbox();
    if(key==='system')syncSystem();
    shutter.focus({preventScroll:true});
  }
  // The player stays mounted, so music keeps going when the panel closes.
  function tuner(){if(!DKRadio.state.mounted)DKRadio.mount(panes.radio);}
  document.addEventListener('dk-radio-change',()=>{
    const s=DKRadio.state;tune.textContent=s.playing?s.title:'';tabs.radio.classList.toggle('on',s.playing);
  });

  // Mail shares its read marks with the current desktop.
  const letters=()=>[...DKGhost.mail(),
    {id:'os.sky',title:t('Look for the amber windows','Szukaj bursztynowych okien'),go:'city',
      body:t('See the tiny silhouettes behind the glass? Pick a window and listen.'+(DK.festive()?' Three parcels are waiting among the rooftops, too.':''),
        'Widzisz małe sylwetki za szybami? Kliknij w okno i posłuchaj.'+(DK.festive()?' Wśród dachów czekają też trzy paczki.':''))},
    ...(DK.festive()?[{id:'os.ny',title:t('A seat at midnight','Miejsce o północy'),go:'newyear',
      body:t('I saved you a seat above the river. Take the New Year route or watch the lights with me. Tap the sky during the show to add your star.',
        'Zająłem ci miejsce nad rzeką. Poleć sylwestrową trasą albo obejrzyj ze mną pokaz. Dotknij nieba w trakcie pokazu, żeby dodać swoją gwiazdę.')}]:[])];
  const opened=()=>{const list=read('dk-os-read',[]);return new Set(Array.isArray(list)?list:[]);};
  function badge(){
    const done=opened(),n=letters().filter(m=>!done.has(m.id)).length;
    tabs.mail.dataset.count=n||'';
    tabs.mail.setAttribute('aria-label',t('Mail','Poczta')+(n?' · '+n+' '+t('unread','nieprzeczytane'):''));
  }
  function inbox(){
    const done=opened();
    panes.mail.replaceChildren(...letters().map(m=>{
      const b=button('mt-letter','',()=>letter(m));b.classList.toggle('unread',!done.has(m.id));
      b.append(el('small','','GHOST'+(m.date?' · '+new Date(m.date).toLocaleDateString(pl?'pl-PL':'en-GB',{day:'numeric',month:'short'}):'')),el('b','',m.title),el('span','',m.body));return b;
    }));
    if(!letters().length)panes.mail.append(el('p','',t('No letters yet. GHOST writes when something happens.','Na razie pusto. GHOST napisze, gdy coś się wydarzy.')));
  }
  function letter(m){
    save('dk-os-read',[...opened().add(m.id)].slice(-150));badge();
    const back=button('mt-second','← '+t('Inbox','Odebrane'),()=>{inbox();panes.mail.querySelector('button')?.focus();});
    const visit=button('mt-main',(m.go==='city'?t('Go to the city','Idź do miasta'):m.go?'Night Flight':t('Visit GHOST','Odwiedź GHOST'))+' →',()=>{panel(null);launch(m.go||'ghost');});
    const page=el('div','mt-page');page.append(el('h3','',m.title),el('p','',m.body),el('p','mt-sign-off','— GHOST'),visit);
    panes.mail.replaceChildren(back,page);back.focus();
  }
  document.addEventListener('dk-ghost-update',()=>{badge();if(shown==='mail'&&!panes.mail.querySelector('.mt-page'))inbox();});

  // Settings drive the controls the homepage already has.
  const rows=[];
  function option(label,value,act){
    const b=button('mt-option','',()=>{act();syncSystem();}),v=el('b');b.append(el('span','',label),v);
    rows.push(()=>{const x=value();v.textContent=typeof x==='boolean'?(x?t('On','Wł.'):t('Off','Wył.')):x;b.classList.toggle('on',x===true);
      if(typeof x==='boolean')b.setAttribute('aria-pressed',String(x));});
    return b;
  }
  const native=id=>document.getElementById(id);
  const press=id=>()=>{native(id).click();refresh();};
  const section=(label,...items)=>{const n=el('div','mt-group');n.append(el('h3','',label),...items);return n;};
  const fx=option(t('Effects','Efekty'),()=>native('effects').getAttribute('aria-pressed')==='true',()=>native('effects').click());
  fx.disabled=native('effects').disabled;
  // A photo taken in Night Flight can hang behind every window instead of the skyline.
  const photo=()=>{try{const j=localStorage.getItem('nf_wallpaper_v1');return j?.startsWith('data:image/jpeg;base64,')?j:null;}catch{return null;}};
  const shot=new Image();shot.onload=()=>refresh();
  const usePhoto=on=>{save('dk-city-photo',on);if(on&&photo())shot.src=photo();else{shot.removeAttribute('src');refresh();}};
  const scenery=option(t('View from the rooms','Widok z pokoi'),()=>shot.getAttribute('src')?t('My photo','Mój kadr'):t('City','Miasto'),()=>usePhoto(!shot.getAttribute('src')));
  rows.push(()=>{scenery.hidden=!photo();});
  if(read('dk-city-photo',false)===true&&photo())shot.src=photo();
  panes.system.append(
    section(t('City','Miasto'),
      option(t('Time of day','Pora dnia'),()=>(native('sky-hour').title.includes('AUTO /')?'AUTO · ':'')+native('sky-hour').textContent.trim(),press('sky-hour')),
      option(t('Weather','Pogoda'),()=>(native('sky-wx').title.includes('AUTO /')?'AUTO · ':'')+native('sky-wx').textContent.trim(),press('sky-wx')),
      option(t('Winter','Zima'),()=>native('sky-winter').getAttribute('aria-pressed')==='true',press('sky-winter')),
      scenery,
      option(t('Residents’ windows','Okna mieszkańców'),()=>native('sky-stories').textContent.match(/\d+\/\d+/)?.[0]||'→',()=>native('sky-stories').click())),
    section(t('Motion','Ruch'),
      option(t('Flights between places','Przeloty między miejscami'),()=>flights&&!RM,()=>{if(!RM){flights=!flights;save('dk-city-flights',flights);}}),fx,
      el('p','mt-hint',native('effects').disabled?t('Your device asks for reduced motion.','Twoje urządzenie prosi o ograniczenie ruchu.'):t('Changing effects reloads the page.','Zmiana efektów odświeża stronę.'))),
    section('System',
      option(t('Language','Język'),()=>pl?'Polski':'English',()=>lang.click()),
      option(t('Hide the interface','Ukryj interfejs'),()=>'→',()=>launch('panorama')),
      option(t('Advent calendar','Kalendarz adwentowy'),()=>'→',()=>launch('advent')),
      option(t('Lock screen','Ekran blokady'),()=>'→',()=>launch('lock')),
      option(t('Windowed desktop','Pulpit z oknami'),()=>'↗',()=>{save('dk-os-look','desktop');location.href='./?look=desktop&boot=city';}),
      option(t('Classic portfolio','Klasyczne portfolio'),()=>'↗',()=>launch('classic'))));
  function syncSystem(){rows.forEach(f=>f());}

  // GHOST's chat keeps its own code. Only its place on the screen changes.
  const gw=native('gw');body.append(gw);
  new MutationObserver(pause).observe(gw,{attributes:true,attributeFilter:['class']});
  new MutationObserver(pause).observe(body,{subtree:true,attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',pause);
  document.addEventListener('click',e=>follow(e,document.baseURI));
  // The neon signs and the Moon are part of the drawing. Their links open here, not in a new page.
  addEventListener('click',e=>{
    const sign=e.target.closest?.('#ad-ghost,#ad-silent,#moon-link');
    if(!sign||e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(sign.id==='ad-ghost')sign.onclick();
    else launch(sign.id==='moon-link'?'moon':DK.festive()?'silent':'0203');
  },true);
  function chat(){if(shown)panel(null);if(!gw.classList.contains('on'))native('gwB').click();}

  // The search only knows DKOS.open, so the city answers to the same name.
  function search(){
    if($('dialog[open]'))return;
    // The launcher refuses to open above a full-screen skyline. Here that is the normal state.
    body.classList.remove('city-open');DKLauncher.open();body.classList.add('city-open');
  }
  let bare=false;
  function hideAll(on){bare=on;ui.classList.toggle('mt-bare',on);body.classList.toggle('mt-clear',on);}
  addEventListener('pointerdown',()=>{if(bare)hideAll(false);});
  const ALIAS={files:'projects',contact:'whoami',about:'whoami','playground-ai':'lab',top:'city',jack:'lab'};
  const PATHS={terminal:['Terminal','terminal/'],engineering:['AI Engineering Lab','engineering/'],flight:['Night Flight','night-flight/'],'0203':['PROJECT 02:03','night-flight/?story=0203'],
    silent:['Silent Night','night-flight/?story=silent'],newyear:[t('Midnight Circuit','O północy'),'night-flight/?story=newyear'],
    playground:['AI Playground','playground/'],neural:['Neural Net Playground','compare/'],arena:['Prompt Injection Arena','prompt-injection-arena/'],
    logs:[t('Engineering logs','Dziennik inżyniera'),'logs/'],moon:['Moon ASCII','moon-ascii/'],universe:[t('The Lost Signal','Zaginiony sygnał'),'universe/'],
    effects:[t('Terminal FX','Efekty terminala'),'effects/'],relay:['Signal Relay','relay/']};
  function launch(key,_toggle,_origin,_hash,mode){
    if(typeof key!=='string')return;
    if(key==='fm'){if(shown!=='radio')panel('radio');return;}
    if(key==='mail'||key==='settings'){const k=key==='mail'?'mail':'system';if(shown!==k)panel(k);return;}
    if(key==='advent')return DKAdvent.open();
    if(key==='lock')return DKLock.open();
    if(key==='search')return search();
    if(key==='chat')return chat();
    if(key==='home')return DKGhost.openHome();
    if(key==='journal')return DKGhost.openJournal();
    if(shown)panel(null);
    if(key==='classic'){save('dk-os-classic',true);location.href='./?boot=classic';return;}
    if(key==='intro'){go('city').then(()=>{if(here==='city'&&!busy)DKArrival.play();});return;}
    if(key==='panorama'){go('city').then(()=>hideAll(true));return;}
    if(key==='security'){at=works.findIndex(w=>w.id==='arena');walk(0);return go('projects');}
    if(Object.hasOwn(PATHS,key)&&PATHS[key]){
      const extra=typeof mode==='string'&&/^[a-z]+$/.test(mode)?'?mode='+mode:'';
      return run(PATHS[key][0],PATHS[key][1]+extra);
    }
    const place=Object.hasOwn(places,key)?key:Object.hasOwn(ALIAS,key)?ALIAS[key]:null;
    if(place)return go(place);
  }
  window.DKOS=Object.freeze({open:launch,close(){},setTheme(){},explain,get photo(){return null;},
    get theme(){return {accent:'#68f6e2',wallpaper:'city'};},get active(){return null;},get space(){return here==='projects'?'files':here;}});
  function explain(id){
    const i=works.findIndex(w=>w.id===id);if(i<0||!DKProjectGuide[id])return launch(id);
    go('projects').then(()=>{walk(i-at);tell(works[i]);});
  }
  // Embedded pages may ask to leave, or to open another place.
  addEventListener('message',e=>{
    const f=stage.querySelector('iframe');
    if(e.origin!==location.origin||!f||e.source!==f.contentWindow)return;
    const {type,app,mode,value}=e.data||{};
    if(type==='dk-home')stop();
    if(type==='dk-resume')launch('terminal');
    if(type==='dk-wallpaper'&&photo())usePhoto(true);
    if(!new URL(f.src).pathname.endsWith('/terminal/'))return;
    if(type==='dk-open')launch(app,false,null,'',mode);
    if(type==='dk-weather'&&DKCity.setWeather(value)){stop();go('city');}
  });
  badge();

  ui.append(...Object.values(rooms).map(r=>r.box),stage,intro,top,metro,desk);

  // Camera
  const spots={},TITLE=document.title;
  // Lit windows and parcels are placed around the signs, once the camera is still.
  function layout(){
    if(here!=='city'||busy)return;
    if(body.classList.contains('da-landing')){setTimeout(layout,300);return;}
    document.dispatchEvent(new Event('dk-city-layout'));
  }
  function measure(){
    pin();
    for(const key in signs)spots[key]={x:signs[key].offsetLeft,y:signs[key].offsetTop};
  }
  function lens(key,zoom=ZOOM){
    if(key==='city')return {s:1,x:0,y:0};
    const W=innerWidth,H=innerHeight,p=spots[key];
    return {s:zoom,x:Math.min(0,Math.max(W-W*zoom,W/2-zoom*p.x)),y:Math.min(0,Math.max(H-H*zoom,H*.45-zoom*p.y))};
  }
  const css=c=>`translate(${c.x}px,${c.y}px) scale(${c.s})`;
  // Keep the last frame of the approach as the view outside the window.
  function photograph(key){
    const {view}=rooms[key],c=lens(key),W=innerWidth,H=innerHeight,k=sky.width/W;
    view.width=Math.round(W*.6);view.height=Math.round(H*.6);
    const g=view.getContext('2d');g.fillStyle='#050914';g.fillRect(0,0,view.width,view.height);
    if(shot.getAttribute('src')&&shot.naturalWidth){
      const z=Math.max(view.width/shot.naturalWidth,view.height/shot.naturalHeight),w=shot.naturalWidth*z,h=shot.naturalHeight*z;
      g.drawImage(shot,(view.width-w)/2,(view.height-h)/2,w,h);return;
    }
    g.drawImage(sky,-c.x/c.s*k,-c.y/c.s*k,W/c.s*k,H/c.s*k,0,0,view.width,view.height);
  }
  function mark(){
    const p=places[here];
    ui.style.setProperty('--tone',p.tone);ui.dataset.here=here;
    where.textContent=here==='city'?'':p.name+' · '+p.place;
    talk.textContent=p.say;
    for(const key in stops){
      if(key===here)stops[key].setAttribute('aria-current','page');else stops[key].removeAttribute('aria-current');
      stops[key].classList.toggle('lit',seen.has(key));signs[key]?.classList.toggle('lit',seen.has(key));
    }
    const s=stops[here],dot=s.firstChild;
    train.style.transform=`translateX(${s.offsetLeft+dot.offsetLeft+dot.offsetWidth/2}px)`;
    document.title=here==='city'?TITLE:p.name+' // darkOes.exe';
  }
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function go(key,push=true){
    if(!places[key])return;
    if(busy){wanted=[key,push];return;}
    if(running)stop();if(story)shut();if(shown)panel(null);
    if(key===here)return;
    busy=true;
    const TRIP=RM||!flights?0:820;
    const from=here;here=key;
    if(key!=='city'){seen.add(key);try{sessionStorage.setItem('dk-miasto',JSON.stringify([...seen]));}catch{}}
    if(push)history.pushState(null,'',key==='city'?location.pathname+location.search:'#'+key);
    city.classList.remove('mt-off');
    if(from==='city')measure();
    const a=lens(from),b=lens(key);
    city.style.transform=css(a);mark();ui.classList.add('mt-moving');
    if(from!=='city')rooms[from].box.classList.remove('in');
    if(TRIP){
      const frames=[{transform:css(a)}];
      // Between two places the camera pulls back first, so the route stays readable.
      if(from!=='city'&&key!=='city'){
        spots.mid={x:(spots[from].x+spots[key].x)/2,y:(spots[from].y+spots[key].y)/2};
        frames.push({transform:css(lens('mid',1.7)),easing:'ease-in-out'});
      }
      frames.push({transform:css(b)});
      const move=city.animate(frames,{duration:TRIP,easing:'cubic-bezier(.6,0,.2,1)',fill:'forwards'});
      if(key!=='city')setTimeout(()=>enter(key),TRIP*.68);
      // A background tab may never finish an animation. The clock always does.
      await Promise.race([move.finished.catch(()=>{}),wait(TRIP+80)]);
      city.style.transform=css(b);move.cancel();
    }else{city.style.transform=css(b);if(key!=='city')enter(key);}
    if(from!=='city')rooms[from].box.hidden=true;
    if(key==='city'){city.style.transform='';setTimeout(layout,60);}
    else{city.classList.add('mt-off');rooms[key].box.focus({preventScroll:true});}
    ui.classList.remove('mt-moving');intro.inert=key!=='city';
    if(key==='city'&&push)stops.city.focus({preventScroll:true});
    busy=false;
    if(wanted){const w=wanted;wanted=null;go(...w);}
  }
  function enter(key){
    const r=rooms[key].box;photograph(key);r.hidden=false;
    if(key==='ghost')power();
    if(key==='arcade')ends();
    void r.offsetWidth;r.classList.add('in');
  }
  function back(){
    if(gw.classList.contains('on'))native('gwX').click();
    else if(bare)hideAll(false);else if(shown)panel(null);else if(running)stop();else if(story)shut();else if(here!=='city')go('city');
  }
  const fromURL=()=>{const k=location.hash.slice(1);return places[k]?k:ALIAS[k]||'city';};
  addEventListener('popstate',()=>go(fromURL(),false));
  // Resizing redraws the skyline, so the window view is taken again too.
  let later;
  function refresh(){
    if(busy)return;
    city.classList.remove('mt-off');city.style.transform='';
    setTimeout(()=>{
      if(busy)return;
      measure();mark();if(!rooms.arcade.box.hidden)ends();
      if(here!=='city'){photograph(here);city.style.transform=css(lens(here));city.classList.add('mt-off');}else layout();
    },90);
  }
  addEventListener('resize',()=>{
    clearTimeout(later);later=setTimeout(refresh,160);
  });
  // Old links keep working: ?boot=, #projects, #contact and the rest all lead to a place.
  const address=new URL(location.href),boot=address.searchParams.get('boot'),sent=k=>address.searchParams.get(k);
  const mode=sent('mode'),weather=sent('weather'),topic=sent('project');
  if(boot||sent('look')){
    for(const k of ['boot','look','mode','weather','project'])address.searchParams.delete(k);
    try{history.replaceState(history.state,'',address);}catch{}
  }
  setTimeout(()=>{
    measure();mark();ui.classList.add('ready');
    if(boot){
      if(weather)DKCity.setWeather(weather);
      if(boot==='files'&&topic)explain(topic);else if(boot!=='city')launch(boot,false,null,'',mode);
    }else if(fromURL()!=='city')go(fromURL(),false);
    else if(!location.hash)DKArrival.start();
    layout();
  },140);
  window.DKMiasto={go,get here(){return here;},get busy(){return busy;}};
})();
