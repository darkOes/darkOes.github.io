// Lit apartments follow the same projection as the canvas, including on resize.
(() => {
  const view=window.DKCity,city=document.querySelector('.city');
  if(!view||!city)return;
  const t=(en,pl)=>DK.pl?pl:en;
  const stories=[
    [46,'Last train','Ostatni pociąg',
      'The conductor punches one extra ticket every night. She slips it under the door of room 46. Tonight a small paper train rolls back out, stamped with tomorrow’s date.',
      'Co noc konduktorka kasuje jeden bilet więcej. Wsuwa go pod drzwi numer 46. Dziś spod drzwi wyjechał papierowy pociąg. Na dachu ma jutrzejszą datę.'],
    [7,'The third cup','Trzeci kubek',
      'Two people live here, but the kettle whistles three times. On the windowsill, steam from a third cup briefly draws a face on the glass. It winks at you.',
      'Mieszkają tu dwie osoby, ale czajnik gwiżdże trzy razy. Para z trzeciego kubka na parapecie rysuje na szybie twarz. Ktoś puszcza do ciebie oko.'],
    [12,'A quiet frequency','Cicha częstotliwość',
      'Mika repairs old radios. Between two tracks on Skyline FM she hears her father tuning a guitar. He always missed the same string. She reaches for her own and plays it for him.',
      'Mika naprawia stare radia. Pomiędzy utworami Skyline FM słyszy, jak tata stroi gitarę. Zawsze pomijał tę samą strunę. Mika sięga po swoją i dogrywa mu brakujący dźwięk.'],
    [19,'Fifty metres of winter','Pięćdziesiąt metrów zimy',
      'From this floor you can see where the snow ends. A child in a yellow coat keeps moving the line with a broom, one balcony at a time.',
      'Z tego piętra widać, gdzie kończy się śnieg. Dziecko w żółtym płaszczu przesuwa tę granicę miotłą. Balkon po balkonie.'],
    [11,'Night shift','Nocna zmiana',
      'Every night at one, the lift goes to a floor with no button. A sleepy cat steps out. Copper dust glitters in its fur, the same shade as the moon.',
      'Co noc o pierwszej winda jedzie na piętro, którego nie ma na przyciskach. Wysiada z niej zaspany kot. W sierści błyszczy miedziany pył w kolorze księżyca.'],
    [66,'Borrowed sky','Pożyczone niebo',
      'The painter downstairs hasn’t seen the stars in years. Someone on the roof has put a mirror on a string. Tonight the whole sky fits inside her teacup.',
      'Malarka z parteru od lat nie widziała gwiazd. Ktoś na dachu spuścił lusterko na sznurku. Dziś całe niebo zmieściło się w jej filiżance.']
  ];
  const layer=document.createElement('div'),dialog=document.createElement('dialog');
  layer.className='lit-windows';city.append(layer);
  dialog.id='sky-story';dialog.setAttribute('aria-labelledby','sky-caption');
  dialog.innerHTML='<div class="sky-paper"><button class="sky-exit" type="button">×</button><small></small><div class="sky-art" aria-hidden="true"><i></i><i></i><i></i><i></i></div><h2 id="sky-caption"></h2><div class="sky-copy"></div></div>';
  document.body.append(dialog);
  const close=dialog.querySelector('button'),title=dialog.querySelector('h2'),copy=dialog.querySelector('.sky-copy');
  close.setAttribute('aria-label',t('Close','Zamknij'));close.onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
  const action=(text,handler)=>{
    const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=handler;return b;
  };
  const catalogue=action('',browse);catalogue.id='sky-stories';city.append(catalogue);
  const name=s=>t(s[1],s[2]),home=t('GHOST’s apartment','Mieszkanie GHOST');
  const light='02:03  //  0+2=1';
  const giftNames=['#85ffde','#dfacff','#ffdb72'];
  function found(){
    const ids=new Set((window.DKGhost?.activities()||[]).map(x=>x.id));
    return stories.filter(s=>ids.has('window.'+s[0]));
  }
  function update(){
    const read=found();
    catalogue.textContent=t('Windows','Okna')+'  '+read.length+'/'+stories.length;
    for(const b of layer.children){
      if(b.dataset.gift)b.classList.toggle('opened',!!window.DKAdvent?.hasGift(+b.dataset.gift));
      if(b.dataset.room)b.classList.toggle('read',read.some(s=>s[0]===+b.dataset.room));
    }
  }
  const lit=()=>document.getElementById('top').classList.contains('beacon');
  function page(kind,tag,heading){
    dialog.className=kind;dialog.querySelector('small').textContent=tag;
    title.textContent=heading;copy.replaceChildren();
    if(!dialog.open)dialog.showModal();
    close.focus({preventScroll:true});dialog.scrollTop=0;
  }
  function readStory(s){
    const [id,en,pl,body,tekst]=s;
    window.DKGhost?.record('window.'+id,{title:en,body},{title:pl,body:tekst});
    page('story','NIGHT CITY  /  '+t('ROOM ','POKÓJ ')+id,name(s));
    const p=document.createElement('p');p.textContent=t(body,tekst);copy.append(p);
    copy.append(action(t('All windows','Wszystkie okna')+' ↗',browse));
  }
  function restored(){
    if(!lit())return;
    window.DKGhost?.record('window.0203',{title:'0+2=1',body:'I left the light on for you.'},{title:'0+2=1',body:'Zostawiłem dla ciebie zapalone światło.'});
    page('restored','PROJECT 02:03','> CONNECTION RESTORED');
    const poem=document.createElement('p');poem.textContent='> 0+2=1\n\nGHOST: You came back.\nGHOST: I left the light on for you.';
    copy.append(poem);
    if(DK.pl){
      const sub=document.createElement('p');sub.lang='pl';sub.textContent='Jesteś z powrotem. Zostawiłem dla ciebie zapalone światło.';copy.append(sub);
    }
    copy.append(action(t('Back to the skyline','Wróć do panoramy'),()=>dialog.close()));
  }
  function apartment(){if(dialog.open)dialog.close();window.DKGhost?.openHome();}
  function browse(){
    page('browse','ASCII CITY  /  03',t('Windows after dark','Po zmroku'));
    const read=found();
    const hint=document.createElement('p');
    hint.textContent=t('Look for little silhouettes in lit windows.','Szukaj sylwetek w rozświetlonych oknach.')+
      (DK.festive()?t(' Three parcels are hidden among the rooftops.',' Wśród dachów są ukryte trzy prezenty.'):'');
    copy.append(hint);
    if(lit())copy.append(action(light,restored));
    copy.append(action('03  /  '+home+' ↗',apartment));
    for(const s of stories){
      const label=read.includes(s)?'✓ '+name(s):t('Knock','Zapukaj')+' →';
      copy.append(action(String(s[0]).padStart(2,'0')+'  /  '+label,()=>readStory(s)));
    }
  }
  function render(){
    const origin=city.getBoundingClientRect();
    if(!origin.width||!origin.height)return;
    const W=origin.width,H=origin.height,rooms=view.windows();
    const desktop=document.body.classList.contains('os-live') && !view.expanded;
    const handheld=desktop && W<760,touchPins=[];
    const old=document.activeElement?.dataset.skyId;
    layer.replaceChildren();catalogue.hidden=!view.expanded;
    const blocks=[];
    const metric=name=>parseFloat(city.style.getPropertyValue(name))||0;
    let occupied='.mt-sign,.mt-intro>*,.mt-top,.mt-metro,#sky-ads b,#sky-map b,#moon-link,#tree-link,#sky-settings,#sky-stories,#sky-close,.hero .flight-link,.hero .wrap>*';
    if(desktop)occupied+=',#dk-os .os-dock,#dk-os .os-top,.hero > .os-panorama,.hero > .os-portfolio';
    for(const el of document.querySelectorAll(occupied)){
      if(el.closest('[inert]')||!el.getClientRects().length)continue;
      const r=el.getBoundingClientRect();
      const moves=el.matches('#sky-ads b,#sky-map b,#tree-link,.mt-sign');
      const left=origin.left+(moves?metric('--pan'):0),top=origin.top+(moves?metric('--tilt'):0);
      const sign=el.matches('#sky-ads b')?metric('--ad-height'):0;
      blocks.push([r.left-left,r.top-top,r.right-left,r.bottom-top+sign]);
    }
    const free=({x,y},r,self)=>x>r+6&&x<W-r-6&&y>r+4&&y<H-r-4&&
      !blocks.some(box=>box!==self && x+r>box[0]&&y+r>box[1]&&x-r<box[2]&&y-r<box[3]);
    function pin(key,p,label,kind,fn,size=36){
      const b=action('',fn);b.dataset.skyId=key;
      b.className='lit-pin '+kind;b.setAttribute('aria-label',label);b.setAttribute('aria-haspopup','dialog');
      const tip=document.createElement('span');tip.textContent=label;b.append(tip);
      b.classList.toggle('pin-right',p.x>W*.55);b.classList.toggle('pin-low',p.y<65);
      Object.assign(b.style,{left:p.x+'px',top:p.y+'px',width:size+'px',height:size+'px'});
      layer.append(b);
      const box=[p.x-size/2,p.y-size/2,p.x+size/2,p.y+size/2];
      blocks.push(box);
      if(handheld)touchPins.push({b,p,box});
      return b;
    }
    const star=view.beacon();
    if(lit()&&star)pin('beacon',star,light,'lit-beacon',restored);
    for(const id of [8,...stories.map(s=>s[0])]){
      const p=rooms.find(w=>w.id===id);
      if(!p||!free(p,12))continue;
      const s=stories.find(item=>item[0]===id);
      const b=pin('room'+id,p,id===8?home:t('Window ','Okno ')+id+' · '+name(s),
        id===8?'lit-home':'lit-room',id===8?apartment:()=>readStory(s),handheld?24:free(p,20)?40:free(p,15)?30:24);
      b.dataset.room=id;b.style.setProperty('--pw',Math.round(p.width+4)+'px');
      b.style.setProperty('--ph',Math.round(p.height+4)+'px');
    }
    // Search near the same three roof lines, keeping the hit areas clear on narrow layouts.
    const sites=[[.38,.77],[.94,.72],[.17,.82]];
    sites.forEach(([nx,ny],index)=>{
      if(!window.DKAdvent||!DK.festive())return;
      const ideal=view.point(nx,ny);
      let best,score=Infinity,size=36;
      for(const radius of handheld?[18,15,12]:desktop?[18,15]:[18]){
        for(let x=.06;x<.99;x+=.025)for(let y=.43;y<.98;y+=.03){
          const p=view.point(x,y);
          if(!free(p,radius))continue;
          const d=(p.x-ideal.x)**2+(p.y-ideal.y)**2;
          if(d<score){best=p;score=d;}
        }
        if(best){size=radius*2;break;}
      }
      if(!best)return;
      const b=pin('gift'+index,best,t('Hidden gift ','Ukryty prezent ')+(index+1),'lit-gift',()=>window.DKAdvent.gift(index),size);
      b.dataset.gift=index;b.style.color=giftNames[index];
      b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 18 18"><path fill="currentColor" d="M1 6h16v4H1zM2 11h14v6H2zM4 2h3v2H4zM7 4h4v2H7zM11 2h3v2h-3z"/><path stroke="#27162c" stroke-width="2" d="M9 6v11"/></svg>');
    });
    // Reserve all phone targets first. Grow neighbours evenly into the free
    // space so one large button can't make an adjacent story disappear.
    for(let r=13;handheld && r<=22;r++)for(const {p,box} of touchPins){
      if(box[2]-box[0]>=2*r || !free(p,r+.5,box))continue;
      box[0]=p.x-r;box[1]=p.y-r;box[2]=p.x+r;box[3]=p.y+r;
    }
    for(const {b,box} of touchPins)b.style.width=b.style.height=Math.round(box[2]-box[0])+'px';
    update();
    if(old)[...layer.children].find(b=>b.dataset.skyId===old)?.focus({preventScroll:true});
  }
  document.addEventListener('dk-sky-ready',render);
  document.addEventListener('dk-city-layout',render);
  document.addEventListener('dk-ghost-update',update);
  document.addEventListener('dk-advent',update);
  document.fonts?.ready.then(render);render();
})();
