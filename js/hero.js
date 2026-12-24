// Static glyph layers are drawn once per resize. Only their offsets, the traffic,
// lit windows, rain and the broken reflection at the quay move between frames.
(() => {
  const {RM, hs} = DK;
  const canvas = document.getElementById('city'), ctx = canvas.getContext('2d');
  const hero = document.getElementById('top'), moon = document.getElementById('moon-link');
  const layers = [], lights = [], stars = [], homes = [];
  const cyan = '#36f8ff', rose = '#ff397c', gold = '#ffda73';
  const reflection = document.createElement('canvas'), water = reflection.getContext('2d');
  let W, H, D, dx, dy, horizon, unit, left, mx, my, radius;
  const city=canvas.parentElement;
  let target=0, targetY=0, pan=0, pitch=0, tilt=0, pointer=null, last=-Infinity;
  let expanded=false, opener, adWidth, adHeight, adTop, glyph;
  const adCenters=[];
  const xAt = t => Math.round(left + unit * t);
  const yAt = t => Math.round(horizon * t);
  function layer() {
    const c = document.createElement('canvas');
    c.width = Math.ceil((W+48)*D);
    c.height = Math.ceil(horizon*D);
    const g = c.getContext('2d');
    g.setTransform(D,0,0,D,24*D,0);
    g.font = 'bold ' + (dy*.93) + 'px ' + Ascii.FAM;
    g.textBaseline = 'top';
    layers.push(c);
    return g;
  }
  function glow(g,x,y,r,color) {
    const grad=g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color); grad.addColorStop(1,color.slice(0,7)+'00');
    g.fillStyle=grad; g.fillRect(x-r,y-r,2*r,2*r);
  }
  function letters(g,text,x,y,color,opacity=1) {
    g.globalAlpha=opacity; g.fillStyle=color; g.fillText(text,x,y); g.globalAlpha=1;
  }
  // Local time drives the skyline. Weather is procedural, never geolocated.
  const byId=id=>document.getElementById(id);
  const map=byId('sky-map'), clock=byId('sky-hour'), wx=byId('sky-wx');
  const destinations=['terminal','security','flight','ghost','lab'];
  const labels={flight:'NIGHT FLIGHT',ghost:'GHOST',lab:'AI LAB'};
  // Only the two distant skyline layers drift between desktops. Addresses on
  // the near facades keep their original coordinates, including during a switch.
  const districts={
    city:{tone:cyan,offset:0},
    files:{tone:'#ffb45f',offset:-.72,stars:[[-1,-.55],[-.3,-.55],[0,-.28],[1,-.28],[.82,.64],[-.94,.64],[-1,-.55]]},
    lab:{tone:'#86ffb7',offset:.47,stars:[[-.33,-.94],[.33,-.94],[.33,-.35],[.88,.8],[-.88,.8],[-.33,-.35],[-.33,-.94]]},
    flight:{tone:'#88b6ff',offset:-.38,stars:[[0,-1],[.9,.78],[0,.36],[-.9,.78],[0,-1]]},
    arcade:{tone:'#ff709c',offset:.18,stars:[[-1,.66],[-.78,-.46],[-.52,-.72],[.52,-.72],[.78,-.46],[1,.66],[.6,.64],[.32,.24],[-.32,.24],[-.6,.64],[-1,.66]]},
    ghost:{tone:'#cc92ff',offset:.91,stars:[[-.78,.76],[-.78,-.29],[-.48,-.77],[0,-.92],[.48,-.77],[.78,-.29],[.78,.76],[.38,.47],[0,.76],[-.38,.47],[-.78,.76]]}
  };
  let live=false, space='city', drift=0, trip=null;
  const inDesktop=()=>live && !expanded;
  function desktopChanged({detail}){
    if(typeof detail?.live!=='boolean')return;
    const changed=live!==detail.live, previous=space;
    live=detail.live;
    space=live && Object.hasOwn(districts,detail.space)?detail.space:'city';
    const skin=districts[space];
    city.dataset.space=space;
    for(const a of map.children){
      a.classList.toggle('sky-active',live && a.dataset.skyApp===(detail.app||space));
      const label=labels[a.dataset.skyApp];
      if(label)a.setAttribute('aria-label',live?(DK.pl?'Otwórz ':'Open ')+label:a.dataset.classicLabel);
      if(changed&&a.dataset.skyApp==='lab'){
        a.setAttribute('href',live?'engineering/':a.dataset.classicHref);
        a.querySelector('span').textContent=live?'AI Engineering Lab':a.dataset.classicHint;
      }
    }
    if(changed){
      trip=null;drift=skin.offset;
      pointer=null;pan=pitch=target=targetY=0;
      W=0;resize();
    }else if(previous!==space){
      trip=!RM && inDesktop()?{start:performance.now(),from:drift,previous}:null;
      if(!trip)drift=skin.offset;
      draw(0);
    }
  }
  function desktopSky(key,amount,t){
    const {tone,stars:shape}=districts[key];
    if(!shape || amount<=0)return;
    ctx.save();
    ctx.globalAlpha=amount*.105;ctx.fillStyle=tone;ctx.fillRect(0,0,W,horizon);
    ctx.translate(xAt(.167),yAt(.158)+2*Math.sin(t*.58));
    const r=Math.max(10,Math.min(39,unit*.055,horizon*.067));
    ctx.globalAlpha=amount;glow(ctx,0,0,r*2.35,tone+'57');
    ctx.strokeStyle=tone+'9c';ctx.lineWidth=1;ctx.beginPath();
    for(const [x,y] of shape)ctx.lineTo(r*x,r*y);
    ctx.stroke();ctx.textAlign='center';
    for(let i=1;i<shape.length;i++){
      const [x,y]=shape[i];
      letters(ctx,i%3?'+':'*',r*x,r*y-dy*.48,i%2?tone:'#ffffff',amount*(.84+.16*Math.sin(i+t)));
    }
    if(key==='ghost')letters(ctx,'o o',0,-dy*.66,'#fff2ff',amount);
    if(key==='lab')letters(ctx,'~',0,0,'#e1fff1',amount);
    if(key==='arcade')letters(ctx,'+ o',0,-dy*.68,'#fff6b8',amount);
    ctx.restore();
  }
  // Coordinates use the same normalized frame as data-site. Hotspots inherit
  // --pan and --tilt, so moving a pointer never needs a DOM measurement per window.
  const point=(x,y)=>({x:xAt(x),y:yAt(y)});
  const anchor=(x,y)=>({x,y,nx:(x-left)/unit,ny:y/horizon});
  const hasRoom=h=>h.span>=3 && h.roomY+2*dy<horizon;
  function windows(){
    return homes.filter(hasRoom).map(({seed,roomX,roomY,span,tall=1.82*dy})=>({
      id:seed,...anchor(roomX+span*dx/2,roomY+tall/2),width:span*dx,height:tall
    }));
  }
  function beaconPoint(){
    const home=homes.find(h=>h.seed===8);
    if(!home)return null;
    return anchor(home.own?home.x+home.width/2:home.roomX+home.span*dx/2,home.y+3*dy);
  }
  function skyReady(){
    document.dispatchEvent(new CustomEvent('dk-sky-ready',{detail:{expanded,width:W,height:H}}));
  }
  const expand=document.createElement('button'), exitCity=document.createElement('button');
  const background=[];
  function fullCity(on,restore=true){
    if(expanded===on)return;
    expanded=on;
    if(on){
      opener=document.activeElement;
      if(live)city.inert=false;
      for(const node of document.querySelectorAll('body > nav,body > main,body > footer,.hero > .wrap,.hero > .flight-link,#dk-os,.hero > .os-panorama,.hero > .os-portfolio')){
        if(!node.inert){node.inert=true;background.push(node);}
      }
      city.setAttribute('role','dialog');
      city.setAttribute('aria-modal','true');
      city.setAttribute('aria-label',DK.pl?'Miasto ASCII':'ASCII City');
    }else{
      for(const node of background)node.inert=false;
      background.length=0;
      for(const key of ['role','aria-modal','aria-label'])city.removeAttribute(key);
    }
    document.body.classList.toggle('city-open',on);
    expand.setAttribute('aria-expanded',String(on));
    expand.hidden=on;exitCity.hidden=!on;
    trip=null;drift=districts[space].offset;
    pointer=null;pan=pitch=target=targetY=0;
    W=0;resize();
    if(on)exitCity.focus({preventScroll:true});
    else if(restore){
      const back=opener?.isConnected && opener!==document.body && opener.getClientRects().length?opener:
        live?document.querySelector('.os-panorama'):expand;
      back?.focus({preventScroll:true});
    }
  }
  function setupCity(){
    city.id||='city-view';
    expand.id='sky-expand';expand.type=exitCity.type='button';
    expand.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg>';
    expand.title=DK.pl?'Powiększ panoramę miasta':'Expand city skyline';
    expand.setAttribute('aria-label',expand.title);
    expand.setAttribute('aria-controls',city.id);expand.setAttribute('aria-expanded','false');
    exitCity.id='sky-close';exitCity.hidden=true;
    exitCity.title=DK.pl?'Zamknij panoramę miasta':'Close city skyline';
    exitCity.setAttribute('aria-label',exitCity.title);
    exitCity.innerHTML='<span aria-hidden="true">Esc</span> ×';
    expand.onclick=()=>fullCity(true);exitCity.onclick=()=>fullCity(false);
    byId('sky-settings').append(expand);city.append(exitCity);
    for(const [i,a] of Array.from(map.children).entries()){
      const app=destinations[i];a.dataset.skyApp=app;
      if(app==='lab'){
        a.dataset.classicHref=a.getAttribute('href');
        a.dataset.classicHint=a.querySelector('span').textContent;
      }
      if(labels[app]){
        a.dataset.classicLabel=a.getAttribute('aria-label');
        const label=document.createElement('strong');
        label.className='sky-word';label.textContent=labels[app];label.setAttribute('aria-hidden','true');
        a.querySelector('b').append(label);a.classList.add('sky-target');
      }
    }
    document.addEventListener('dk-desktop',desktopChanged);
    // Let in-page links and the GHOST receiver move focus back outside the panorama.
    city.addEventListener('click',e=>{
      const link=e.target.closest('#sky-map a');
      if(live && link && window.DKOS?.open && !e.button && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey){
        e.preventDefault();e.stopPropagation();
        if(expanded)fullCity(false,false);
        window.DKOS.open(link.dataset.skyApp);
        return;
      }
      if(expanded && e.target.closest('#ad-ghost,a[href^="#"]'))fullCity(false,false);
    },true);
    document.addEventListener('dk-city',()=>fullCity(true));
    document.addEventListener('keydown',e=>{
      if(!expanded || e.defaultPrevented || flight || document.querySelector('dialog[open]:not(#dk-os)'))return;
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();fullCity(false);return;}
      if(e.key!=='Tab')return;
      const buttons=[...city.querySelectorAll('button:not(:disabled),a[href],[tabindex]')]
        .filter(el=>el.tabIndex>=0 && el.getClientRects().length && !el.closest('[inert]'));
      if(!buttons.length)return;
      const first=buttons[0],last=buttons[buttons.length-1];
      if((e.shiftKey && document.activeElement===first) || (!e.shiftKey && document.activeElement===last)){
        e.preventDefault();(e.shiftKey?last:first).focus({preventScroll:true});
      }
    });
    window.DKCity={open:()=>fullCity(true),close:()=>fullCity(false),get expanded(){return expanded;},
      point,windows,beacon:beaconPoint,
      get places(){return places;},
      shine(key){if(chosen===key)return;chosen=key;if(RM)draw(0);},
      setWeather(value){
        const choice=['auto','rain','fog','storm','clear','snow'].indexOf(value);
        if(choice<0)return false;
        forecast=choice;changeSky();return true;
      }};
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',skyReady,{once:true});
  }
  // The game owns progress. The skyline only mirrors its latest checkpoint.
  const mission=byId('silent-link'), signs=byId('sky-ads');
  const station=byId('ad-ghost').querySelector('b'), poster=byId('ad-silent').querySelector('b');
  let stage, beacon, lastAd=-1, tuned=-Infinity;
  if(!DK.festive()){
    // Outside the holidays the two billboards carry the 02:03 story.
    const ad=byId('ad-silent'), radio=byId('ad-ghost');
    ad.href='night-flight/?story=0203';
    ad.setAttribute('aria-label',DK.pl?'Zagraj w PROJECT 02:03 w Night Flight':'Play PROJECT 02:03 in Night Flight');
    ad.querySelector('span').textContent=DK.pl?'PROJECT 02:03 · zagraj ↗':'PROJECT 02:03 · play ↗';
    radio.setAttribute('aria-label',DK.pl?'Odbierz sygnał GHOST 02:03':'Tune in to GHOST 02:03');
  }
  function updatePosters(frame){
    if(frame===lastAd)return;
    lastAd=frame;
    const play=DK.pl?'GRAJ ↗':'PLAY ↗', holiday=DK.festive();
    station.textContent=frame%2?(DK.pl?'ODBIERZ':'TUNE IN'):holiday?'24.12':'0+2=1';
    poster.textContent=holiday?['SILENT','NIGHT',stage===6?'AURORA':play][frame%3]:['02:03',play][frame%2];
  }
  function syncStory(){
    const previous=stage, previousBeacon=beacon;
    stage=0;beacon=false;
    try {
      const saved=JSON.parse(localStorage.getItem('nf_silent_v1'))?.stage;
      if(Number.isInteger(saved) && saved>=1 && saved<=6)stage=saved;
    } catch {}
    try {
      const saved=JSON.parse(localStorage.getItem('nf_0203_v1'));
      beacon=saved?.stage===5 || saved?.ending==='city' || saved?.ending==='roof';
    } catch {}
    hero.classList.toggle('beacon',beacon);
    mission.dataset.stage=String(stage);
    mission.classList.toggle('complete',stage===6);
    mission.querySelector('b').textContent=stage===6?'Aurora ✓':stage?
      (DK.pl?'Wznów':'Resume')+' '+stage+'/5 ↗':(DK.pl?'Graj ↗':'Play ↗');
    lastAd=-1;updatePosters(0);
    if(W && (previous!==stage || previousBeacon!==beacon)){W=0;resize();}
  }
  syncStory();
  addEventListener('storage',e=>{
    if(!e.key || e.key==='nf_silent_v1' || e.key==='nf_0203_v1')syncStory();
    if(!e.key || e.key==='dk-winter')syncSeason();
  });
  addEventListener('pageshow',syncStory);
  // The occasional call from the dark star can also be replayed on demand.
  function tune(){if(!RM)tuned=performance.now()/1000;}
  for(const a of [byId('ad-ghost'),byId('silent-radio')]){
    a.addEventListener('focus',tune);
    a.addEventListener('click',tune);
  }
  function transmission(t){
    if(RM)return;
    updatePosters(Math.floor(t/5));
    const elapsed=Math.min((t+65)%83,t>=tuned?t-tuned:Infinity);
    const receiving=elapsed<3.8;
    if(receiving!==hero.classList.contains('receiving'))hero.classList.toggle('receiving',receiving);
    if(!receiving)return;
    // Narrow bands of displaced type on the disk, never a full-screen flash.
    const pulse=Math.sin(Math.PI*elapsed/3.8);
    ctx.save();
    ctx.textAlign='center';
    const cx=mx+shift*.08, note=!DK.festive()?'TUNE 02:03':stage===6?'AURORA':'TUNE 24.12';
    for(let i=-2;i<=2;i++){
      const offset=dx*1.6*Math.sin(elapsed*3+i*5), y=my+(i-.5)*dy;
      const glyphs=i===0?note:i%2?' ~~ // ### // ~~ ':'**--__::--__**';
      ctx.globalAlpha=pulse*(i?.46:.93);
      ctx.fillStyle='#061024';ctx.fillRect(cx+offset-dx*8,y,dx*16,dy);
      letters(ctx,glyphs,cx+offset,y,i?(i<0?cyan:rose):'#ffffcb',pulse);
    }
    ctx.restore();
  }
  const times=DK.pl?['AUTO','NOC','ŚWIT','DZIEŃ','ZMIERZCH']:['AUTO','NIGHT','DAWN','DAY','DUSK'];
  const skies=[null,['#050914','#07172a','#11314b','#394568','#793e69'],
    ['#101734','#514675','#c17793','#ffb67a','#fde09a'],
    ['#0d365e','#166d9a','#44a1be','#87ccdc','#ffdfb4'],
    ['#1a1139','#512766','#b13d75','#ff7654','#ffcb70']];
  const snowSwitch=byId('sky-winter'), treeLink=byId('tree-link'), tree=document.createElement('canvas');
  function winterMode(){
    const d=new Date();
    let enabled=d.getMonth()===11 || d.getMonth()<=1;
    try {const saved=localStorage.getItem('dk-winter'); if(saved!==null)enabled=saved==='1';}catch{}
    return enabled;
  }
  let winter=winterMode(), xmas=winter && DK.festive();
  function syncSeason(){
    const enabled=winterMode(), holiday=enabled && DK.festive();
    if(winter===enabled && xmas===holiday)return;
    winter=enabled;season();forecast=0;W=0;climate();resize();
  }
  function season(){
    xmas=winter && DK.festive();
    snowSwitch.title=DK.pl?'Zima i śnieg':'Winter & snow';
    snowSwitch.setAttribute('aria-label',snowSwitch.title);
    snowSwitch.setAttribute('aria-pressed',String(winter));
    hero.classList.toggle('winter',winter);
    hero.classList.toggle('festive',xmas);
    treeLink.hidden=!xmas;
  }
  season();
  snowSwitch.onclick=()=>{
    winter=!winter;forecast=0;
    try{localStorage.setItem('dk-winter',winter?'1':'0');}catch{}
    season();W=0;resize();changeSky();
  };
  const weather=DK.pl?['AUTO','DESZCZ','MGŁA','BURZA','POGODNIE','ŚNIEG']:['AUTO','RAIN','FOG','STORM','CLEAR','SNOW'];
  let cycle=0,forecast=0, phase, conditions, lastMinute=-1, shift;
  const nextChoice=(option,current,states)=>option===0&&current===1?2:(option+1)%states.length;
  function label(button,action,states,option,current){
    const value=states[current];
    button.textContent=value;
    button.title=action+' · '+(option?states[current]:'AUTO / '+states[current])+' → '+states[nextChoice(option,current,states)];
    button.setAttribute('aria-label',button.title);
  }
  function climate(){
    const hour=new Date().getHours();
    phase=cycle||(hour<5||hour>=21?1:hour<8?2:hour<18?3:4);
    conditions=forecast||(winter?5:[1,2,4,3,1,4][Math.floor(Date.now()/90000)%6]);
    label(clock,DK.pl?'Zmień porę dnia':'Change time of day',times,cycle,phase);
    label(wx,DK.pl?'Zmień pogodę':'Change weather',weather,forecast,conditions);
  }
  function changeSky(){
    const prev=phase;
    climate();
    if(prev!==phase){ W=0; resize(); } else draw(0);
  }
  clock.onclick=()=>{cycle=nextChoice(cycle,phase,times);changeSky();};
  wx.onclick=()=>{forecast=nextChoice(forecast,conditions,weather);changeSky();};
  climate();
  // The clock is local. Previewing midnight never changes the chosen sky or date.
  const party=document.createElement('button'), countdown=document.createElement('span');
  party.id='sky-fireworks';party.type='button';
  party.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17v4M12 15v-3M12 7V2M6 9H2M18 9h4M8 5 5 2m11 3 3-3M8 13l-4 4m12-4 4 4"/><circle cx="12" cy="9" r="1"/></svg>';
  party.title=DK.pl?'Podgląd sylwestra i fajerwerków':'Preview New Year’s Eve fireworks';
  party.setAttribute('aria-label',party.title);
  party.setAttribute('aria-pressed','false');
  byId('sky-settings').append(party);
  countdown.id='sky-countdown';countdown.hidden=true;
  countdown.setAttribute('role','timer');
  canvas.parentElement.append(countdown);
  let preview=null, midnight=0, clockSecond=-1, skyTimer;
  let darkAt=-Infinity;
  const reported=new Map();
  function cityEvent(type,pass){
    if(RM || document.hidden || reported.get(type)===pass)return;
    reported.set(type,pass);
    document.dispatchEvent(new CustomEvent('city-event',{detail:{type}}));
  }
  document.addEventListener('project-0203',()=>{
    if(!RM && performance.now()-darkAt>4500)darkAt=performance.now();
  });
  party.onclick=()=>{
    preview=preview===null?Date.now():null;
    party.setAttribute('aria-pressed',String(preview!==null));
    clockSecond=-1;draw(0);
  };
  function festival(now){
    const second=Math.floor((now-(preview??0))/1000);
    if(clockSecond!==second){
      clockSecond=second;
      const d=new Date(now), january=d.getMonth()===0 && d.getDate()===1;
      const newYear=d.getFullYear()+(january?0:1);
      midnight=new Date(newYear,0,1).getTime();
      if(preview!==null && !RM && now-preview>=17000){
        preview=null;party.setAttribute('aria-pressed','false');
      }
      const delta=preview===null ? midnight-now : RM?-1000:preview+4000-now;
      const active=preview!==null || (delta<=86400000 && delta>-60000);
      countdown.hidden=!active;
      if(active){
        const n=Math.ceil(delta/1000), pad=v=>String(v).padStart(2,'0');
        const remaining=[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(pad).join(':');
        countdown.textContent=n>0?newYear+(DK.pl?' ZA ':' IN ')+remaining:
          (DK.pl?'DOBREGO ':'HAPPY ')+newYear+'!';
      }
      // In Lite only the digits change. Repaint the canvas at midnight and at the end.
      if(RM){
        clearTimeout(skyTimer);
        if(preview===null && delta>-60000 && delta<=172800000){
          const delay=delta>86400000?delta-86400000+10:delta>0?1010-now%1000:60010+delta;
          skyTimer=setTimeout(()=>{
            const current=Date.now();
            if(current<midnight && !countdown.hidden)festival(current);
            else draw(0);
          },delay);
        }
      }
    }
    if(countdown.hidden)return -Infinity;
    const age=(now-(preview===null?midnight:preview+4000))*.001;
    return RM && (preview!==null || age>=0)?1:age;
  }
  function fireworks(age){
    if(age<-4)return;
    // Let the sky deepen behind the type, leaving the selected weather and time intact.
    const show=Math.max(0,Math.min(1,age+4,((preview===null?60:13)-age)/1.5));
    ctx.globalAlpha=show*(phase===1?.08:.54);ctx.fillStyle='#061027';ctx.fillRect(0,0,W,horizon);
    ctx.globalAlpha=1;
    if(age<0)return;
    cityEvent('fireworks',preview??midnight);
    const period=W<640?1.32:1.04, n=W<640?16:24, size=Math.min(unit*.123,horizon*.176);
    const latest=Math.floor(age/period);
    for(let i=latest-2;i<=latest;i++){
      if(i<0 && !RM)continue;
      const dt=RM?1.14+(latest-i)*.23:age-i*period;
      if(dt>2.65)continue;
      const x=xAt([.42,.71,.22,.59,.79][(i+5)%5]+.05*(hs(i,44)-.5)), y=yAt(.15+.15*hs(i,45));
      const color=bulbs[(i+5)%5];
      if(dt<.5){
        const ry=y+(horizon-y)*.57*(1-dt*2)**2;
        letters(ctx,'+',x,ry,color);letters(ctx,':',x,ry+dy,gold,.64);
        continue;
      }
      const f=(dt-.5)/2.15, fade=show*Math.sin(Math.PI*Math.pow(f,.69))**1.25;
      const radius=size*(.87+.2*hs(i,50))*(1-(1-f)**4);
      ctx.globalAlpha=fade*.56;glow(ctx,x,y,radius+1,color+'64');ctx.globalAlpha=1;
      for(let j=0;j<n;j++){
        const angle=j*2*Math.PI/n+hs(i,81), r=radius*(.75+hs(j,i)*.32);
        const sx=Math.cos(angle)*r,sy=Math.sin(angle)*r,fall=f*f*size*.86;
        letters(ctx,j%3?'+':'*',x+sx,y+sy+fall,j%4?color:'#fff4d5',fade);
        letters(ctx,'.',x+sx*.7,y+sy*.7+fall*.8,gold,fade*.9);
      }
    }
  }
  function hasAurora(){
    return stage===6 || phase===1 || phase===2 || (winter && phase===4);
  }
  function aurora(g){
    // Completing Silent Night intensifies the curtains and keeps them through the day.
    for(let x=-18;x<W+18;x+=dx){
      const u=(x-left)/unit, y=horizon*(.18+.08*Math.sin(u*9)+.035*Math.sin(u*22));
      const h=horizon*(.09+.13*hs(x,48)), tint=Math.sin(u*13)>.26?'#a281ff':'#55ffd1';
      const curtain=g.createLinearGradient(0,y-h,0,y+dy);
      curtain.addColorStop(0,tint+'00');curtain.addColorStop(.85,tint+(stage===6?'73':'31'));curtain.addColorStop(1,tint+'00');
      g.fillStyle=curtain;g.fillRect(x,y-h,dx,h+dy);
      letters(g,hs(49,x)>.35?'|':':',x,y-dy,tint,stage===6?.54:.22);
    }
  }
  function nightSky(t){
    if(RM)return;
    if(hasAurora()){
      for(let x=0;x<W;x+=dx*3){
        const u=(x-left)/unit, wave=Math.sin(u*32+t*.74);
        const y=yAt(.18+.08*Math.sin(u*9)+.035*Math.sin(u*22)+wave*.015);
        letters(ctx,wave>.2?'|':':',x,y-dy,Math.sin(u*13)>.26?'#cba6ff':'#7effd8',(.17+.14*wave)*(stage===6?1:.6));
      }
    }
    // A diagonal run of fading type, with no change in exposure across the sky.
    const age=(t+12)%23;
    if(phase===3 || age>=1.8)return;
    const start=.38+.52*hs(23,Math.floor((t+12)/23));
    for(let i=0;i<13;i++){
      const f=age/1.8-i*.035;
      if(f<0)break;
      const x=xAt(start-f*.235), y=yAt(.028+f*.23);
      const alpha=Math.sin(f*Math.PI)*(1-i/13);
      if(!i){ctx.globalAlpha=alpha;glow(ctx,x,y,dy*1.2,'#9bdbffbc');}
      letters(ctx,i?i%3?'.':'/':'+',x,y,i?'#b4d4ff':'#fffec7',alpha);
    }
  }
  function skyLayer(g) {
    const grad=g.createLinearGradient(0,0,0,horizon);
    skies[phase].forEach((col,i)=>grad.addColorStop(i*.25,col));
    g.fillStyle=grad; g.fillRect(-24,0,W+48,horizon);
    if(hasAurora())aurora(g);
    glow(g,mx,my,radius*3.1,'#ff994651');
    glow(g,mx,my,radius*1.6,'#ffd56e66');
    glow(g,mx,my,radius*1.14,'#ffcb7aaf');
    for(let i=0;i<140;i++){
      const x=hs(i,33)*W,y=hs(i,34)*horizon*.7;
      if(phase===3)break;
      if(hs(i,35)>.96) stars.push({x,y});
      letters(g, i%11 ? '.' : '+', x,y, '#aae4ff',.2+.65*hs(i,39));
    }
    // A printed disk, with bands of different glyph density, behind the aerials.
    const cols=Math.ceil(radius/dx), rows=Math.ceil(radius/dy);
    for(let j=-rows;j<=rows;j++){
      for(let i=-cols;i<=cols;i++){
        const u=i*dx/radius,v=j*dy/radius;
        if(u*u+v*v>1) continue;
        const x=mx+i*dx-dx/2,y=my+j*dy-dy/2;
        const b=hs(Math.floor(i/3),Math.floor(j/2))*.34+hs(i,j)*.4+(1-v)*.18;
        g.fillStyle=phase===3?'#ffe593':v>.38?'#ff8b67':'#ffc767';g.globalAlpha=.72;g.fillRect(x,y,dx+.5,dy+.5);
        letters(g,'/1OX%8#@'[Math.min(7,b*8|0)],x,y, v>.5?'#ffdc8a':'#ffffce');
      }
    }
    for(let i=0;i<24;i++){
      let x=xAt(hs(i,40)*1.3-.1), y=yAt(.1+hs(i,41)*.53);
      for(let j=0;j<20;j++){
        letters(g,'--==....--'.charAt(j%10),x+j*dx,y,'#487399',.4*hs(i,j));
      }
    }
  }
  function tower(g,center,top,width,accent,seed,depth,sign) {
    const colCount=Math.max(3,Math.floor(width/dx));
    const x=Math.floor((center-colCount*dx/2)/dx)*dx, y=Math.round(top/dy)*dy;
    const edge=x+colCount*dx, split=2+Math.floor((colCount-3)*(.18+.64*hs(seed,3)));
    const near=depth>=2, far=depth===0;
    const face=['#213450','#0e2440','#08192b','#06111f'][depth],shade=['#192e48','#0a1930','#061120','#040b18'][depth];
    const lamp=(tx,ty,col) => {
      lights.push({x:tx,y:ty,depth,col});
      glow(g,tx,ty,9,col+'aa');letters(g,'+',tx-dx*.5,ty-dy*.48,col);
    };
    if(near || hs(seed,27)>.4){
      const a=x+Math.floor(colCount*.62)*dx, n=near ? 3+Math.floor(hs(seed,44)*5) : 2;
      for(let j=1;j<=n;j++) letters(g,j>2?'|':'H',a,y-j*dy,near?'#4992aa':'#315079');
      if(!far)lamp(a+dx/2,y-n*dy,rose);
    }
    const rows=Math.ceil((horizon-y)/dy);
    const bands=seed%3===0;
    for(let r=0;r<rows;r++){
      const yy=y+r*dy;
      const inset=near && r<2 ? Math.min(2,Math.floor(colCount*.18)):0;
      g.fillStyle=face;g.fillRect(x+dx*inset,yy,(split-inset)*dx,dy+.3);
      g.fillStyle=shade;g.fillRect(x+split*dx,yy,(colCount-split-inset)*dx,dy+.3);
      for(let c=inset;c<colCount-inset;c++) {
        const xx=x+c*dx, v=hs(seed*80+c,r+3), q=hs(seed+Math.floor(c/3),r);
        const side=c>=split;
        let l='.:|:'[(v*4)|0], ink='#385875', power=.45;
        if(c===split || c===inset || c===colCount-1-inset){
          l='|'; ink=(near && c===split && r%14<10)?accent:'#4688ae';power=near?.68:.28;
        }else if(r===0 || (near && r===2) || (bands && r%9===4)){
          l='=';ink=accent;power=near?.94:.5;
        }else if(v>.27 && q>(side?.64:.43) && (!bands || r%3!==0)) {
          l=bands?'=':'H%:01#'[Math.floor(v*6)];
          ink=q>.914?gold:accent;power=side?.48:.92;
        }
        letters(g,l,xx,yy,ink,power*[.33,.68,1,.91][depth]);
      }
    }
    if(winter && !far){
      for(let j=1;j<colCount-1;j++){
        const d=near && (j<2 || j>=colCount-2)?2:0;
        letters(g,hs(seed,j)>.48?'_':'=',x+j*dx,y+(d-.85)*dy,'#d7f8ff',near?.85:.42);
      }
    }
    if(!near)return;
    if(depth===2 && [46,7,8,12,19,11,66].includes(seed)){
      const span=Math.min(5,colCount-3);
      const desk=inDesktop(), short=desk && horizon<205, phone=desk && W<760;
      const high=seed===66 || (seed===12 && desk && horizon<310 && (W>=640 || short));
      const row=high?2:seed===8?2+Math.ceil(40/dy):3+seed%3;
      // Leave space for both the window hotspot and the sign below it, even in landscape.
      const limit=seed===7?yAt(.57):seed===19?yAt(.53):horizon;
      const margin=desk && seed===8?(phone?18:22):37;
      const roofRows=desk && horizon<218 && (seed===7 || seed===19)?1:2;
      const lower=desk?Math.max(yAt(.779),yAt(.53)+adHeight+29):yAt(.766);
      let roomY=seed===11?lower-.91*dy:Math.max(y+roofRows*dy,Math.min(y+row*dy,limit-margin-.91*dy));
      // Allow for the signs and, in landscape, the controls at the bottom corners.
      if(phone && seed===7)roomY=Math.max(roomY,yAt(.22)+phoneIcon()/2+14-.91*dy);
      if(phone && seed===46 && H<185)roomY=Math.min(roomY,H-53-.91*dy);
      if(phone && seed===19 && horizon>=254 && W<360)roomY=Math.max(roomY,yAt(.295)+30-.91*dy);
      const right=seed===12?short && W>=450:seed===46?!phone:
        seed%2===0 || (desk && seed===19 && unit<450);
      let roomX=right?edge-(span+1)*dx:x+dx;
      if(phone && seed===12)roomX=Math.min(roomX,Math.floor(xAt(.87)-adWidth/2-13-span*dx/2));
      homes.push({x,y,seed,width:colCount*dx,roomX,roomY,span});
    }
    const stripe=seed%2===0?x+dx:edge-dx*2;
    const high=Math.min(rows-4,Math.max(3,Math.round(rows*.4)));
    for(let j=0;j<high;j++){
      const yy=y+(j+3)*dy;
      glow(g,stripe+dx*.5,yy,dx*2.7,accent+'55');
      letters(g,j%5===4?'=':'#',stripe,yy,accent);
    }
    if(sign && rows>sign.length+5){
      const tx=seed%2===0?edge-dx*2:x+dx;
      const ty=y+(4+Math.floor((rows-sign.length)*.14))*dy;
      g.fillStyle='#061322';g.fillRect(tx-dx,ty-dy*.3,dx*3,dy*(sign.length+.6));
      g.shadowColor=accent;g.shadowBlur=6;
      for(let i=0;i<sign.length;i++) letters(g,sign[i],tx,ty+i*dy,accent);
      g.shadowBlur=0;
    }
  }
  // Five places of the city view. Each has its own outline, a board on the facade
  // and a second, brighter drawing that fades in under the pointer.
  const inMetro=()=>expanded && document.documentElement.dataset.view==='city';
  const tones={projects:'#ffc478',whoami:'#ffadd6',lab:'#c6f97a',ghost:'#cbadff',arcade:'#8fc7ff'};
  let places=null, chosen=null, sprites={}, gleam={};
  function plan(){
    places=null;sprites={};
    if(!inMetro())return;
    places={};
    const phone=W<760, short=!phone && H<660, board=phone?28:54;
    for(const [key,t,h,width,least] of [
      ['projects',.306,.25,.14,phone?76:124],['whoami',.17,short?.37:.48,.125,phone?62:114],['lab',.872,.235,.1,phone?62:114],
      ['ghost',.765,.335,.108,phone?54:132],['arcade',phone?.505:short?.468:.442,phone||short?.53:.655,.14,phone?66:124]
    ]){
      const w=Math.ceil(Math.max(least,width*unit)/dx)*dx, y=Math.round(yAt(h)/dy)*dy;
      const x=Math.round(Math.max(3,Math.min(W-w-3,xAt(t)-w/2)));
      places[key]={x,y,w,h:horizon-y,board,signY:y+8+board/2,under:y+board+17};
    }
  }
  const box=(g,x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  function wall(g,{x,y,w},tone,seed,lit,busy,face='#0a1a30'){
    const cols=Math.round(w/dx), rows=Math.ceil((horizon-y)/dy);
    box(g,x,y,w,horizon-y,face);box(g,x+w*.72,y,w*.28,horizon-y,'#04091599');
    if(lit){
      const wash=g.createLinearGradient(0,y,0,y+Math.min(horizon-y,260));
      wash.addColorStop(0,tone+'5c');wash.addColorStop(1,tone+'12');box(g,x,y,w,horizon-y,wash);
    }
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const edge=c===0||c===cols-1, on=hs(seed+Math.floor(c/3),Math.floor(r/2)+4)<(lit?busy+.42:busy);
      if(!edge && (c%3===2 || r%2))letters(g,'.',x+c*dx,y+r*dy,'#5a7896',.3);
      else if(edge)letters(g,'|',x+c*dx,y+r*dy,tone,lit?1:.75);
      else letters(g,on?'#':':',x+c*dx,y+r*dy,on?hs(c,r+seed)>.35?tone:gold:'#33506f',on?.95:.55);
    }
    box(g,x-3,y-2,w+6,4,tone);
  }
  const paint={
    // A gallery: skylights on the roof and one long, bright display window.
    projects(g,b,lit){
      const {x,y,w}=b,tone=tones.projects,n=4,s=w/n,h=dy*2.6;
      for(let i=0;i<n;i++){
        g.beginPath();g.moveTo(x+i*s,y);g.lineTo(x+i*s,y-h);g.lineTo(x+(i+1)*s,y);g.closePath();
        const glass=g.createLinearGradient(x+i*s,0,x+(i+1)*s,0);
        glass.addColorStop(0,lit?'#fff0c8':'#ffd28f');glass.addColorStop(.5,'#6a4a3c');glass.addColorStop(1,'#13233c');
        g.fillStyle=glass;g.fill();g.strokeStyle=tone;g.lineWidth=1.5;g.stroke();
      }
      wall(g,b,tone,21,lit,.16);
      const v=b.view={x:x+dx*1.5,y:b.under,w:w-dx*3,h:Math.max(36,horizon*.112)};
      glow(g,v.x+v.w/2,v.y+v.h/2,v.w*.85,tone+(lit?'9c':'52'));
      const room=g.createLinearGradient(0,v.y,0,v.y+v.h);
      room.addColorStop(0,lit?'#fff6df':'#ffe6b8');room.addColorStop(.8,lit?'#ffd595':'#e3a869');room.addColorStop(1,'#8c5a42');
      box(g,v.x,v.y,v.w,v.h,room);
      const pw=v.w*.25, ph=v.h*.48;
      ['#1c3f73','#7a2454','#165a57'].forEach((color,i)=>{
        const px=v.x+v.w*(.065+i*.31), py=v.y+v.h*.13;
        box(g,px-2,py-2,pw+4,ph+4,'#2b1c22');box(g,px,py,pw,ph,color);
        g.fillStyle=['#ffd36e','#ff9fc4','#8df5d2'][i];g.beginPath();
        if(i===0){g.moveTo(px+pw*.18,py+ph*.8);g.lineTo(px+pw*.55,py+ph*.18);g.lineTo(px+pw*.84,py+ph*.8);}
        if(i===1)g.arc(px+pw*.5,py+ph*.5,Math.min(pw,ph)*.32,0,Math.PI*2);
        if(i===2)for(let k=0;k<4;k++)g.rect(px+pw*(.14+k*.2),py+ph*(.7-k*.15),pw*.12,ph*(.18+k*.15));
        g.fill();
      });
      g.strokeStyle='#3a2730';g.lineWidth=2;g.strokeRect(v.x,v.y,v.w,v.h);
    },
    // A rooftop garden: a hut, shrubs in planters and a line of bulbs.
    whoami(g,b,lit){
      const {x,y,w}=b,tone=tones.whoami,r=Math.max(4,dy*.42);
      wall(g,b,tone,47,lit,.3,'#151931');
      const hw=w*.27,hh=dy*2.7,hx=x+w*.66;
      box(g,hx,y-hh,hw,hh,'#291c33');box(g,hx+hw*.2,y-hh*.74,hw*.6,hh*.5,lit?'#fff0be':'#ffc987');
      glow(g,hx+hw*.5,y-hh*.5,hw,lit?'#ffcf8a94':'#ffb86a5c');
      g.fillStyle='#4a2c48';g.beginPath();g.moveTo(hx-4,y-hh);g.lineTo(hx+hw*.5,y-hh-dy*1.1);g.lineTo(hx+hw+4,y-hh);g.fill();
      for(let i=0;i<4;i++){
        const px=x+w*(.09+i*.145), size=r*(1.25+.5*hs(i,71));
        box(g,px-r*1.1,y-r*1.1,r*2.2,r*1.1,'#6b4352');
        for(let k=0;k<3;k++){
          g.fillStyle=['#1d7458','#2fa56d','#64d18a'][k];g.globalAlpha=lit?1:.85;
          g.beginPath();g.arc(px+(k-1)*size*.5,y-r*1.4-size*(k===1?.95:.4),size*.72,0,Math.PI*2);g.fill();
        }
        g.globalAlpha=1;
        if(i%2)letters(g,'*',px-dx*.5,y-r*1.6-size*1.7,'#ff9bcb');
      }
      box(g,x+2,y-dy*3.5,2,dy*3.5,'#8b6c86');
      b.wire=[x+3,y-dy*3.5,hx+hw*.5,y-hh-dy*1.1];
      g.strokeStyle='#a887a4';g.lineWidth=1;g.beginPath();g.moveTo(b.wire[0],b.wire[1]);
      g.quadraticCurveTo((b.wire[0]+b.wire[2])/2,y-dy*1.7,b.wire[2],b.wire[3]);g.stroke();
    },
    // A workshop under a lattice mast. Cables carry the signal down the walls.
    lab(g,b,lit){
      const {x,y,w}=b,tone=tones.lab,mid=x+w*.5,top=Math.max(W<760?72:66,y-horizon*.15),h=y-top;
      box(g,x+w*.16,y-dy*.9,w*.68,dy,'#0d2230');box(g,x+w*.16,y-dy*.9,w*.68,2,tone);
      g.strokeStyle=lit?'#f0ffd6':'#9fc46f';g.lineWidth=1.5;g.beginPath();
      g.moveTo(mid-w*.11,y);g.lineTo(mid,top);g.lineTo(mid+w*.11,y);
      for(let i=0;i<5;i++){const a=1-i/5,c=1-(i+1)/5,s=i%2?1:-1;g.moveTo(mid-s*w*.11*a,y-h*i/5);g.lineTo(mid+s*w*.11*c,y-h*(i+1)/5);}
      g.stroke();
      g.save();g.translate(x+w*.2,y-dy*1.5);g.rotate(-.55);g.fillStyle='#d8e8e0';g.beginPath();g.ellipse(0,0,w*.1,w*.045,0,0,Math.PI);g.fill();g.restore();
      wall(g,b,tone,88,lit,.24,'#0a2027');
      const v=b.view={x:x+dx*3,y:b.under,w:w-dx*6,h:Math.max(20,horizon*.05)};
      box(g,v.x-2,v.y-2,v.w+4,v.h+4,'#041014');
      for(let i=0;i<5;i++){
        const tx=v.x+v.w*(i+.5)/5,tw=Math.max(3,v.w*.09),level=.35+.6*hs(i,63);
        glow(g,tx,v.y+v.h*.6,tw*2.5,tone+(lit?'aa':'5a'));
        box(g,tx-tw/2,v.y+2,tw,v.h-4,'#24452f');box(g,tx-tw/2,v.y+2+(v.h-4)*(1-level),tw,(v.h-4)*level,lit?'#f0ffd6':tone);
      }
      b.tip=[mid,top];b.cables=[x+dx*1.6,x+w-dx*1.6];
      for(const cx of b.cables){
        const end=Math.min(horizon,yAt(.8));g.strokeStyle='#041014';g.lineWidth=5;g.beginPath();g.moveTo(mid,y-dy);g.quadraticCurveTo(cx,y-dy,cx,y+dy*2);g.lineTo(cx,end);g.stroke();
        g.strokeStyle=tone+(lit?'e0':'8c');g.lineWidth=2;g.stroke();
      }
    },
    // A quiet block. One violet window is always lit, and somebody lives behind it.
    ghost(g,b,lit){
      const {x,y,w}=b,tone=tones.ghost,r=w*.22;
      box(g,x+w*.7,y-dy*1.9,dx*2.2,dy*2,'#241c46');letters(g,'~',x+w*.7+dx*.5,y-dy*2.8,'#b7a6d8',.8);
      g.save();g.beginPath();g.moveTo(x-4,horizon);g.lineTo(x-4,y+r);g.quadraticCurveTo(x-4,y-3,x+r,y-3);
      g.lineTo(x+w-r,y-3);g.quadraticCurveTo(x+w+4,y-3,x+w+4,y+r);g.lineTo(x+w+4,horizon);g.closePath();g.clip();
      wall(g,b,tone,130,lit,.05,'#17163a');g.restore();
      g.strokeStyle=tone;g.lineWidth=3;g.beginPath();g.moveTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.stroke();
      const h=Math.max(38,horizon*.1), vw=Math.min(w-dx*4,h*1.35), v=b.view={x:x+(w-vw)/2,y:b.under,w:vw,h};
      glow(g,x+w/2,v.y+h/2,vw*1.15,'#a35cff'+(lit?'d0':'80'));
      box(g,v.x-3,v.y-3,v.w+6,v.h+6,'#0c0920');
      const light=g.createRadialGradient(x+w/2,v.y+h*.4,2,x+w/2,v.y+h*.5,vw*.7);
      light.addColorStop(0,lit?'#d9adff':'#b06cff');light.addColorStop(1,lit?'#7a35d6':'#4a1d98');box(g,v.x,v.y,v.w,v.h,light);
      box(g,v.x-6,v.y+v.h+3,v.w+12,4,tone);
    },
    // A low hall with a joystick on the roof and machines behind the glass.
    arcade(g,b,lit){
      const {x,y,w}=b,tone=tones.arcade,mid=x+w*.5,s=Math.max(5,dy*.75);
      g.fillStyle='#17285a';g.beginPath();g.ellipse(mid,y,w*.3,s*1.1,0,Math.PI,0);g.fill();
      box(g,mid-s*.28,y-s*3.6,s*.56,s*3,'#c9d8ee');
      glow(g,mid,y-s*4,s*3.4,lit?'#ff5f9ed0':'#ff5f9e80');
      g.fillStyle='#ff5f9e';g.beginPath();g.arc(mid,y-s*4,s*1.15,0,Math.PI*2);g.fill();
      g.fillStyle='#ffd3e3';g.beginPath();g.arc(mid-s*.35,y-s*4.4,s*.32,0,Math.PI*2);g.fill();
      for(const [k,color] of [[-.22,gold],[.22,'#5dffd6']]){g.fillStyle=color;g.beginPath();g.ellipse(mid+w*k,y-2,s*.7,s*.5,0,Math.PI,0);g.fill();}
      wall(g,b,tone,9,lit,.12,'#0e1638');
      const v=b.view={x:x+dx*1.5,y:b.under,w:w-dx*3,h:Math.min(horizon-b.under-dy*2,Math.max(40,horizon*.19))};
      if(v.h<20){b.view=null;return;}
      const room=g.createLinearGradient(0,v.y,0,v.y+v.h);
      room.addColorStop(0,'#172a6e');room.addColorStop(1,lit?'#b14a9f':'#5a2a74');box(g,v.x,v.y,v.w,v.h,room);
      const n=5,cw=v.w/n;
      for(let i=0;i<n;i++){
        const cx=v.x+cw*(i+.18),ch=v.h*.72,cy=v.y+v.h-ch,color=['#ff5f9e','#5dffd6',gold,'#8fc7ff','#ff9a5c'][i];
        box(g,cx,cy,cw*.64,ch,'#0a0f28');box(g,cx,cy,cw*.64,ch*.16,color);
        glow(g,cx+cw*.32,cy+ch*.4,cw*.7,color+(lit?'b0':'60'));box(g,cx+cw*.1,cy+ch*.24,cw*.44,ch*.32,lit?'#ffffff':color);
        box(g,cx-1,cy+ch*.64,cw*.64+2,2,color);
      }
      g.strokeStyle=tone;g.lineWidth=2;g.strokeRect(v.x,v.y,v.w,v.h);
    }
  };
  function sprite(key,lit){
    const id=key+(lit?1:0);
    if(sprites[id])return sprites[id];
    const b=places[key], c=document.createElement('canvas'), m=60, up=Math.min(b.y,horizon*.2+20);
    const end=key==='arcade'?horizon:yAt(.818)-dy*.4;
    c.width=Math.ceil((b.w+2*m)*D);c.height=Math.ceil((end-b.y+up)*D);
    const g=c.getContext('2d');g.setTransform(D,0,0,D,(m-b.x)*D,(up-b.y)*D);
    g.font='bold '+(dy*.93)+'px '+Ascii.FAM;g.textBaseline='top';
    paint[key](g,b,lit);
    return sprites[id]={c,x:b.x-m,y:b.y-up};
  }
  const stamp=(s,x0)=>ctx.drawImage(s.c,s.x+x0,s.y,s.c.width/D,s.c.height/D);
  function landmarks(front){
    for(const key of ['projects','whoami','lab','ghost'])paint[key](front,places[key],false);
    // The residents move in below the boards, so their windows stay easy to knock on.
    const lodge=(seed,key,y,side)=>{
      const b=places[key], span=5;
      homes.push({seed,x:b.x,y:b.y,width:b.w,span,roomX:side?b.x+b.w-(span+2)*dx:b.x+2*dx,roomY:y});
    };
    const p=places,gap=W<760?13:15;
    lodge(46,'whoami',p.whoami.under+gap-4,W>=760);
    lodge(7,'projects',p.projects.view.y+p.projects.view.h+gap,true);
    lodge(19,'lab',p.lab.view.y+p.lab.view.h+gap,true);
    lodge(12,'ghost',p.ghost.view.y+p.ghost.view.h+gap+7,false);
  }
  // The violet window belongs to GHOST, so his address moves there with its lamp.
  function moveGhost(){
    const h=homes.find(h=>h.seed===8),v=places.ghost.view;
    if(h)Object.assign(h,{roomX:v.x,roomY:v.y,span:Math.max(3,v.w/dx),tall:v.h,own:true});
  }
  const mascot=['  ####  ',' ###### ','########','#  ##  #','#  ##  #','########','########','## ## ##'];
  function bulb(x,y,r,color,on){
    if(on)glow(ctx,x,y,r*3.4,color+'b8');
    ctx.globalAlpha=on?1:.45;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  }
  function brighten(key,x0){
    const goal=chosen===key?1:0, now=gleam[key]||0;
    gleam[key]=RM||Math.abs(goal-now)<.02?goal:now+(goal-now)*.2;
    if(gleam[key]>0){ctx.globalAlpha=gleam[key];stamp(sprite(key,true),x0);ctx.globalAlpha=1;}
  }
  function lively(t,x0){
    const {projects,whoami,lab,ghost}=places;
    for(const key of ['projects','whoami','lab','ghost'])brighten(key,x0);
    ctx.save();ctx.translate(x0,0);
    // Two visitors stroll past the pictures.
    const v=projects.view;
    for(let i=0;i<2;i++){
      const px=v.x+v.w*(.5+.38*Math.sin(t*(.13+i*.05)+i*2.4)),s=v.h*.13;
      ctx.fillStyle='#2a1a2a';ctx.beginPath();ctx.arc(px,v.y+v.h*.67,s*.55,0,Math.PI*2);ctx.fill();
      ctx.fillRect(px-s*.55,v.y+v.h*.74,s*1.1,v.h*.26-1);
    }
    const [ax,ay,bx,by]=whoami.wire,cy=whoami.y-dy*1.7;
    for(let i=1;i<8;i++){
      const f=i/8,q=1-f;
      bulb(q*q*ax+2*q*f*(ax+bx)/2+f*f*bx,q*q*ay+2*q*f*cy+f*f*by+2,W<760?1.4:2.2,i%2?'#ffd98a':'#ff9bcb',Math.sin(t*1.3+i*2)>-.75);
    }
    const [mx0,my0]=lab.tip,tone=tones.lab;
    for(let i=0;i<3;i++){
      const f=RM?(i+1)/3.6:(t*.45+i/3)%1;
      ctx.globalAlpha=(1-f)*.85;ctx.strokeStyle=tone;ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(mx0,my0,4+f*lab.w*.3,-.75,.75);ctx.stroke();
      ctx.beginPath();ctx.arc(mx0,my0,4+f*lab.w*.3,Math.PI-.75,Math.PI+.75);ctx.stroke();
    }
    ctx.globalAlpha=1;bulb(mx0,my0,3,'#f0ffd6',true);
    const run=yAt(.8)-lab.y-dy*2;
    for(const [k,cx] of lab.cables.entries())for(let i=0;i<3;i++){
      const f=(t*.24+i/3+k*.17)%1,py=lab.y+dy*2+f*run;
      ctx.globalAlpha=Math.min(1,(1-f)*3);glow(ctx,cx,py,9,tone+'d8');box(ctx,cx-1.5,py-6,3,12,'#f6ffe6');
    }
    ctx.globalAlpha=1;
    // GHOST drifts behind the glass, blinks, and comes closer when you point at the house.
    const w=ghost.view,s=w.h/11*(1+.16*(gleam.ghost||0)),gx=w.x+w.w/2-4*s+Math.sin(t*.5)*w.w*.13,gy=w.y+w.h*.54-4*s+Math.sin(t*1.4)*s*.5;
    ctx.save();ctx.beginPath();ctx.rect(w.x,w.y,w.w,w.h);ctx.clip();
    glow(ctx,gx+4*s,gy+4*s,s*7,'#f3e6ff80');
    const blink=!RM && t%4.6<.16;
    mascot.forEach((row,j)=>{for(let i=0;i<8;i++){
      const eye=row[i]===' ' && (j===3||j===4);
      if(row[i]==='#'||eye)box(ctx,gx+i*s,gy+j*s,s+.4,s+.4,eye && !blink?'#27104f':'#fbf5ff');
    }});
    ctx.globalAlpha=.55;box(ctx,w.x,w.y,w.w*.1,w.h,'#e0a8ff');box(ctx,w.x+w.w*.9,w.y,w.w*.1,w.h,'#e0a8ff');
    ctx.restore();ctx.restore();
  }
  // The hall stands in front of the quay, so it is drawn after all skyline layers.
  function hall(t){
    const b=places.arcade;
    ctx.save();ctx.translate(shift,tilt);
    stamp(sprite('arcade',false),0);brighten('arcade',0);
    const n=W<760?7:12,r=W<760?1.4:2.2,step=RM?0:Math.floor(t*4);
    for(const y of [b.y+4,b.signY+b.board/2+6])for(let i=0;i<n;i++)
      bulb(b.x+b.w*(i+.5)/n,y,r,i%2?'#ffda73':'#ff7fb2',(i+step)%3!==0);
    ctx.restore();
  }
  function skyline() {
    const far=layer();
    for(let i=0,x=-24;x<W+36;i++){
      const w=dx*(4+Math.floor(hs(91,i)*10));
      tower(far,x+w/2,yAt(.41+hs(i,27)*.35),w,i%3?cyan:rose,i+116,0);
      x+=w;
    }
    const mid=layer();
    for(let i=0,x=-24;x<W+32;i++){
      const w=dx*(5+Math.floor(hs(9,i)*12));
      const height=.55+hs(i,12)*.29;
      tower(mid,x+w/2,yAt(height),w,[gold,cyan,rose][i%3],i+79,1);
      x+=w;
    }
    // Stepped radio towers frame a gap under the moon.
    const front=layer();
    function block(t,h,w,col,s,sign) {
      tower(front,xAt(t),yAt(h),Math.max(w*unit,(s===12||s===8?6:4)*dx),col,s,2,sign);
    }
    block(.072,.38,.095,rose,66);
    plan();
    if(!places){
      block(.17,.48,.12,cyan,46,'CMD');
      block(.305,.247,.057,cyan,6);
      block(.306,.305,.092,cyan,7,'SEC');
    }
    block(.36,.455,.049,gold,37);
    block(.251,.535,.061,rose,35);
    block(.45,.626,.08,cyan,9);
    if(!places)block(.76,.344,.072,cyan,12,'GHOST');
    // Two floors on the same facade. Keep the lamp clear of the moon and the apartment below.
    const short=inDesktop() && horizon<205;
    const moonEdge=short && xAt(.705)-mx-radius>=22?0:my+radius+(short?19:26);
    const adjacent=short && W<760 && homes.find(h=>h.seed===12);
    const clearance=adjacent?adjacent.roomY+dy+30:0;
    const litFloor=Math.ceil(Math.max(clearance,moonEdge,yAt(short?.56:.54))/dy)*dy;
    block(.705,(litFloor-3*dy)/horizon,.077,rose,8);
    if(!places){
      block(.865,.165,.058,rose,18);
      block(.87,.244,.092,rose,19,'NEURAL');
    }
    // Keep the left window of this tower beside the panorama button on short screens.
    const corner=inDesktop() && W<760 && H<185?Math.min(.929,1+.096/2-72/unit):.929;
    block(corner,.388,.096,cyan,11);
    block(1.05,.51,.12,gold,5);
    if(places)landmarks(front);
    // The upper line is occasionally occluded by a roof on the quay.
    const viaduct=yAt(.818);
    front.fillStyle='#061728';front.fillRect(-24,viaduct,W+48,dy*.58);
    for(let x=-24;x<W+24;x+=dx*13){
      letters(front,'=============',x,viaduct-dy*.31,'#70a4ca',.82);
      letters(front,'\\|/',x+4*dx,viaduct+dy*.3,'#7793bd');
      letters(front,'|',x+5*dx,viaduct+1.24*dy,'#93b7d4');
      letters(front,'+',x+dx,viaduct-dy*.4,gold);
    }
    const quay=layer();
    for(let i=0,x=-24;x<W+32;i++){
      const w=dx*(5+Math.floor(hs(9,i)*9));
      let roof=yAt(.73+hs(73,i)*.2);
      for(const h of homes)if(x<h.roomX+h.span*dx+12 && x+w>h.roomX-12)
        roof=Math.max(roof,h.roomY+(h.tall||2*dy)+10);
      tower(quay,x+w/2,roof,w,[rose,gold,cyan,cyan][i%4],i+78,3);
      x+=w;
    }
    if(places)moveGhost();
    for(let x=-24;x<W+26;x+=dx){
      letters(quay,'=',x,horizon-dy,hs(x,1)>.55?gold:cyan,.76);
    }
  }
  const phoneIcon=()=>horizon<210?30:34;
  function treeTarget(){
    const w=Math.round(Math.round(Math.min(horizon*.4,unit*.29))*.66);
    return inDesktop() && unit<450?Math.max(34,w*.61):Math.max(37,w*.67);
  }
  function resize(){
    // Five cached depth layers share a pixel budget on high-density monitors.
    const area=Math.max(1,canvas.clientWidth*canvas.clientHeight);
    const scale=Math.min(devicePixelRatio||1,2,Math.sqrt(4e6/area));
    if (W===canvas.clientWidth && H===canvas.clientHeight && scale===D) return;
    D=scale;
    W=canvas.clientWidth;H=canvas.clientHeight;
    if(!W || !H)return;
    canvas.width=W*D;canvas.height=H*D;
    dx=W<640 || inDesktop() && H<285?4:W<1100?5:6;dy=2*dx;
    const cw=Math.round(dx*D),ch=cw*2;
    DK.grid={cw,ch,font:'bold '+Math.round(ch*.88)+'px '+Ascii.FAM};
    const phone=inDesktop() && W<760;
    horizon=Math.ceil(H*(expanded && H<450?.76:inDesktop() && H<243?.87:.825));
    if(phone)horizon=Math.max(horizon,Math.min(161,H-8));
    unit=expanded?Math.min(W,Math.max(W*.74,H*2.35)):W<760?Math.min(W,720):Math.min(W*.582,H*1.8);
    if(inDesktop() && W>=760){
      unit=W-Math.min(W*.49,Math.max(630,(W-1800)*.5+690));
      horizon=Math.min(horizon,Math.max(H*.69,H-(H<536?60:95)));
    }
    left=expanded?(W-unit)*.5:W-unit; mx=xAt(.547);my=yAt(.324);
    city.classList.toggle('sky-tight',inDesktop() && unit<715);
    city.classList.toggle('sky-handheld',phone);
    const type=W<352?11:W<410?12:13;
    city.style.setProperty('--tower-size',(phone?type:Math.max(10,Math.min(14,unit*.014)))+'px');
    radius=Math.min(.147*unit,horizon*.199);
    ctx.font='bold '+(dy*.94)+'px '+Ascii.FAM;
    glyph=ctx.measureText('M').width;
    adWidth=Math.round(Math.max(phone?52:46,Math.min(unit*(phone?.15:.14),130)));
    adHeight=Math.min(adWidth*.62,horizon*.108);
    adTop=phone?(horizon<212?12:14):Math.min(14,Math.max(9,adWidth*.15));
    city.style.setProperty('--ad-width',adWidth+'px');
    city.style.setProperty('--ad-height',adHeight+'px');
    city.style.setProperty('--ad-top',adTop+'px');
    Object.assign(countdown.style,{left:mx+'px',top:Math.max(expanded && W<520?64:7,my-radius-32)+'px'});
    Object.assign(moon.style,{width:2*radius+'px',height:2*radius+'px',left:mx-radius+'px',top:canvas.offsetTop+my-radius+'px'});
    map.hidden=byId('sky-settings').hidden=false;
    // On phones size the signs and their links together. Leave a narrow gutter
    // on either side of Night Flight, between the hologram and the winter tree.
    const plate=horizon<190?26:horizon<230?30:34, flightH=Math.max(34,plate+2);
    const widths={flight:4*type+2,ghost:type===11?42:type===12?46:54,lab:4*type+12};
    const flightX=Math.min(xAt(.444),Math.floor(xAt(.576)-treeTarget()/2-widths.flight/2-2));
    const signX=Math.min(xAt(.306),Math.floor(flightX-(widths.flight+adWidth)/2-2));
    const labY=Math.max(plate/2+4,Math.min(yAt(.15),yAt(.295)-plate-3));
    for(const a of map.children){
      const [x,y]=a.dataset.site.split(',').map(Number);
      const app=inDesktop()?a.dataset.skyApp:null;
      let at=y;
      if(app==='ghost')at=Math.max(.295,.15+26/horizon);
      if(app==='flight')at=Math.max(.62,(my+radius+17)/horizon);
      let tx=xAt(x);
      if(app==='flight')tx=xAt(unit<450?.447:.444);
      if(app==='ghost' && unit<450)tx=Math.round(Math.max(xAt(.754),mx+radius+23));
      let ty=yAt(at),height=Math.max(42,yAt(.78-at)),width='';
      if(phone){
        const icon=phoneIcon();
        width=(widths[app]||icon)+'px';
        height=app==='flight'?flightH:widths[app]?plate:icon;
        if(app==='terminal')ty=Math.min(ty,yAt(.57)-adTop-icon/2-2);
        if(app==='lab')ty=labY;
        if(app==='ghost'){
          tx=Math.max(xAt(.754),Math.ceil(mx+radius+widths.ghost/2+2));
          ty=Math.max(ty,labY+plate+3);
        }
        if(app==='flight'){tx=flightX;ty=Math.max(ty,Math.ceil(my+radius+flightH/2+2));}
      }
      Object.assign(a.style,{left:tx+'px',top:ty+'px',width,height:height+'px'});
    }
    for(const [i,a] of Array.from(signs.children).entries()){
      const [x,y]=a.dataset.sign.split(',').map(Number);
      adCenters[i]=phone && !i?signX:xAt(x);
      Object.assign(a.style,{left:adCenters[i]+'px',top:yAt(y)+'px'});
    }
    signs.hidden=false;
    layers.length=lights.length=stars.length=homes.length=0;
    skyLayer(layer());
    skyline();
    if(xmas) buildPine();
    // Keep a narrow copy of the shore so sampling many strips never copies
    // the whole main canvas or reads back from the active draw target.
    reflection.width=canvas.width;
    reflection.height=Math.ceil((6+(H-horizon)*2.2)*D);
    for(const layer of layers) water.drawImage(layer,-24*D,reflection.height-layer.height);
    if(places){
      const s=sprite('arcade',false);
      water.drawImage(s.c,s.x*D,reflection.height-s.c.height);
    }
    draw(0);
    skyReady();
  }
  // The antlers, red coat and gold runners use separate inks on one type grid.
  function sleigh(t,pass){
    ctx.save();
    const size=Math.max(7.5,Math.min(14,unit/51,horizon/31));
    ctx.font='bold '+size+'px '+Ascii.FAM;
    const cell=ctx.measureText('M').width, row=size*.82;
    const x=xAt(-.25+1.49*pass)-cell*11, y=yAt(.168-.062*Math.sin(pass*Math.PI))+Math.sin(t*1.25)*2;
    const ink=(str,a,b,c)=>letters(ctx,str,x+cell*a,y+row*b,c);
    for(let i=1;i<=13;i++){
      const u=(i/13+t*.48)%1;
      letters(ctx,i%4?'.':'+',x-cell*u*18,y+row*(1.9+Math.sin(i*12)*u),gold,1-u);
    }
    ctx.shadowColor='#080819';ctx.shadowBlur=2;
    ink('o_',4,-1.7,'#fff');ink('/^\\',5,-1.7,'#ff3b52');
    ink('_+_ (o>',1,-.8,'#fff6dc');ink('[#] /@\\_',1,.04,'#ff4260');
    ink('\\________)',0,.9,'#fe5277');ink(' -=======~',0,1.58,gold);
    for(let i=0;i<2;i++){
      const a=12+i*9, beat=t*4.4+i*1.4, b=.32*Math.sin(beat)-i*.42;
      ink('--',a-2,b+.46,gold);ink('YvY',a+3,b-1.6,'#ffe7a0');
      ink('/^>',a+3,b-.8,'#fff1c8');ink('~(__/',a,b,'#ffd28c');
      ink(Math.cos(beat)>0?'/  \\':' \\ /',a+1,b+.8,'#ffe8cd');
      if(i){
        const tx=x+(a+6.3)*cell,ty=y+(b-.25)*row;
        glow(ctx,tx,ty,cell*2,'#ff2849e6');ink('*',a+6,b-.8,'#ff6573');
      }
    }
    ctx.restore();
  }
  function airship(t,pass){
    ctx.save();
    ctx.font='bold '+Math.min(14,Math.max(8,unit/49))+'px '+Ascii.FAM;
    const cell=ctx.measureText('M').width,row=cell*1.46;
    const x=xAt(1.2-1.35*pass)-cell*11,y=yAt(.205)+4*Math.sin(t*.52);
    const ink=(str,a,b,c)=>letters(ctx,str,x+cell*a,y+row*b,c);
    glow(ctx,x+10*cell,y,cell*12,'#213366a0');
    ctx.shadowColor='#031120';ctx.shadowBlur=3;
    ink('.-==========-.',3,-1.5,'#baf4ff');
    ink('/  :        :  \\  /|',2,-.77,cyan);
    ink('<===  GHOST  ====[==|',1,0,'#fff4c4');
    ink('\\__:________:__/  \\|',2,.74,'#a1ceff');
    ink('\\[:::]/',7,1.47,gold);
    if(xmas)for(let i=0;i<7;i++){
      const col=bulbs[i%5], bx=x+cell*(3.45+i*2.35),by=y+row*(1.12+.39*Math.sin(i*Math.PI/3));
      glow(ctx,bx+cell*.5,by+cell*.4,cell*1.4,col+'88');letters(ctx,'*',bx,by,col);
    }
    glow(ctx,x+cell,y+row*.36,cell*2.2,'#ff6165cc');ctx.restore();
  }
  function airTraffic(t,events){
    const round=Math.floor((t+8)/62), p=(t+8)%62;
    if(xmas && p<19){
      sleigh(t,p/19);
      if(events && p>.75)cityEvent('sleigh',round);
    }
    const flightTime=p-(xmas?21:-4);
    if(flightTime>=0 && flightTime<28){
      airship(t,flightTime/28);
      if(events && p>.75 && flightTime>3)cityEvent('airship',round);
    }
    // A narrow passenger jet crosses the gap beneath the airship.
    const leg=(t+16)%37;
    if(leg<26){
      const f=leg/26, x=(W+26*glyph)*f-14*glyph,y=yAt(.41-.174*f);
      ctx.save();ctx.translate(x,y);ctx.rotate(-.08);
      for(let i=1;i<12;i++)letters(ctx,i%3?'_':'.',-glyph*i,-dy*.33,'#c7ebff',.46*(1-i/12));
      ctx.shadowColor='#071323';ctx.shadowBlur=3;
      letters(ctx,'\\',0,-dy*.63,'#ffb45c');letters(ctx,' __',3*glyph,-dy*.65,'#a4e6ff');
      letters(ctx,'[.:::::=>',0,0,'#efffff');letters(ctx,'/_/',2*glyph,dy*.58,cyan);
      ctx.shadowBlur=0;glow(ctx,0,dy*.1,dx*1.4,'#ff4767cc');
      glow(ctx,8.7*glyph,dy*.55,dy,'#a6fbffbd');ctx.restore();
    }
  }
  function residents(t,offset,events){
    const cycle=Math.floor(t/51), age=t%51-35, block=[8,7,46,19,12][cycle%5];
    const shade=RM?0:Math.min(1,Math.max(0,age/1.6),Math.max(0,(8-age)/2.8));
    if(shade && events)cityEvent('blackout',cycle);
    for(const home of homes){
      const {roomX,roomY,span,seed}=home;
      if(hasRoom(home)&&!home.own){
        const x=roomX+offset,y=roomY,w=span*dx;
        const evening=phase===3?.67:1;
        const light=evening*(.82+.18*Math.sin(t*.43+seed));
        ctx.fillStyle='#061328';ctx.fillRect(x-1,y-1,w+2,dy*2+2);
        ctx.globalAlpha=light;ctx.fillStyle=seed%3?'#ffc18a':'#82e5ee';
        ctx.fillRect(x,y,w,dy*1.82);ctx.globalAlpha=1;
        const pace=Math.max(-1,Math.min(1,Math.sin(t*.65+seed)*1.6));
        const person=x+(w-dx)/2+pace*(w-2.6*dx)*.36;
        letters(ctx,'o',person,y,'#151c36');
        letters(ctx,pace>.65?'/|/':'/|\\',person-dx,y+dy*.8,'#151c36');
        ctx.fillStyle='#10203988';ctx.fillRect(x+w*.23,y,1,dy*1.82);
        ctx.fillRect(x,y+dy*1.62,w,dy*.2);
      }
      if(shade && (seed===block || block===19 && seed===11)){
        // Follow each building's outline instead of darkening a rectangle of sky.
        const x=home.x+offset, y=home.y,w=home.width,inset=Math.min(2,Math.floor(w/dx*.18))*dx;
        ctx.globalAlpha=.92*shade*shade*(3-2*shade);ctx.fillStyle='#030a18';
        ctx.fillRect(x+inset,y,w-2*inset,2*dy);
        ctx.fillRect(x,y+2*dy,w,horizon-y-2*dy);
        ctx.globalAlpha=1;
      }
    }
  }
  function signal(t,blackout){
    if(blackout){
      ctx.globalAlpha=blackout;ctx.fillStyle='#01040c';ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
    }
    if(!beacon && !blackout)return;
    const lamp=beaconPoint();
    if(!lamp)return;
    const x=lamp.x+shift,y=lamp.y+tilt;
    const strength=beacon?1:blackout;
    ctx.save();ctx.globalAlpha=strength;
    if(blackout){
      const beam=ctx.createLinearGradient(0,0,0,y);
      beam.addColorStop(0,'#52ffd600');beam.addColorStop(1,'#52ffd646');
      ctx.globalAlpha=blackout;ctx.fillStyle=beam;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-3*dx,0);ctx.lineTo(x+3*dx,0);ctx.fill();
      ctx.globalAlpha=strength;
    }
    glow(ctx,x,y,dx*(4.4+.55*Math.sin(t*1.7)),blackout?'#42ffbfbe':'#ffce7460');
    ctx.textAlign='center';letters(ctx,'*',x,y-dy*.48,'#ecffff',strength);
    if(blackout>.01){
      ctx.font='bold '+Math.max(11,dy*1.25)+'px '+Ascii.FAM;
      letters(ctx,'02:03',x,y-dy*2.7,'#77ffcd',blackout);
    }
    ctx.restore();
  }
  const ghostAd=[
    '  .------.  ',
    ' /        \\ ',
    '|  []  []  |',
    '|    __    |',
    '| /\\    /\\ |',
    '|/  \\__/  \\|'
  ];
  const flightAd=[
    '     /\\     ',
    '    /==\\    ',
    '  _/ || \\_  ',
    '</__ || __\\>',
    '    /__\\    ',
    '    :  :    '
  ];
  function holograms(t){
    const w=adWidth,h=adHeight;
    for(let i=0;i<2;i++){
      const col=i?rose:cyan, art=i?flightAd:ghostAd;
      const x=adCenters[i]+shift,y=yAt(i?.53:.57)+tilt+adTop;
      ctx.save();ctx.translate(x,y);
      glow(ctx,0,h*.45,w*.72,col+'48');
      // Transparent wedge, edge rails, base projector and a scan line.
      ctx.beginPath();ctx.moveTo(-w*.475,0);ctx.lineTo(w*.475,0);
      ctx.lineTo(w*.34,h);ctx.lineTo(-w*.34,h);ctx.fillStyle='#06132ce6';ctx.fill();
      ctx.strokeStyle=col+'82';ctx.lineWidth=1;ctx.closePath();ctx.stroke();
      ctx.fillStyle=col+'36';
      for(let k=1;k<h;k+=4){
        const half=w*(.46-.13*k/h);
        ctx.fillRect(-half,k,2*half,1);
      }
      ctx.fillStyle=col;ctx.fillRect(-w*.25,h,w*.5,1.5);
      ctx.fillStyle=col+'54';ctx.fillRect(-w*.34,(t*.29+i*.54)%1*h,w*.68,1.2);
      ctx.textAlign='center';ctx.font='bold '+Math.min(h*.18,w*.104)+'px '+Ascii.FAM;
      ctx.shadowColor=col;ctx.shadowBlur=4;
      for(let j=0;j<art.length;j++){
        letters(ctx,art[j],0,h*(.05+j*.143+.016*Math.sin(t*1.7+i)),i?'#ff8cc2':'#9dfbff');
      }
      ctx.restore();
    }
  }
  function railcar(t,upper){
    const n=upper?3:4, width=9*glyph, length=n*width;
    const position=upper?(t/27+.59)%1:1-(t/19+.23)%1;
    const x=(W+length)*position-length, y=upper?yAt(.818)-dy:horizon-dy*1.8;
    const col=upper?'#ff76ac':'#79fbff', head=x+(upper?length:0);
    ctx.fillStyle='#051120';ctx.fillRect(x,y,length,dy);
    ctx.fillStyle=col;ctx.fillRect(x,y+dy*.84,length,1.5);
    for(let i=0;i<n;i++){
      const p=x+width*i;
      ctx.fillStyle=col;ctx.fillRect(p+1,y,width-2,1.2);
      letters(ctx,'|[     ]|',p,y,col);
      letters(ctx,i%2?'HH HH':'HHH H',p+2*glyph,y,upper?'#ffe9b5':'#9ccfff',.87);
    }
    glow(ctx,head,y+dy*.55,dy*1.8,'#fff3b8c2');
    letters(ctx,upper?'>':'<',head-glyph*.5,y,'#ffffcd');
  }
  function transit(t){
    const y=horizon-dy*1.8;
    ctx.fillStyle='#061322';ctx.fillRect(0,y+dy*.82,W,dy*.4);
    for(let x=0;x<W;x+=dx*9){
      letters(ctx,'====-====',x,y+dy*.7,'#4ba5c3',.78);
      letters(ctx,'\\|/',x,y+dy*1.1,gold,.67);
    }
    railcar(t,false);
  }
  // A printed fir with four tiers and a garland. Cache the tiny branches.
  let trunk,topOfTree,treeH,treeW;
  const bulbs=['#ff5781','#fff195','#43ffdf','#ffac49','#a89eff'];
  function buildPine(){
    trunk=xAt(.576);treeH=Math.round(Math.min(horizon*.4,unit*.29));
    treeW=Math.round(treeH*.66);topOfTree=horizon-treeH-dy*1.35;
    const top=inDesktop() && W<760?Math.max(my+radius+2,topOfTree-4):topOfTree-4;
    Object.assign(treeLink.style,{left:trunk+'px',top:top+'px',width:treeTarget()+'px',height:treeH+'px'});
    tree.width=treeW*D;tree.height=treeH*D;
    const g=tree.getContext('2d');
    g.setTransform(D,0,0,D,treeW*.5*D,0);
    const step=treeW/32,row=treeH*.027;
    g.font='bold '+(row*1.27)+'px '+Ascii.FAM;
    g.textBaseline='top';
    g.fillStyle='#45283a';g.fillRect(-step*2,treeH*.89,step*4,treeH*.11);
    for(let i=0;i<4;i++){
      const n=6+i*3;
      for(let j=0;j<=n;j++){
        const width=(j+.6)*step, y=treeH*(.04+i*.154)+j*row*.93;
        g.fillStyle='#04282c';g.fillRect(-width,y,width*2,row);
        for(let l=-j;l<=j;l++){
          const v=hs(i*51+j,l),edge=Math.abs(l)===j;
          const c=edge?'#d1ffff':v>.75?'#77feda':v>.38?'#21c695':'#07897d';
          letters(g,edge?(l<0?'/':'\\'):v>.75?'*':'A',l*step-step*.5,y,c);
        }
        if(j>2 && j%5===0){
          for(let l=-j+1;l<j;l+=3){
            const r=hs(i*77+j,l), c=bulbs[Math.floor(r*5)];
            const x=l*step,ty=y+row*(1.15-(l/j)**2);
            glow(g,x,ty,step*3.1,c+'bb');
            g.fillStyle=c;g.beginPath();g.arc(x,ty,step*.68,0,Math.PI*2);g.fill();
          }
        }
      }
    }
  }
  function festive(t){
    const x=trunk+shift, y=topOfTree+tilt;
    for(const [a,b,low,high] of [[.078,.305,.61,.41],[.305,.472,.41,.69],[.689,.865,.66,.34],[.865,1.08,.34,.52]]){
      const count=Math.ceil(unit*(b-a)/(dx*1.9));
      for(let i=0;i<count;i++){
        const f=i/count, bx=xAt(a+(b-a)*f)+shift,by=yAt(low+(high-low)*f+.065*Math.sin(Math.PI*f))+tilt;
        const c=bulbs[i%5];
        glow(ctx,bx,by,dx*(1.5+.45*Math.sin(t*2+i)),c+'b0');
        ctx.fillStyle=c;ctx.fillRect(bx-1.5,by-1.5,3,3);
      }
    }
    glow(ctx,x,y+treeH*.6,treeH*.53,'#10ffb55a');
    ctx.drawImage(tree,x-treeW/2,y,treeW,treeH);
    glow(ctx,x,y,dy*(2.45+.22*Math.sin(t*2)), '#ffb500e6');
    ctx.save();ctx.translate(x,y);ctx.fillStyle='#fff5a8';ctx.beginPath();
    for(let i=0;i<10;i++){
      const r=dy*(i%2?.42:1.04);ctx.lineTo(Math.sin(i*Math.PI/5)*r,-Math.cos(i*Math.PI/5)*r);
    }
    ctx.fill();ctx.restore();
    for(let i=0;i<18;i++)letters(ctx,'=',x+Math.sin(i*12+t)*dx*(.4+i*.12),horizon+i*2,i%3?gold:cyan,.52-i*.022);
  }
  function atmosphere(t,ms){
    if(conditions===5){
      for(let i=0;i<W*.165;i++){
        const p=hs(i,33), x=(W+hs(i,88)*W+t*8+9*Math.sin(i+t*(.4+p)))%W;
        const y=(hs(i,17)*H+t*(12+p*38))%H;
        if(p>.935)letters(ctx,'*',x,y,'#ffffff',.9);
        else {ctx.fillStyle=p>.44?'#e7fcffcb':'#cae5ff78';ctx.fillRect(x,y,1+p*1.35,1+p*1.35);}
      }
    }
    if(conditions===2||conditions===3){
      const fog=conditions===2;
      for(let j=0;j<(fog?3:1);j++){
        const w=j*2.7+t*.19,x=xAt(.56+Math.cos(w)*.4),y=yAt(.60+Math.sin(w)*.18);
        ctx.save();ctx.translate(x,y);ctx.scale(1,.26);
        glow(ctx,0,0,Math.max(unit*.72,240),fog?'#a1cbff7a':'#5f58a36a');ctx.restore();
      }
      // A slow, local cloud glow avoids full-frame lightning flashes.
      const k=t%13;
      if(!RM&&!fog&&k<2.6){
        const x=xAt(.22+.55*hs(3,Math.floor(t/13)));
        ctx.globalAlpha=Math.sin(k/2.6*Math.PI)**4;
        glow(ctx,x,yAt(.22),unit*.38,'#cccaff95');
        ctx.globalAlpha=1;
      }
    }
    if(!RM && (conditions===1||conditions===3)){
      const storm=conditions===3;
      for(let i=0;i<W*(storm?.19:.075);i++){
        const y=(hs(i,30)*H+ms*(storm?.48:.14+.15*hs(i,7)))%H;
        letters(ctx,'/',(hs(i,8)*W-y*.29+W)%W,y,'#afecff',.1+.2*hs(i,3));
      }
    }
  }
  function draw(ms){
    if(!W || !H || ms-last<32 && ms)return;
    if(ms && !RM && inDesktop() && city.inert)return;
    const events=!!ms && !RM;
    last=ms;
    ms=RM?0:ms||performance.now();
    const t=ms*.001,now=Date.now(), age=festival(now);
    const dark=(ms-darkAt)*.001, fade=Math.max(0,Math.min(1,dark/.7,(3.7-dark)/1.8));
    const blackout=fade*fade*(3-2*fade);
    const offline=dark<2.6;
    if(hero.classList.contains('city-offline')!==offline)hero.classList.toggle('city-offline',offline);
    const minute=Math.floor(now/30000);
    if(minute!==lastMinute){
      lastMinute=minute;
      const before=phase;climate();
      if(before!==phase){W=0;resize();return;}
    }
    pan+=(target-pan)*.115;pitch+=(targetY-pitch)*.1;
    const here=inDesktop(), width=here?Math.min(1,W/820):0;
    const fraction=trip?Math.max(0,Math.min(1,(ms-trip.start)/680)):1;
    const ease=fraction*fraction*(3-2*fraction), destination=districts[space].offset;
    const nudge=trip?Math.sign(destination-trip.from)*Math.sin(Math.PI*ease)*width:0;
    if(trip){
      drift=trip.from+(destination-trip.from)*ease;
      if(fraction===1)trip=null;
    }
    const offset=i=>Math.round(Math.max(-22,Math.min(22,
      -pan*[1,4,8,15,22][i]*Math.min(1,W/820)+nudge*[1,4,7,14,20][i])))-24;
    const offsetX=offset(3)+24,offsetY=Math.round(-pitch*Math.min(9,horizon*.017));
    if(shift!==offsetX){shift=offsetX;city.style.setProperty('--pan',shift+'px');}
    if(tilt!==offsetY){tilt=offsetY;city.style.setProperty('--tilt',tilt+'px');}
    ctx.setTransform(D,0,0,D,0,0);
    ctx.font='bold '+(dy*.94)+'px '+Ascii.FAM;ctx.textBaseline='top';
    const power=window.DKArrival?.progress??1;
    for(let i=0;i<layers.length;i++){
      const layer=layers[i], vertical=i>0 && i<4?Math.round(tilt*i/3):0;
      ctx.save();ctx.translate(0,vertical);
      const slide=here && (i===1 || i===2)?Math.round(drift*Math.min(140,unit*.17)*i*.5):0;
      const x0=offset(i)+24+slide;
      if(i&&power<1)ctx.globalAlpha=.16+.84*Math.min(1,Math.max(0,power*2.15-i*.28));
      if(slide){
        // Wrap the cached strip instead of rebuilding thousands of glyphs.
        ctx.drawImage(layer,24*D,0,W*D,layer.height,x0,0,W,layer.height/D);
        if(x0)ctx.drawImage(layer,24*D,0,W*D,layer.height,x0-Math.sign(x0)*W,0,W,layer.height/D);
      }else ctx.drawImage(layer,x0-24,0,layer.width/D,layer.height/D);
      ctx.globalAlpha=1;
      if(!i){
        for(const {x,y} of stars)letters(ctx,'+',x,y,'#ddfaff',.5+.45*Math.sin(t*2+x));
        if(pointer)glow(ctx,pointer.x,pointer.y,Math.min(170,unit*.25),'#8efaff25');
        if(age<-4)nightSky(t);
        if(here && age<-4){
          if(trip)desktopSky(trip.previous,1-ease,t);
          desktopSky(space,ease,t);
        }
        if(!blackout)fireworks(age);
      }
      if(i===1 && age<-4)airTraffic(t,events && t>.45 && !blackout);
      if(i===3){
        railcar(t,true);
        if(places&&power>=1)lively(t,offset(i)+24);
        residents(t,offset(i)+24,events && !blackout && age<-4);
      }
      if(i===2 || i===3){
        const way=i===2?1:-1;
        const p=(t*.045+(i===2?.37:.16))%1;
        const x=xAt(way===1?p*1.7-.58:1.08-p*1.65),y=yAt(i===2?.51:.65)+12*Math.sin(2*t+i);
        const col=i===2?rose:cyan;
        for(let j=1;j<11;j++)letters(ctx,'=',x-j*dx*way,y,col,1-j/11);
        glow(ctx,x,y+dy/2,18,col+'90');letters(ctx,way===1?'=>>':'<<=',x-dx,y,'#f4fcff');
      }
      for(const light of lights)if(light.depth+1===i){
        const x=slide?((light.x+x0)%W+W)%W:light.x+x0,y=light.y;
        if(power<1){
          const age=power-(Math.abs(x/W-.6)+light.depth*.13);
          if(age<0)continue;
          if(age<.18)glow(ctx,x,y,18,'#95ffeda8');
        }
        if(Math.sin(x+4*t)>.68)glow(ctx,x,y,8,light.col+'99');
        if(pointer){
          const proximity=Math.max(0,1-Math.hypot(x-pointer.x,y+vertical-pointer.y)/108);
          if(proximity){ctx.globalAlpha=proximity;glow(ctx,x,y,48,'#63f9ffbb');ctx.globalAlpha=1;}
        }
      }
      ctx.restore();
    }
    if(places)hall(t);
    transit(t);
    // Mirror horizontal strips of the rendered letters. The ripples grow towards the viewer.
    const sea=H-horizon;
    ctx.fillStyle='#030d19';ctx.fillRect(0,horizon,W,sea+1);
    ctx.imageSmoothingEnabled=false;
    for(let y=0;y<sea;y+=2){
      const k=y/sea;
      const wobble=(Math.sin(y*.97+t*2)+Math.sin(y*2.1-t*3)+Math.sin(y*.43-t))*k*9;
      ctx.globalAlpha=(.75-.58*k)*(.55+.45*hs(y,2));
      ctx.drawImage(reflection,0,reflection.height-Math.ceil((4+y*2.2)*D),reflection.width,Math.ceil(3*D),wobble,horizon+y,W,2);
    }
    ctx.globalAlpha=1;
    for(let i=0;i<105;i++){
      const y=horizon+sea*hs(6,i);
      const x=mx+unit*(hs(9,i)-.5)*.24+9*Math.sin(t+i);
      letters(ctx,i%3?'-':'=',x,y,gold,(.4+.3*Math.sin(i+3*t))*(H-y)/sea);
    }
    if(xmas)festive(t);
    holograms(t);
    atmosphere(t,ms);
    transmission(t);
    signal(t,blackout);
  }
  // Draw the same skyline full-window for the approach, with nearer buildings
  // moving out of the way faster. The game takes over with a real WebGL camera.
  let flight;
  function cancelFlight(){
    if(!flight)return;
    cancelAnimationFrame(flight.frame);
    clearTimeout(flight.timer);
    flight.screen.remove();flight=null;
  }
  function enter(event){
    if(RM||event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!W||!H)return;
    event.preventDefault();
    if(flight)return;
    const screen=document.createElement('canvas'), g=screen.getContext('2d');
    const href=event.currentTarget.href, rect=canvas.getBoundingClientRect();
    const market=event.currentTarget===treeLink;
    const fx=market?trunk:mx,fy=market?topOfTree+treeH*.43:horizon*.55;
    const w=innerWidth,h=innerHeight, duration=870;
    screen.width=w*D;screen.height=h*D;
    screen.setAttribute('aria-hidden','true');
    screen.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:500;background:#030610';
    document.body.append(screen);
    flight={screen,timer:setTimeout(()=>location.assign(href),duration)};
    screen.style.opacity='0';
    const start=performance.now();
    function fly(now){
      const f=Math.min(1,(now-start)/duration), k=f*f*(3-2*f);
      g.setTransform(D,0,0,D,0,0);
      g.fillStyle='#030610';g.fillRect(0,0,w,h);
      const x=(rect.left+fx)*(1-k)+w*.5*k, y=(rect.top+fy)*(1-k)+h*.5*k;
      for(let i=0;i<layers.length;i++){
        const s=1+f*f*(Math.max(1.8,h/H)+i*i*.49);
        g.drawImage(layers[i],x-(fx+24+pan*(i*4+1))*s,y-fy*s,layers[i].width/D*s,layers[i].height/D*s);
      }
      if(market){
        const s=1+f*f*3.1;
        g.drawImage(tree,x-treeW*.5*s,y-treeH*.43*s,treeW*s,treeH*s);
      }
      g.setTransform(1,0,0,1,0,0);
      screen.style.opacity=String(Math.min(1,f*6));
      g.fillStyle='rgba(3,6,16,'+Math.max(0,(k-.7)/.3)+')';g.fillRect(0,0,screen.width,screen.height);
      if(f<1)flight.frame=requestAnimationFrame(fly);
    }
    flight.frame=requestAnimationFrame(fly);
  }
  for(const a of hero.querySelectorAll('a[href*="entry=city"]'))a.addEventListener('click',enter);
  addEventListener('pageshow',e=>{
    cancelFlight();
    if(e.persisted){syncSeason();draw(0);}
  });
  addEventListener('keydown',e=>{if(e.key==='Escape')cancelFlight();});
  if(!RM){
    hero.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse')return;
      const rect=canvas.getBoundingClientRect();
      target=Math.max(-1,Math.min(1,2*(e.clientX-rect.left)/W-1));
      targetY=Math.max(-1,Math.min(1,2*(e.clientY-rect.top)/H-1));
      pointer={x:e.clientX-rect.left,y:e.clientY-rect.top};
    });
    hero.addEventListener('pointerleave',()=>{target=targetY=0;pointer=null;});
  }
  if(RM)for(const a of hero.querySelectorAll('a[href*="entry=city"]'))a.href+='&lite=1';
  setupCity();resize(); DK.onResize(resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  DK.loop(canvas,draw);
})();
