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
    city:['ASCII City','M2 21V10h5v11m0 0V4h8v17m0 0V8h7v13zM10 8h2m-2 4h2m-2 4h2M4 13v2m14-3v2','#7dfaff'],
    lab:['AI Lab','M9 3h6M10 3v7L3 20h18l-7-10V3M7 14h10','#b7ff86'],
    home:[t('GHOST’s flat','Dom GHOST'),'M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3zM9 9v3m6-3v3','#f9f0ff'],
    journal:[t('Journal','Dziennik'),'M5 3h15v18H5zM3 7h4m-4 5h4m-4 5h4m4-9h5m-5 4h4','#ffcb84'],
    advent:[t('Advent','Adwent'),'M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8C-1 8 8-5 12 8c13 0 4-13 0 0Z','#f594a6'],
    flight:['Night Flight','M2 20 12 3l10 17-10-5zM12 4v11','#91f3ff'],
    '0203':['PROJECT 02:03','M12 3a9 9 0 1 0 .1 0M12 7v5l4 2','#ffc583'],
    newyear:['Midnight Circuit','M12 2v5m0 10v5M2 12h5m10 0h5M5 5l4 4m6 6 4 4M5 19l4-4m6-6 4-4','#fdadd0']
  };
  const sizes={files:[580,452],terminal:[642,440],fm:[478,510],mail:[550,442],settings:[394,403]};
  const glyph=key=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const path=document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',apps[key][1]); svg.append(path);
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    svg.classList.add('os-icon');svg.style.color=apps[key][2];return svg;
  };
  const entry=$('boot-os'), os=$('dk-os'), bar=el('div','os-top'), work=el('div','os-work');
  const time=el('time'), dock=el('div','os-dock'), shortcuts=el('div','os-shortcuts');
  const paper=el('canvas','os-paper');paper.setAttribute('aria-hidden','true');
  const shut=button(t('Exit','Wyjdź')+' ×','os-exit',shutdown);
  const brand=button('>_ darkOes OS','os-brand',()=>{
    for(const win of windows.values())win.min=true;
    focusWin(null);icons.get('city').focus();
  });
  brand.title=t('Show desktop','Pokaż pulpit');
  brand.setAttribute('aria-label','darkOes OS · '+brand.title);
  bar.append(brand,el('span','os-version','03 / NIGHT CITY'),time,shut);
  work.append(shortcuts);os.append(paper,bar,work,dock);
  const windows=new Map(), icons=new Map();
  let active=null, z=2, timer, drag;
  function tick(){
    const now=new Date();
    time.dateTime=now.toISOString();
    time.textContent=now.toLocaleString(DK.pl?'pl-PL':'en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hour12:false});
  }
  for(const key of [...Object.keys(sizes),'city','lab','home','journal','advent']){
    const b=button('','os-shortcut',()=>launch(key,true));
    b.append(glyph(key),el('span','',apps[key][0]));b.title=apps[key][0];
    b.dataset.app=key;b.setAttribute('aria-label',apps[key][0]);
    (sizes[key]?dock:shortcuts).append(b);
    icons.set(key,b);
  }
  function applyTheme(){
    os.style.setProperty('--os-accent',colors[accent]);
    if(os.open)paint();
  }
  // Draw only at boot, on resize or when changing the wallpaper.
  function paint(){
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
  const compact=()=>work.clientWidth<=630;
  function place(win){
    const W=work.clientWidth,H=work.clientHeight;
    const full=compact()||win.max;
    const w=Math.min(W-12,win.w), h=Math.min(H-12,win.h);
    win.x=Math.max(6,Math.min(win.x,W-w-6));
    win.y=Math.max(6,Math.min(win.y,H-h-6));
    Object.assign(win.box.style,{width:(full?W:w)+'px',height:(full?H:h)+'px',
      left:(full?0:win.x)+'px',top:(full?0:win.y)+'px'});
    win.box.classList.toggle('maxed',full);
  }
  function focusWin(win,focus=true){
    active=win;
    if(win){win.min=false;win.box.style.zIndex=String(++z);}
    for(const [key,w] of windows){
      w.box.hidden=w.min||(compact()&&win!==w);
      w.box.classList.toggle('front',win===w);
      icons.get(key).classList.toggle('running',true);
      icons.get(key).setAttribute('aria-pressed',String(win===w));
    }
    shortcuts.inert=compact()&&!!win;
    if(focus && win)win.box.focus({preventScroll:true});
  }
  function hide(win,destroy=false){
    if(destroy){
      if(win.key==='fm')window.DKRadio?.unmount();
      win.box.remove();windows.delete(win.key);
      icons.get(win.key).classList.remove('running');icons.get(win.key).removeAttribute('aria-pressed');
    }else win.min=true;
    const next=[...windows.values()].filter(w=>!w.min).sort((a,b)=>b.box.style.zIndex-a.box.style.zIndex)[0];
    focusWin(next); if(!next)icons.get(win.key).focus();
  }
  function spawn(key){
    const [w,h]=sizes[key];
    const box=el('div','os-win'), head=el('div','os-head'), body=el('div','os-body');
    const win={key,w,h,box,body,x:Math.max(114,work.clientWidth*.124)+windows.size*32,
      y:Math.max(8,(work.clientHeight-h)*.39)+windows.size*22};
    windows.set(key,win);
    box.tabIndex=-1;box.dataset.window=key;
    box.setAttribute('role','group');box.setAttribute('aria-label',apps[key][0]);
    const minimize=button('−','',()=>hide(win));
    const max=button('□','os-max',()=>{
      win.max=!win.max;place(win);max.textContent=win.max?'❐':'□';
      max.setAttribute('aria-label',win.max?t('Restore','Przywróć'):t('Maximize','Powiększ'));
    });
    const close=button('×','os-close',()=>hide(win,true));
    [minimize,max,close].forEach((b,i)=>b.setAttribute('aria-label',[t('Minimize','Minimalizuj'),t('Maximize','Powiększ'),t('Close','Zamknij')][i]));
    head.append(glyph(key),el('b','',apps[key][0]),minimize,max,close);
    box.append(head,body);work.append(box);
    box.onpointerdown=box.onfocusin=()=>{if(win!==active)focusWin(win,false);};
    head.ondblclick=e=>{if(!compact()&&!e.target.closest('button'))max.click();};
    head.onpointerdown=e=>{
      if(compact()||win.max||e.button!==0||e.target.closest('button'))return;
      drag={x:e.clientX-win.x,y:e.clientY-win.y,id:e.pointerId};
      head.setPointerCapture(e.pointerId);
    };
    head.onpointermove=e=>{
      if(drag?.id!==e.pointerId||!head.hasPointerCapture(e.pointerId))return;
      win.x=e.clientX-drag.x;win.y=e.clientY-drag.y;place(win);
    };
    head.onlostpointercapture=()=>{drag=null;};
    place(win);focusWin(win);
    if(key==='files')files(body);
    if(key==='settings')settings(body);
    if(key==='fm')window.DKRadio?.mount(body);
    if(key==='mail')inbox(body);
    if(key==='terminal'){
      const term=el('iframe');term.title='Terminal';term.src='terminal/?embed=os';body.append(term);
    }
  }
  function shutdown(){
    clearInterval(timer);window.DKRadio?.stop();
    for(const win of windows.values()){
      if(win.key==='fm')window.DKRadio?.unmount();
      win.box.remove();icons.get(win.key).classList.remove('running');icons.get(win.key).removeAttribute('aria-pressed');
    }
    windows.clear();active=null;drag=null;shortcuts.inert=false;
    if(os.open)os.close();
    paper.width=paper.height=1;
  }
  function launch(key='files',toggle=false){
    if(!Object.hasOwn(apps,key))return;
    if(!Object.hasOwn(sizes,key)){
      if(os.open)shutdown();
      if(key==='city')return window.DKCity?.open();
      if(key==='journal')return window.DKGhost?.openJournal();
      if(key==='home')return window.DKGhost?.openHome();
      if(key==='advent')return window.DKAdvent?.open();
      location.href={lab:'engineering/',flight:'night-flight/','0203':'night-flight/?story=0203',newyear:'night-flight/?story=newyear'}[key];
      return;
    }
    if(!os.open){
      window.DKCity?.close();os.showModal();tick();timer=setInterval(tick,15000);applyTheme();
      window.DKGhost?.record('os-boot','Booted darkOes OS','Pierwsze uruchomienie darkOes OS');
    }
    const win=windows.get(key);
    if(!win)return spawn(key);
    if(toggle&&active===win)return hide(win);
    focusWin(win);
  }
  os.oncancel=e=>{e.preventDefault();if(active)hide(active,true);else shutdown();};
  window.addEventListener('pagehide',()=>{if(os.open)shutdown();});
  window.addEventListener('message',e=>{
    const term=windows.get('terminal')?.body.querySelector('iframe');
    if(!os.open||e.origin!==location.origin||!term||e.source!==term.contentWindow||e.data?.type!=='dk-open')return;
    if(typeof e.data.app==='string')launch(e.data.app);
  });
  DK.onResize(()=>{
    if(os.open){paint();windows.forEach(place);focusWin(active,false);}
  });
  // Catalogue entries are explicit links, never derived from a repository or a user path.
  function files(root){
    const projects=[
      ['lab','AI Engineering Lab','AI','engineering/','GHOST · 819K'],
      ['flight','Night Flight','City','night-flight/','WebGL'],
      ['newyear',t('Midnight Circuit','O północy'),'City','night-flight/?story=newyear','31.12'],
      ['0203','PROJECT 02:03','City','night-flight/?story=0203','0+2=1'],
      ['advent','Silent Night','City','night-flight/?story=silent','24.12'],
      ['home','GHOST','AI','ghost/','GPT'],
      ['city','Moon ASCII','City','moon-ascii/','ASCII'],
      ['lab','AI Playground','AI','playground/','5 demos'],
      ['terminal','Prompt Injection Arena','Web','prompt-injection-arena/','Arena'],
      ['journal','Engineering logs','Web','logs/','Notes']
    ];
    const tools=el('div','os-tools'),search=el('input'),filters=el('div','os-filters'),list=el('div','os-list');
    const count=el('span','os-count');count.setAttribute('role','status');
    tools.append(el('strong','',t('/public','/public')),search,count);
    search.type='search';search.placeholder=t('Find a project','Znajdź projekt');search.setAttribute('aria-label',search.placeholder);
    root.append(tools,filters,list);
    let category='';
    function render(){
      const term=search.value.trim().toLowerCase();
      list.replaceChildren();
      for(const [key,name,cat,href,kind] of projects){
        if(category&&category!==cat||!(name+' '+kind+' '+cat).toLowerCase().includes(term))continue;
        const row=el('a','os-row');
        row.href=href;row.append(glyph(key),el('b','',name),el('small','',kind),el('span','','↗'));list.append(row);
      }
      count.textContent=list.childElementCount+' / '+projects.length;
      if(!list.childElementCount)list.append(el('p','os-empty',t('No matching projects.','Brak pasujących projektów.')));
    }
    for(const cat of ['','AI','City','Web']){
      const item=button(cat==='City'?t('City','Miasto'):cat||t('All','Wszystkie'),'',()=>{
        category=cat;for(const b of filters.children)b.setAttribute('aria-pressed',String(b===item));
        render();
      });
      item.setAttribute('aria-pressed',String(!cat));filters.append(item);
    }
    search.oninput=render;render();
  }
  const opened=read('read',[]), seen=new Set(Array.isArray(opened)?opened:[]);
  function messages(){
    return [...(window.DKGhost?.mail()||[]),
      {id:'os.sky',title:t('Look for the amber windows','Szukaj bursztynowych okien'),
       body:t('Watch the train pass. See the tiny silhouettes behind the glass? Pick a window and listen. Three parcels are waiting among the rooftops, too.',
       'Poczekaj, aż przejedzie pociąg. Widzisz małe sylwetki za szybami? Kliknij w okno i posłuchaj. Wśród dachów czekają też trzy paczki.'),app:'city'},
      {id:'os.ny',title:t('A seat at midnight','Miejsce o północy'),
       body:t('I saved you a seat above the river. Take the New Year route or watch the lights with me. Tap the sky during the show to add your star.',
       'Zająłem ci miejsce nad rzeką. Poleć sylwestrową trasą albo obejrzyj ze mną pokaz. Dotknij nieba w trakcie pokazu, żeby dodać swoją gwiazdę.'),app:'newyear'}];
  }
  function badge(){
    const n=messages().filter(m=>!seen.has(m.id)).length;
    icons.get('mail').dataset.count=n?String(n):'';
    icons.get('mail').title=apps.mail[0]+(n?' · '+n+' '+t('unread','nieprzeczytane'):'');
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
  function settings(root){
    const panel=el('div','os-prefs');root.append(panel);
    const group=(label,items,index,set,cls)=>{
      const row=el('div',cls);panel.append(el('strong','',label),row);
      items.forEach((value,i)=>{
        const b=button(value,'',()=>{
          set(i);for(const item of row.children)item.setAttribute('aria-pressed',String(b===item));applyTheme();
        });
        b.setAttribute('aria-pressed',String(i===index));
        if(cls==='os-swatches'){b.style.setProperty('--swatch',value);b.setAttribute('aria-label',value);}
        else b.style.setProperty('--thumb','linear-gradient(160deg,'+themes[i].slice(1,4).join(',')+')');
        row.append(b);
      });
    };
    group(t('Wallpaper','Tapeta'),themes.map(m=>m[0]),palette,i=>save('theme',palette=i),'os-themes');
    group(t('Accent','Kolor akcentu'),colors,accent,i=>save('accent',accent=i),'os-swatches');
    const label=el('label'),check=el('input');check.type='checkbox';check.checked=grid;
    check.onchange=()=>{save('grid',grid=check.checked);paint();};
    label.append(check,t('Perspective grid','Siatka perspektywy'));panel.append(label);
    panel.append(el('small','',t('Desktop preferences are saved in this browser.','Ustawienia pulpitu zapisują się w tej przeglądarce.')));
  }
  document.addEventListener('dk-ghost-update',()=>{
    badge();const open=windows.get('mail')?.body;
    if(open?.querySelector('.os-letters'))inbox(open);
  });
  badge();
  window.DKOS=Object.freeze({open:launch,close:shutdown});
  entry.hidden=false;entry.onclick=()=>launch();
  const advent=$('open-advent');
  if(window.DKAdvent){advent.hidden=false;advent.onclick=()=>launch('advent');}
  const link=new URL(location.href),target=link.searchParams.get('boot');
  if(target&&Object.hasOwn(apps,target)){
    link.searchParams.delete('boot');
    try{history.replaceState(history.state,'',link);}catch{}
    launch(target);
  }
})();
