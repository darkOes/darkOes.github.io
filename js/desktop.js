// Public portfolio desktop. No filesystem access or shell execution.
(() => {
  'use strict';
  const t=(en,pl)=>DK.pl?pl:en;
  const $=id=>document.getElementById(id);
  const el=(tag,cls,label)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(label!=null)node.textContent=label;
    return node;
  };
  const button=(label,cls,action)=>{
    const b=el('button',cls,label);
    b.type='button'; b.onclick=action; return b;
  };
  function read(key,fallback){
    try{return JSON.parse(localStorage.getItem('dk-os-'+key))??fallback;}catch{return fallback;}
  }
  function save(key,value){try{localStorage.setItem('dk-os-'+key,JSON.stringify(value));}catch{}}
  const colors=['#68f6e2','#ffc478','#fda3ec','#a8beff','#c6f97a'];
  const themes=[
    ['Afterglow','#0a102c','#692a80','#ff755d','#fff4a1','#ff396e','#391942','#120f30','#0a0c20','#ff906c'],
    ['Borealis','#020f24','#005c70','#62dfa6','#efffc8','#47dccc','#104b61','#0e2441','#030d1d','#65ffe2'],
    ['Blue hour','#050829','#262b8a','#c68fff','#d9faff','#7889ff','#352375','#141948','#070c20','#9cbfff']
  ];
  const theme=read('theme',0), ink=read('accent',0);
  let palette=Number.isInteger(theme)&&themes[theme]?theme:0, accent=Number.isInteger(ink)&&colors[ink]?ink:0;
  let grid=read('grid',true)===true;
  const apps={
    files:[t('Projects','Projekty'),'M2 6V4h8l2 3h10v13H2zM2 10h20','#ffcf70'],
    terminal:['Terminal','M2 4h20v16H2zM6 9l3 3-3 3m6 0h5','#76f8dc'],
    fm:['Skyline FM','M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4','#fd8bbd'],
    mail:[t('Mail','Poczta'),'M2 5h20v14H2zM2 6l10 8L22 6','#86c5ff'],
    settings:[t('Settings','Ustawienia'),'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4h4v4H7zM13 10h4v4h-4zM7 16h4v4H7z','#c8b7ff'],
    city:[t('City','Miasto'),'M2 21V10h5v11m0 0V4h8v17m0 0V8h7v13zM10 8h2m-2 4h2m-2 4h2M4 13v2m14-3v2','#7dfaff'],
    lab:['AI Lab','M9 3h6M10 3v7L3 20h18l-7-10V3M7 14h10','#b7ff86'],
    home:[t('GHOST’s flat','Dom GHOST'),'M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3zM9 9v3m6-3v3','#f9f0ff'],
    journal:[t('Journal','Dziennik'),'M5 3h15v18H5zM3 7h4m-4 5h4m-4 5h4m4-9h5m-5 4h4','#ffcb84'],
    advent:[t('Advent','Adwent'),'M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8C-1 8 8-5 12 8c13 0 4-13 0 0Z','#f594a6'],
    flight:['Night Flight','M2 20 12 3l10 17-10-5zM12 4v11','#91f3ff'],
    '0203':['PROJECT 02:03','M12 3a9 9 0 1 0 .1 0M12 7v5l4 2','#ffc583'],
    newyear:[t('Midnight Circuit','O północy'),'M12 2v5m0 10v5M2 12h5m10 0h5M5 5l4 4m6 6 4 4M5 19l4-4m6-6 4-4','#fdadd0'],
    ghost:['GHOST','M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3zM9 9v3m6-3v3','#f1e0ff'],
    chat:[t('Chat with GHOST','Czat z GHOST'),'M3 4h18v13H9l-6 4zM7 9h10M7 13h6','#81ffd5'],
    whoami:['WHOAMI','M12 12a4 4 0 1 1 .01 0M5 21v-2a7 5 0 0 1 14 0v2M3 7V3h3m12 0h3v4','#ffadd6'],
    contact:[t('Contact','Kontakt'),'M2 12 22 3l-7 18-4-7zM11 14 22 3','#7bf9ef'],
    arcade:['Arcade','M8 6h8c3 0 4 2 5 6l1 5c0 3-3 4-5 1l-2-2H9l-2 2c-2 3-5 2-5-1l1-5c1-4 2-6 5-6ZM6 11h4m-2-2v4m7-1h.1m2-2h.1','#88caff'],
    classic:[t('Classic portfolio','Klasyczne portfolio'),'M2 4h20v16H2ZM2 9h20M8 9v11','#acc5fc'],
    panorama:[t('Expand skyline','Powiększ panoramę'),'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6','#83e6f4'],
    lock:[t('Lock screen','Ekran blokady'),'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3','#ffcc7b'],
    search:[t('Search','Szukaj'),'M10 17a7 7 0 1 1 .01 0m5-2 6 6','#c9dded'],
    menu:[t('Apps','Aplikacje'),'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','#ffed74'],
    silent:['Silent Night','M12 2v20M4 7l16 10M4 17 20 7M9 4l3 3 3-3M9 20l3-3 3 3','#b7ceff'],
    about:[t('Skills','Warsztat'),'M7 6l-5 6 5 6m10-12 5 6-5 6M14 4l-4 16','#72ffde'],
    security:[t('Security','Bezpieczeństwo'),'M12 2 3 6v5q1 7 9 11 8-4 9-11V6zM8 11l3 3 5-6','#ff98ae'],
    playground:['AI Playground','M3 4h18v16H3zM10 9l5 3-5 3z','#baa6ff'],
    neural:['Neural Net Playground','M3 4h7v16H3zM14 4h7v16h-7zM5 8h3m8 7h3','#78e5f6'],
    logs:[t('Engineering logs','Dziennik inżyniera'),'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h4','#a3e0ff'],
    moon:['Moon ASCII','M18 18A9 9 0 1 1 7 4q-3 14 11 14Z','#ffe7ad'],
    universe:[t('The Lost Signal','Zaginiony sygnał'),'M2 13q7-4 9-11 2 7 11 9-7 3-10 11-2-8-10-9ZM19 3v4m-2-2h4','#a7d8ff'],
    effects:[t('Terminal FX','Efekty terminala'),'M3 4v7m0 4v4M9 8v11m6-15v5m0 4v8m6-14v9','#87f7c5'],
    relay:[t('Signal Relay','Przekaźnik'),'M3 17h7V7h11M3 14v6m18-16v6M7 10l6 4','#ffcb84'],
    metro:[t('City view','Widok miasta'),'M4 5h16M4 5a2 2 0 1 0 .01 0M20 5a2 2 0 1 0 .01 0M7 21V11h4v10m2 0v-7h4v7M4 21h16','#fcee0a'],
    intro:[t('Replay intro','Powtórz wejście'),'M4 10a8 8 0 1 1 1 7M4 4v6h6M10 9l5 3-5 3Z','#99ded7'],
    arena:['Prompt Injection Arena','M3 5h18v14H3zM7 9l3 3-3 3m6 0h4','#ff829b']
  };
  const spaces=['city','files','lab','arcade','flight','ghost'];
  const sizes={files:[970,680],arcade:[878,650],terminal:[642,465],fm:[478,510],mail:[550,442],settings:[440,575],
    whoami:[940,679],contact:[458,356],about:[884,590],lab:[1030,700],flight:[1160,810],ghost:[920,675],playground:[960,690],
    moon:[1020,720],universe:[1110,750],effects:[960,660],relay:[1000,710],
    logs:[880,640],arena:[890,645],neural:[1020,710]};
  const routes={terminal:'terminal/',lab:'engineering/',flight:'night-flight/',ghost:'ghost/',playground:'playground/',
    moon:'moon-ascii/',universe:'universe/',effects:'effects/',relay:'relay/',
    logs:'logs/',arena:'prompt-injection-arena/',neural:'compare/'};
  // Only these scenes can be selected by a URL or the embedded terminal.
  const modes={
    moon:['orbit','station','walk','earth','memories','return'],
    universe:['signal','galaxy','blackhole'],
    effects:['matrix','hollywood','sleep','pet','time']
  };
  function flightPhoto(){
    try {
      const jpg=localStorage.getItem('nf_wallpaper_v1');
      return jpg?.startsWith('data:image/jpeg;base64,')?jpg:null;
    }catch{return null;}
  }
  const missions={'0203':'0203',newyear:'newyear',silent:'silent'};
  const wallpaperIds=['afterglow','borealis','blue'];
  let wallpaper=read('wallpaper','city');
  if(!wallpaperIds.includes(wallpaper)&&!(wallpaper==='flight'&&flightPhoto()))wallpaper='city';
  const glyph=key=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const path=document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',apps[key][1]); svg.append(path);
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    svg.classList.add('os-icon');svg.style.color=apps[key][2];return svg;
  };
  const entry=$('boot-os'), os=$('dk-os'), bar=el('div','os-top'), work=el('div','os-work');
  const time=el('time'), dock=el('div','os-dock'), nav=el('div','os-spaces'), tray=el('div','os-tray');
  const paper=el('canvas','os-paper');paper.hidden=true;paper.setAttribute('aria-hidden','true');
  const hero=$('top'),screen=document.body,city=hero.querySelector('.city'),welcome=hero.querySelector('.wrap');
  const icons=new Map(), windows=new Map(), pinned=new Map();
  let active=null, space='city',z=2,drag,autoTile=false,prevMenu;
  const dialogOpen=()=>document.querySelector('dialog[open]:not(#dk-os)');
  const expanded=()=>screen.classList.contains('city-open');
  function tick(){
    const now=new Date();
    time.dateTime=now.toISOString();
    time.textContent=now.toLocaleTimeString(DK.pl?'pl-PL':'en-GB',{hour:'2-digit',minute:'2-digit',hour12:false});
    time.title=now.toLocaleDateString(DK.pl?'pl-PL':'en-GB',{weekday:'long',day:'numeric',month:'long'});
  }
  function bind(key,b){
    b.dataset.app=key;b.style.setProperty('--app',apps[key][2]);b.setAttribute('aria-label',apps[key][0]);b.title=apps[key][0];
    if(!pinned.has(key))pinned.set(key,[]);
    pinned.get(key).push(b);return b;
  }
  function tile(key,cls,labels=true,icon=true){
    const b=bind(key,button('',cls,()=>launch(key,cls==='os-shortcut')));
    if(icon)b.append(glyph(key));
    if(labels)b.append(el('span','',apps[key][0]));
    return b;
  }
  const brand=button('','os-brand',()=>toggleMenu(brand));
  brand.append(el('b','','>_'),el('span','','darkOes OS'),el('span','os-menu-name',apps.menu[0]),el('span','os-caret','▾'));
  brand.setAttribute('aria-label','darkOes OS · '+apps.menu[0]);
  const menu=el('div','os-drawer');menu.hidden=true;menu.id='os-apps';
  const launchGrid=el('div','os-grid');
  function returnToMenuButton(){
    const target=prevMenu===brand||!compact()?brand:icons.get('menu');
    target.focus({preventScroll:true});
  }
  function toggleMenu(source){
    const opening=!!source&&menu.hidden;
    menu.hidden=!opening;
    for(const trigger of [brand,icons.get('menu')])trigger.setAttribute('aria-expanded',String(opening));
    relayFlight();
    if(opening){prevMenu=source;menu.scrollTop=0;launchGrid.querySelector('button').focus({preventScroll:true});}
  }
  function syncMenu(){
    for(const b of menu.querySelectorAll('button[data-app]'))b.classList.toggle('running',windows.has(b.dataset.app));
  }
  const group=el('div','os-recent');
  // Six large entries first. Everything else stays one glance below.
  const stars=el('div','os-stars');
  for(const key of ['whoami','files','flight','ghost','lab','terminal'])stars.append(tile(key,'os-star'));
  launchGrid.append(stars);
  for(const [label,keys] of [
    ['Portfolio',['about','logs','contact','classic']],
    ['Arcade',['arcade','0203','silent','newyear','moon']],
    [t('Lab & tools','Lab i narzędzia'),['playground','neural','security','arena']],
    ['GHOST',['chat','home','journal','mail']],
    [t('Beyond the city','Poza miastem'),['universe','relay','effects']],
    [t('City & system','Miasto i system'),['metro','panorama','fm','advent','settings','lock','intro']]
  ]){
    const category=el('div','os-category');
    category.append(el('h3','',label));
    for(const key of keys)category.append(tile(key,'os-app'));
    launchGrid.append(category);
  }
  const menuTop=el('div','os-drawer-head');
  const dismiss=button('×','',()=>{toggleMenu();returnToMenuButton();});
  dismiss.setAttribute('aria-label',t('Close menu','Zamknij menu'));
  const seek=tile('search','os-find',true);
  seek.querySelector('span').textContent=t('Search apps, projects and music','Szukaj aplikacji, projektów i muzyki');
  menuTop.append(seek,dismiss);
  menu.append(menuTop,group,launchGrid);
  nav.setAttribute('role','group');
  nav.setAttribute('aria-label',t('Workspaces','Pulpity'));
  for(const key of spaces){
    const tab=tile(key,'os-tab',false,false);
    tab.setAttribute('aria-label',t('Workspace','Pulpit')+' · '+apps[key][0]);
    nav.append(tab);
  }
  const currentSpace=el('span','os-current');currentSpace.setAttribute('aria-hidden','true');
  nav.append(currentSpace);
  const contact=tile('contact','os-contact',true,false);
  contact.append(' ↗');
  const find=tile('search','os-tool',false);
  find.append(el('kbd','',/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ K':'Ctrl K'));
  const language=button(DK.pl?'EN':'PL','os-language',()=>$('lang').click());
  language.setAttribute('aria-label',DK.pl?'English version':'Wersja polska');
  const mailIcon=tile('mail','os-tool',false);
  icons.set('mail',mailIcon);
  tray.append(find,contact,mailIcon,language,tile('settings','os-tool',false),tile('lock','os-tool',false),time);
  bar.append(brand,nav,tray);
  const dockKeys=['city','whoami','files','lab','arcade','ghost','terminal','fm','menu'];
  for(const key of dockKeys){
    const b=tile(key,'os-shortcut');icons.set(key,b);dock.append(b);
    if(key==='menu'){
      b.querySelector('span').textContent=t('Apps','Menu');
      b.setAttribute('aria-label',t('Apps','Menu aplikacji'));
    }
  }
  for(const b of [brand,icons.get('menu')]){
    b.setAttribute('aria-controls',menu.id);b.setAttribute('aria-expanded','false');
  }
  // The dialog is non-modal. The real skyline, seasonal controls and intro stay interactive.
  os.append(bar,work,dock,menu);
  hero.insertBefore(paper,city);
  const moreCity=tile('panorama','os-panorama',false);
  hero.append(moreCity);
  const portfolio=tile('classic','os-portfolio');
  hero.append(portfolio);
  const main=document.querySelector('body>main'), footer=document.querySelector('body>footer');
  const cityLook=document.documentElement.dataset.view==='classic'&&read('look','city')!=='desktop';
  const hasApp=key=>Object.hasOwn(apps,key);
  const activateClassic=(hash='')=>{
    if(expanded())window.DKCity?.close();
    if($('gw').classList.contains('on'))$('gwX').click();
    toggleMenu();
    for(const win of windows.values())dispose(win);
    active=null;drag=null;space='city';autoTile=false;paper.hidden=true;
    main.inert=footer.inert=welcome.inert=city.inert=false;
    screen.classList.remove('os-live','os-busy','os-wallpaper');
    $('desk-projects').hidden=true;
    if(os.open)os.close();
    if(!hash)entry.focus({preventScroll:true});
    document.dispatchEvent(new CustomEvent('dk-desktop',{detail:{live:false,space,app:null}}));
    window.dispatchEvent(new Event('resize'));
  };
  function boot(){
    if(os.open)return;
    main.inert=footer.inert=true;
    screen.classList.add('os-live');
    $('desk-projects').hidden=false;
    if($('gw').classList.contains('on'))$('gwX').click();
    if(location.hash)history.replaceState(null,'',location.pathname+location.search);
    window.scrollTo({top:0,behavior:'instant'});
    const firstVisit=document.activeElement===screen;
    os.show();
    if(firstVisit&&document.activeElement===brand)brand.blur();
    tick();applyTheme();
    window.dispatchEvent(new Event('resize'));
    window.DKGhost?.record('os-boot','Booted darkOes OS','Pierwsze uruchomienie darkOes OS');
  }
  function setTheme(next){
    const c=colors.indexOf(next.accent);
    if(c>=0)save('accent',accent=c);
    if(next.wallpaper==='city'||wallpaperIds.includes(next.wallpaper)||next.wallpaper==='flight'&&flightPhoto()){
      save('wallpaper',wallpaper=next.wallpaper);
    }
    applyTheme();
  }
  function syncSky(){
    const covered=wallpaper!=='city'||active?.box.classList.contains('maxed');
    city.inert=!!covered&&!expanded();
  }
  function applyTheme(){
    document.documentElement.style.setProperty('--os-accent',colors[accent]);
    const art=os.open&&wallpaper!=='city';
    screen.classList.toggle('os-wallpaper',art);
    paper.hidden=!art;syncSky();
    if(art){palette=Math.max(0,wallpaperIds.indexOf(wallpaper));paint();}
  }
  // Draw only at boot, on resize or when changing the wallpaper.
  function paint(){
    if(wallpaper==='flight'){
      const jpg=flightPhoto();
      if(!jpg){setTheme({wallpaper:'city'});return;}
      // Use the photograph at its native resolution, including portrait screens.
      paper.width=paper.height=1;
      paper.style.background='linear-gradient(#05081240,#05081280), center / cover url("'+jpg+'")';
      return;
    }
    paper.style.background='';
    const [,night,mid,dawn,sun,flare,hills,far,near,light]=themes[palette];
    let seed=203;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    const unit=Math.max(1,os.clientHeight/560);
    const w=paper.width=Math.round(os.clientWidth/unit), h=paper.height=Math.round(os.clientHeight/unit);
    const g=paper.getContext('2d'); if(!g)return;
    const line=(x,y,x2,y2,c)=>{g.beginPath();g.strokeStyle=c;g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();};
    const grad=(a,b,...colors)=>{
      const p=g.createLinearGradient(0,a,0,b);colors.forEach((v,i)=>p.addColorStop(i/(colors.length-1),v));return p;
    };
    const rect=(x,y,b,d,c)=>{g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),Math.ceil(b),Math.ceil(d));};
    const bay=Math.floor(h*.762),x=Math.floor(w*(w/h<1?.60:.758)), y=Math.floor(h*.405),r=Math.floor(Math.min(h*.213,w*.21));
    rect(0,0,w,h,grad(0,bay,night,mid,dawn));
    for(let i=0;i<w*.53;i++)rect(rnd()*w,rnd()*h*.43,1,1,rnd()<.18?'#f8fffe':'#ccdeff77');
    const glow=g.createRadialGradient(x,y,0,x,y,Math.max(1,r*2.35));
    glow.addColorStop(0,dawn);glow.addColorStop(1,dawn+'00');rect(0,0,w,bay,glow);
    g.save();g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.clip();
    const disk=grad(y-r,y+r,sun,dawn,flare);
    for(let i=0;i<2*r;i++)if(i<.86*r||i%11>i/r*3-2)rect(x-r,y-r+i,r*2,1,disk);
    g.restore();
    for(let i=0;i<90;i++)rect(rnd()*w,h*(.32+rnd()*.3),15+rnd()*72,1,'#ffecdb32');
    for(let layer=0;layer<3;layer++){
      let m=h*(.55+layer*.05);
      for(let i=0;i<w;i+=3){
        if(i%36===0)m=h*(.48+rnd()*.10+layer*.045);
        const yy=m+Math.sin(i*.016)*9+Math.cos(i*.034)*9+Math.max(0,1-Math.abs(x-i)/(r+1))*r*.48;
        rect(i,yy,3,bay-yy,hills); m+=(rnd()-.5)*8;
      }
    }
    for(let j=0;j<3;j++){
      for(let i=-5;i<w;){
        const bw=Math.floor(6+rnd()*17+j*4);
        const tower=(.14+rnd()*.26-j*.037)*h*(.53+.47*Math.min(1,Math.abs(i-x)/(r*1.6+1)));
        const top=bay-tower,side=j===0?hills:j===1?far:near;
        rect(i,top,bw,tower,side); rect(i+3,top-5,bw*.5,6,side);
        if(rnd()<.25){
          const a=10+rnd()*30;rect(i+5,top-a,1,a,side);rect(i+5,top-a,1,2,light);
          rect(i,top,bw,1,light+'bb');
        }
        if(j>0){
          rect(i+(i>x?0:bw-2),top,1,tower,dawn+'66');
          for(let by=top+4;by<bay;by+=5)for(let bx=i+2;bx<i+bw-3;bx+=4){
            if(rnd()<.52)rect(bx,by,2,2,rnd()>.8?light:rnd()<.45?mid:'#61e2ff65');
          }
        }
        i+=bw+Math.floor(rnd()*5);
      }
    }
    rect(0,bay,w,h-bay,grad(bay,h,far,night));rect(0,bay,w,1,dawn);
    for(let i=0;i<w*2;i++){
      const n=rnd(), xx=rnd()*w;
      rect(xx,bay+n*n*h*.25,1+rnd()*20,1,(Math.abs(xx-x)<r*rnd()?light:mid)+(n>.72?'35':'7d'));
    }
    if(grid){
      for(let i=-24;i<=24;i++)line(x+i*18,bay,x+i*160,h,colors[accent]+'28');
      for(let d=3;d<h-bay;d*=1.53)rect(0,bay+d,w,1,colors[accent]+'28');
    }
  }
  // A workspace owns its windows. Utilities follow the user when recalled from the dock.
  const compact=()=>work.clientWidth<760;
  const showing=()=>[...windows.values()].filter(w=>w.space===space&&!w.min);
  function place(win){
    const W=work.clientWidth,H=work.clientHeight;
    let x,y,w,h;
    const visible=showing(), index=visible.indexOf(win);
    const tile=autoTile&&W>=760&&visible.length>1&&index>=0;
    const full=compact()||win.max&&!tile;
    if(tile){
      const cols=Math.min(visible.length,Math.max(2,Math.min(Math.floor(W/355),Math.ceil(Math.sqrt(visible.length)))));
      const rows=Math.ceil(visible.length/cols);
      const row=Math.floor(index/cols);
      const count=Math.min(cols,visible.length-cols*row);
      w=(W-10)/count-10;h=(H-10)/rows-10;
      x=10+(index%cols)*(w+10);y=10+row*(h+10);
    }else if(full){x=y=0;w=W;h=H;}
    else if(win.snap){x=win.snap==='left'?6:W/2+3;y=6;w=W/2-9;h=H-12;}
    else{
      w=Math.min(W-12,win.w);h=Math.min(H-12,win.h);
      x=win.x=Math.max(6,Math.min(win.x,W-w-6));
      y=win.y=Math.max(6,Math.min(win.y,H-h-6));
    }
    Object.assign(win.box.style,{width:w+'px',height:h+'px',left:x+'px',top:y+'px'});
    win.box.classList.toggle('maxed',full);
    win.tile.hidden=visible.length<2;
    win.tile.setAttribute('aria-pressed',String(autoTile));
    win.maxButton.textContent=full?'❐':'□';
    win.maxButton.setAttribute('aria-label',full?t('Restore','Przywróć'):t('Maximize','Powiększ'));
  }
  function relayFlight(){
    for(const game of windows.values()){
      if(!game.frame?.contentWindow||!['flight','universe','moon','effects','relay'].includes(game.key))continue;
      const visible=!game.box.hidden&&!document.hidden&&!expanded()&&!dialogOpen()&&active===game&&menu.hidden;
      if(visible===game.rendering)continue;
      game.rendering=visible;
      game.frame.contentWindow.postMessage({type:'dk-visible',visible},location.origin);
    }
  }
  function notify(){
    document.dispatchEvent(new CustomEvent('dk-desktop',{detail:{live:os.open,space,app:active?.key||null}}));
  }
  function sync(){
    screen.classList.toggle('os-busy',!!active);
    screen.dataset.space=space;
    currentSpace.textContent=apps[space][0];
    welcome.inert=!!active||expanded();
    for(const [key,w] of windows){
      w.box.hidden=w.min||w.space!==space||(compact()&&active!==w);
      w.box.classList.toggle('front',active===w);
      if(!w.box.hidden)place(w);
    }
    syncSky();
    for(const [key,buttons] of pinned){
      const running=windows.has(key),selected=key==='city'?!active&&space==='city':key===active?.key;
      for(const b of buttons){
        b.classList.toggle('running',running);
        if(b.classList.contains('os-tab')){
          if(space===key)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
        }else if(key!=='menu'&&b.classList.contains('os-shortcut'))b.setAttribute('aria-pressed',String(selected));
      }
    }
    work.classList.toggle('tiled',autoTile&&!compact());
    group.hidden=!windows.size;
    syncMenu();relayFlight();
  }
  function focusWin(win,focus=true){
    active=win;
    if(win){win.min=false;win.box.style.zIndex=String(++z);}
    sync();
    if(focus&&win)win.box.focus({preventScroll:true});
    notify();
  }
  function recall(win){
    space=win.space;
    focusWin(win);
  }
  function dispose(win){
    if(win.key==='fm')window.DKRadio?.unmount();
    if(win.key==='settings')window.DKControls?.unmount();
    for(const child of windows.values())if(child.origin?.gallery===win)child.origin=null;
    if(win.marker)win.marker.replaceWith(win.section);
    win.recallButton.remove();
    win.box.remove();windows.delete(win.key);
  }
  function hide(win,destroy=false){
    if(destroy)dispose(win);else win.min=true;
    const origin=win.origin;
    win.origin=null;
    if(origin&&windows.get(origin.gallery.key)===origin.gallery&&!origin.gallery.min){
      recall(origin.gallery);
      if(!origin.card.hidden)origin.card.focus({preventScroll:true});
      return;
    }
    const next=showing().sort((a,b)=>b.box.style.zIndex-a.box.style.zIndex)[0];
    if(!next)space='city';
    focusWin(next||null);
    if(!next)icons.get('city').focus({preventScroll:true});
  }
  function attachFrame(win,path){
    const frame=el('iframe');win.frame=frame;
    const url=new URL(path,location.href);
    url.searchParams.set('embed','os');
    url.searchParams.set('lang',DK.pl?'pl':'en');
    frame.loading='lazy';
    frame.title=apps[win.key][0];frame.src=url.href;
    frame.addEventListener('load',()=>{
      win.rendering=null;relayFlight();
      // Internal pages remain usable as standalone sites. In the shell, keep local links in the right workspace.
      const doc=frame.contentDocument;
      if(!doc)return;
      // A voyage can continue inside a single window from rooftop to orbit and back.
      const current=new URL(doc.URL);
      win.scene=Object.keys(routes).find(key=>'/'+routes[key]===current.pathname)||win.key;
      if(win.pop&&current.origin===location.origin){
        current.searchParams.delete('embed');
        win.pop.href=current.href;
        const label=apps[win.key][0]+(win.key===win.scene?'':' · '+apps[win.scene][0]);
        win.caption.textContent=frame.title=label;
      }
      doc.addEventListener('keydown',e=>{
        if(win===active&&!doc.querySelector('dialog[open]'))switchShortcut(e);
      },true);
      doc.addEventListener('pointerdown',()=>{if(win!==active)focusWin(win,false);if(!menu.hidden)toggleMenu();},true);
      doc.addEventListener('click',e=>{
        const link=e.target.closest('a[href]');
        if(!link||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||link.hasAttribute('download'))return;
        const to=new URL(link.href,doc.baseURI);
        if(to.origin!==location.origin&&to.origin!=='https://darkoes.github.io'){
          link.target='_blank';link.rel='noopener';return;
        }
        if(to.pathname==='/'){
          e.preventDefault();
          launch(to.searchParams.get('boot')||({'#projects':'files','#contact':'whoami','#lab':'security','#playground-ai':'lab'}[to.hash]||'city'));
          return;
        }
        const target=Object.keys(routes).find(key=>'/'+routes[key]===to.pathname);
        if(target&&target!==win.key&&[...to.searchParams.keys()].every(k=>k==='lang')){
          e.preventDefault();launch(target,false,null,to.hash);
        }else if(!target&&link.target!=='_blank'){
          link.target='_blank';link.rel='noopener';
        }
      });
      if(win.key!=='terminal')doc.addEventListener('keydown',e=>{
        if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
          e.preventDefault();window.DKLauncher?.open();
        }else if(e.key==='Escape'&&win.scene!=='flight'&&!e.defaultPrevented&&!doc.querySelector('dialog[open]')){
          e.preventDefault();hide(win);
        }
      });
    });
    frame.onfocus=()=>{if(!win.box.hidden&&active!==win)focusWin(win,false);};
    win.body.append(frame);
  }
  function spawn(key,path){
    const [w,h]=sizes[key],n=showing().length;
    const box=el('div','os-win'),head=el('div','os-head'),body=el('div','os-body');
    const win={key,w,h,body,box,space,path,max:key==='flight'||key==='universe'||key==='effects',
      x:(work.clientWidth-w)*(spaces.includes(key)||key==='whoami'||key==='contact'?.5:.23)+n*32,
      y:(work.clientHeight-h)*.41+n*22};
    windows.set(key,win);
    win.recallButton=button('','os-recall',()=>{toggleMenu();recall(win);});
    win.recallButton.append(glyph(key),el('span','',apps[key][0]));
    group.append(win.recallButton);
    box.tabIndex=-1;box.dataset.window=key;box.style.setProperty('--app',apps[key][2]);
    box.setAttribute('role','group');box.setAttribute('aria-label',apps[key][0]);
    const control=(symbol,cls,label,run)=>{
      const b=button(symbol,cls,run);b.title=label;b.setAttribute('aria-label',label);return b;
    };
    win.tile=control('◫','os-tile',t('Tile windows','Ułóż okna obok siebie'),()=>{
      autoTile=!autoTile;for(const w of showing()){w.max=false;w.snap=null;}sync();
      document.dispatchEvent(new Event('dk-window-move'));
    });
    const mini=control('−','',t('Minimize','Minimalizuj'),()=>hide(win));
    win.maxButton=control('□','os-max',t('Maximize','Powiększ'),()=>{
      win.max=!win.box.classList.contains('maxed');win.snap=null;autoTile=false;sync();
      document.dispatchEvent(new Event('dk-window-move'));
    });
    const close=control('×','os-close',t('Close','Zamknij'),()=>hide(win,true));
    win.caption=el('b','',apps[key][0]);
    head.append(glyph(key),win.caption);
    if(path&&key!=='terminal'){
      const pop=el('a','os-external','↗');win.pop=pop;pop.href=path;pop.target='_blank';pop.rel='noopener';
      pop.title=t('Open in a new tab','Otwórz w nowej karcie');pop.setAttribute('aria-label',pop.title);head.append(pop);
    }
    head.append(win.tile,mini,win.maxButton,close);box.append(head);
    if(key==='ghost'){
      const tools=el('div','os-ghost-tools');
      for(const id of ['chat','home','journal'])tools.append(button(apps[id][0],'',()=>launch(id)));
      box.append(tools);
    }
    box.append(body);work.append(box);
    box.onpointerdown=box.onfocusin=()=>{if(win!==active)focusWin(win,false);};
    head.ondblclick=e=>{if(!compact()&&!e.target.closest('button,a'))win.maxButton.click();};
    head.onpointerdown=e=>{
      if(compact()||win.max||e.button!==0||e.target.closest('button,a'))return;
      if(win.snap||autoTile){
        const r=box.getBoundingClientRect(),area=work.getBoundingClientRect();
        win.x=e.clientX-area.x-Math.min((e.clientX-r.left),win.w-90);
        win.y=r.top-area.top;win.snap=null;autoTile=false;sync();
      }
      drag={x:e.clientX-win.x,y:e.clientY-win.y,id:e.pointerId};
      head.setPointerCapture(e.pointerId);
    };
    head.onpointermove=e=>{
      if(drag?.id!==e.pointerId||!head.hasPointerCapture(e.pointerId))return;
      win.x=e.clientX-drag.x;win.y=e.clientY-drag.y;place(win);
      drag.snap=e.clientX<22?'left':e.clientX>innerWidth-22?'right':null;
      work.dataset.snap=drag.snap||'';
      document.dispatchEvent(new Event('dk-window-move'));
    };
    head.onpointerup=()=>{if(drag?.snap){win.snap=drag.snap;place(win);}};
    head.onlostpointercapture=()=>{drag=null;delete work.dataset.snap;document.dispatchEvent(new Event('dk-window-move'));};
    focusWin(win);
    if(key==='files'||key==='arcade'){
      win.filter=window.DKGallery(body,key,(id,card,hash)=>launch(id,false,{gallery:win,card},hash));
    }
    if(key==='settings')window.DKControls?.mount(body);
    if(key==='fm')window.DKRadio?.mount(body);
    if(key==='mail')inbox(body);
    if(key==='contact')showContact(body);
    if(key==='about'||key==='whoami'){
      // Reuse the live sections, including the original WHOAMI canvas. No clone or duplicate IDs.
      win.marker=document.createComment('portfolio '+key);
      win.section=$(key==='whoami'?'contact':key);win.section.replaceWith(win.marker);body.append(win.section);
    }
    if(path)attachFrame(win,path);
    if(spaces.includes(key))window.DKGhost?.record('os.'+key,
      {title:'darkOes OS',body:'Visited '+apps[key][0]+'.'},
      {title:'darkOes OS',body:'Odwiedzony pulpit · '+apps[key][0]+'.'});
    return win;
  }
  function launch(key='city',toggle=false,origin=null,hash='',mode=null){
    if(!hasApp(key))return;
    if(key==='menu'){toggleMenu(icons.get('menu'));return;}
    if(!menu.hidden){toggleMenu();returnToMenuButton();}
    if(expanded())window.DKCity?.close();
    if(key==='metro'){save('look','city');location.href='./?look=city&boot=city';return;}
    if(key==='classic'){
      save('classic',true);activateClassic();return;
    }
    if(key==='advent')return window.DKAdvent?.open();
    if(key==='home')return window.DKGhost?.openHome();
    if(key==='journal')return window.DKGhost?.openJournal();
    if(key==='lock')return window.DKLock?.open();
    if(key==='search')return window.DKLauncher?.open();
    if(key==='intro')return window.DKArrival?.play();
    if(key==='chat'){
      if(!$('gw').classList.contains('on'))$('gwB').click();
      return;
    }
    if(key==='panorama'){
      if(os.open){city.inert=false;launch('city');}
      return window.DKCity?.open();
    }
    // From the classic page, apps open in whichever system the visitor uses.
    if(!os.open&&cityLook){location.href='./?boot='+key;return;}
    if(!os.open)boot();
    if(key==='city'){
      for(const w of windows.values())if(w.space==='city')w.min=true;
      const restore=!!active||menu.contains(document.activeElement);
      space='city';focusWin(null);
      if(restore)icons.get('city').focus({preventScroll:true});
      return;
    }
    const mission=Object.hasOwn(missions,key)?key:null,security=key==='security';
    if(mission)key='flight';
    if(security)key='files';
    if(!Object.hasOwn(sizes,key))return;
    let win=windows.get(key);
    if(win===active&&toggle)return hide(win);
    const anchor=typeof hash==='string'&&hash.startsWith('#')?hash:'';
    const scene=Object.hasOwn(modes,key)&&modes[key].includes(mode)?'?mode='+mode:'';
    const path=mission?routes.flight+'?story='+mission:routes[key]&&routes[key]+scene+anchor;
    if(win&&mode!==null&&Object.hasOwn(modes,key)){
      // Explicit commands start a fresh scene. Menu clicks just recall the window.
      dispose(win);win=null;
    }
    if(key==='flight'&&win&&path!==win.path&&(mission||origin)){
      const prompt=mission?t('Leave the current flight and open this mission?','Opuścić obecny lot i otworzyć misję?'):
        t('Leave the current mission and open the Night Flight menu?','Opuścić obecną misję i otworzyć menu Night Flight?');
      if(!window.confirm(prompt))return;
      dispose(win);win=null;
    }
    if(spaces.includes(key))space=key;
    if(win){
      if(anchor&&win.frame){
        // Change just the fragment. Keep a running experiment and the OS language.
        const url=new URL(win.frame.src);url.hash=anchor;
        if(win.frame.contentDocument?.URL?.startsWith(location.origin+'/')){
          win.frame.contentWindow.location.hash=anchor;
        }else win.frame.src=url.href;
        win.path=path;
        if(win.pop)win.pop.href=path;
      }
      win.space=space;focusWin(win);
    }else win=spawn(key,path);
    win.origin=origin;
    if(security){win.filter('security');win.security=true;}
    else if(key==='files'&&win.security){win.filter('');win.security=false;}
  }
  function showWeather(value){
    if(!window.DKCity?.setWeather?.(value))return;
    if(wallpaper!=='city')setTheme({wallpaper:'city'});
    document.dispatchEvent(new Event('dk-theme-change'));
    launch('city');
  }
  window.addEventListener('message',e=>{
    if(!os.open||e.origin!==location.origin||!e.source)return;
    const {type,app,mode,value}=e.data||{};
    if(type==='dk-open'||type==='dk-weather'){
      const term=windows.get('terminal')?.frame;
      if(!term||e.source!==term.contentWindow)return;
      if(type==='dk-open'&&typeof app==='string')launch(app,false,null,'',typeof mode==='string'?mode:null);
      if(type==='dk-weather')showWeather(value);
      return;
    }
    const caller=[...windows.values()].find(w=>w.frame?.contentWindow===e.source);
    if(!caller||!['flight','moon','universe','relay','effects'].includes(caller.key))return;
    if(type==='dk-wallpaper'&&caller.scene==='flight'&&flightPhoto()){
      setTheme({wallpaper:'flight'});
      document.dispatchEvent(new Event('dk-theme-change'));
    }
    if(type==='dk-home'||type==='dk-resume'){
      dispose(caller);
      launch(type==='dk-home'?'city':'terminal');
    }
  });
  DK.onResize(()=>{
    if(os.open&&!expanded()){
      if(!paper.hidden)paint();
      sync();document.dispatchEvent(new Event('dk-window-move'));
    }
  });
  window.addEventListener('pagehide',()=>{if(os.open)window.DKRadio?.stop();});
  document.addEventListener('visibilitychange',relayFlight);
  new MutationObserver(relayFlight).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  new MutationObserver(()=>{if(os.open)syncSky();relayFlight();})
    .observe(screen,{attributes:true,attributeFilter:['class']});
  function showContact(root){
    const panel=el('div','os-reach');
    panel.append(el('strong','','darkOes.exe'),el('p','',t('Where would you like to connect?','Gdzie chcesz się odezwać?')));
    const channels=$('contact').querySelectorAll('.cta a');
    for(const source of channels){
      const professional=source.href.includes('linkedin.com');
      const link=el('a','os-channel');
      link.href=source.href;link.target='_blank';link.rel='noopener';
      link.append(glyph(professional?'contact':'about'),el('b','',professional?'LinkedIn':'GitHub'),
        el('span','',professional?t('Work and collaborations','Praca i współpraca'):t('Code and discussions','Kod i dyskusje')),el('i','','↗'));
      panel.append(link);
    }
    const profile=button('','os-profile',()=>launch('whoami'));
    profile.append(glyph('whoami'),el('b','','WHOAMI'));
    profile.append(el('span','',t('About me','O mnie')+' →'));
    panel.append(profile);root.append(panel);
  }
  const opened=read('read',[]), seen=new Set(Array.isArray(opened)?opened:[]);
  function messages(){
    return [...(window.DKGhost?.mail()||[]),
      {id:'os.sky',title:t('Look for the amber windows','Szukaj bursztynowych okien'),
       body:t('Watch the train pass. See the tiny silhouettes behind the glass? Pick a window and listen.'+(DK.festive()?' Three parcels are waiting among the rooftops, too.':''),
       'Poczekaj, aż przejedzie pociąg. Widzisz małe sylwetki za szybami? Kliknij w okno i posłuchaj.'+(DK.festive()?' Wśród dachów czekają też trzy paczki.':'')),app:'city'},
      ...(DK.festive()?[{id:'os.ny',title:t('A seat at midnight','Miejsce o północy'),
       body:t('I saved you a seat above the river. Take the New Year route or watch the lights with me. Tap the sky during the show to add your star.',
       'Zająłem ci miejsce nad rzeką. Poleć sylwestrową trasą albo obejrzyj ze mną pokaz. Dotknij nieba w trakcie pokazu, żeby dodać swoją gwiazdę.'),app:'newyear'}]:[])];
  }
  function badge(){
    const n=messages().filter(m=>!seen.has(m.id)).length;
    icons.get('mail').dataset.count=n?String(n):'';
    icons.get('mail').title=apps.mail[0]+(n?' · '+n+' '+t('unread','nieprzeczytane'):'');
    icons.get('mail').setAttribute('aria-label',icons.get('mail').title);
  }
  function inbox(root){
    const list=el('div','os-letters');
    function show(){
      const rows=messages();
      list.replaceChildren(el('strong','',t('Inbox','Odebrane')+' / '+rows.length));
      for(const m of rows){
        const row=button('','os-row',()=>display(m,row));
        row.classList.toggle('unread',!seen.has(m.id));
        row.append(el('small','','GHOST'),el('b','',m.title),el('span','',m.date?new Date(m.date).toLocaleDateString(DK.pl?'pl-PL':'en-GB',{day:'2-digit',month:'2-digit'}):'↗'));
        list.append(row);
      }
      root.replaceChildren(list);
    }
    function display(m,row){
      const letter=el('div','os-letter'),back=button('← '+t('Inbox','Odebrane'),'',()=>{show();list.children[rowIndex]?.focus();});
      const rowIndex=[...list.children].indexOf(row);
      const mark=button('','',()=>update(!seen.has(m.id)));
      function update(read){
        if(read)seen.add(m.id);else seen.delete(m.id);
        save('read',[...seen].slice(-150));badge();
        mark.textContent=read?t('Mark unread','Oznacz jako nieprzeczytane'):t('Mark as read','Oznacz jako przeczytane');
      }
      update(true);
      const action=m.app||(m.id==='flight.0203'?'city':m.id==='flight.silent'?'advent':'home');
      letter.append(back,el('small','','GHOST  →  '+t('You','Ty')),el('strong','',m.title),el('p','',m.body),
        button(apps[action][0]+' ↗','os-call',()=>launch(action)),mark);
      root.replaceChildren(letter);back.focus();
    }
    show();
  }
  document.addEventListener('dk-ghost-update',()=>{
    badge();const open=windows.get('mail')?.body;
    if(open?.querySelector('.os-letters'))inbox(open);
  });
  badge();
  // Swiping on the dock or empty sky never steals gestures from embedded apps.
  const stepSpace=direction=>{
    launch(spaces[(spaces.indexOf(space)+direction+spaces.length)%spaces.length]);
  };
  for(const surface of [dock,city,work]){
    let start=null;
    surface.addEventListener('touchstart',e=>{
      start=null;
      if(!os.open||expanded()||e.touches.length!==1||surface===work&&!e.target.closest('.os-head'))return;
      start=e.touches[0];
    },{passive:true});
    surface.addEventListener('touchend',e=>{
      if(!start||e.touches.length)return;
      const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
      start=null;
      if(Math.abs(dx)>64&&Math.abs(dx)>Math.abs(dy)*1.8){
        if(e.cancelable)e.preventDefault();
        stepSpace(dx<0?1:-1);
      }
    },{passive:false});
  }
  function switchShortcut(e){
    if(!e.ctrlKey||!e.altKey||e.shiftKey||e.metaKey||e.isComposing||e.defaultPrevented||
       !['ArrowRight','ArrowLeft'].includes(e.key)||!os.open||dialogOpen()||expanded()||$('gw').classList.contains('on'))return;
    e.preventDefault();e.stopPropagation?.();
    if(!e.repeat)stepSpace(e.key==='ArrowRight'?1:-1);
  }
  document.addEventListener('keydown',e=>{
    if(!os.open||dialogOpen()||expanded()||e.defaultPrevented||$('gw').classList.contains('on'))return;
    switchShortcut(e);
    if(e.key!=='Escape'||e.repeat)return;
    if(!menu.hidden){e.preventDefault();toggleMenu();returnToMenuButton();return;}
    if(active?.filter?.back?.()){e.preventDefault();return;}
    if(active){e.preventDefault();hide(active);}
  });
  document.addEventListener('pointerdown',e=>{
    if(!menu.hidden&&!menu.contains(e.target)&&!brand.contains(e.target)&&!icons.get('menu').contains(e.target))toggleMenu();
  });
  document.addEventListener('focusin',e=>{
    if(!menu.hidden&&!menu.contains(e.target)&&!brand.contains(e.target)&&!icons.get('menu').contains(e.target))toggleMenu();
  });
  // Classic anchors still work as bookmarks and as a JavaScript-free portfolio.
  const syncHash=()=>{
    if(!location.hash||!$(location.hash.slice(1))||!os.open)return;
    const id=location.hash.slice(1);
    activateClassic(id);$(id).scrollIntoView();
  };
  window.addEventListener('hashchange',syncHash);
  function explain(id){
    if(!Object.hasOwn(window.DKProjectGuide||{},id))return;
    launch('files');windows.get('files').filter.explain(id);
  }
  window.DKOS=Object.freeze({open:launch,close:()=>launch('classic'),setTheme,explain,
    get photo(){return flightPhoto();},
    get theme(){return {accent:colors[accent],wallpaper};},
    get space(){return space;},get active(){return active?.key||null;}
  });
  entry.hidden=false;
  entry.onclick=()=>{save('classic',false);launch('city');};
  $('desk-projects').onclick=()=>launch('files');
  for(const [id,key] of [['silent-link','silent'],['ad-silent',DK.festive()?'silent':'0203'],['moon-link','moon'],
    ['pick-ghost','ghost'],['pick-flight','flight']]){
    $(id).addEventListener('click',e=>{
      if(!os.open||e.button||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
      e.preventDefault();launch(key);
    });
  }
  $('run-ghost').addEventListener('click',e=>{
    if(!os.open)return;
    e.stopImmediatePropagation();e.preventDefault();launch('ghost');
  },true);
  const advent=$('open-advent');
  if(window.DKAdvent){advent.hidden=false;advent.onclick=()=>launch('advent');}
  const link=new URL(location.href),target=link.searchParams.get('boot');
  const mode=link.searchParams.get('mode'), weather=link.searchParams.get('weather');
  const project=target==='files'&&link.searchParams.get('project');
  const requested=target&&hasApp(target);
  if(requested){
    link.searchParams.delete('boot');link.searchParams.delete('look');
    link.searchParams.delete('mode');link.searchParams.delete('weather');
    if(project)link.searchParams.delete('project');
    try{history.replaceState(history.state,'',link);}catch{}
  }
  const classic=target==='classic'||(!requested&&(!!location.hash||read('classic',false)===true));
  if(!classic)boot();
  tick();setInterval(()=>{if(os.open)tick();},15000);
  document.addEventListener('DOMContentLoaded',()=>{
    if(project&&Object.hasOwn(window.DKProjectGuide||{},project))explain(project);
    else if(!classic){
      launch(requested?target:'city',false,null,'',mode);
      if(target==='city'&&weather)showWeather(weather);
      if(!requested)window.DKArrival?.start();
    }
  },{once:true});
})();
