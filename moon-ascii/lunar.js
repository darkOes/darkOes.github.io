/* MOON 2.0 — orbital approach, surface trail and a view back home. */
(() => {
  'use strict';
  const qs=new URLSearchParams(location.search), os=qs.get('embed')==='os';
  if(qs.has('embed')&&!os)return;
  const $=id=>document.getElementById(id), pl=document.documentElement.lang==='pl';
  const t=(en,polish)=>pl?polish:en, lang=pl?'pl':'en', embedded=os&&window!==window.parent;
  const canvas=$('space'), ctx=canvas.getContext('2d'), nav=$('lunarNav'), controls=$('flightControls');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const names={
    moon:'ASCII',orbit:t('Orbit','Orbita'),station:t('Station','Stacja'),walk:t('Surface','Spacer'),
    earth:t('Earth','Ziemia'),memories:t('Memories','Pamięć'),return:t('Return','Powrót')
  };
  const icons=[
    'M5 5H2V19H5M19 5H22V19H19M15 5L9 19',
    'M20 6A9 9 0 1 1 7 4M2 19Q-2 15 13 6T19 11T2 19M11 12H13',
    'M9 8H15V16H9ZM3 5H6V19H3ZM18 5H21V19H18ZM6 12H9M15 12H18',
    'M2 19L10 6L14 12L17 9L22 19ZM7 11L11 13L13 11',
    'M3 12A9 9 0 1 1 21 12A9 9 0 1 1 3 12M4 10H20M12 3Q3 12 12 21Q21 12 12 3',
    'M4 3H20V21H4ZM8 9H16M8 13H16M8 17H12'
  ];
  const routes=Object.keys(names), valid=id=>Object.hasOwn(names,id);
  const destination=id=>{
    const url=new URL(location.href);
    url.searchParams.set('mode',id);url.searchParams.set('lang',lang);
    return url.href;
  };
  const route=(id,label=names[id])=>`<a href="${destination(id)}" data-view="${id}">${label}</a>`;
  const across=os?'&embed=os':'';
  const terminal='../?boot=terminal&dk-lang='+lang, home='../?boot=city&dk-lang='+lang;
  const roof='../night-flight/?entry=orbit&lang='+lang+across;
  const galaxy='../universe/?lang='+lang+'&mode=galaxy'+across;
  nav.setAttribute('aria-label',t('Moon views','Widoki Księżyca'));
  nav.innerHTML=routes.slice(0,6).map((id,i)=>route(id,`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[i]}"/></svg>${names[id]}`)).join('');
  $('lunarExit').innerHTML=`<a href="${galaxy}">✦ ${t('Galaxy','Galaktyka')} ↗</a>
    <a href="${roof}">${t('Night Flight rooftop','Dach Night Flight')} ↗</a>
    <a href="${terminal}" data-terminal>↩ Terminal</a>
    ${route('return','↩ '+t('Desktop','Pulpit'))}`;
  nav.hidden=$('lunarExit').hidden=false;
  const read=k=>{try{return localStorage.getItem(k);}catch{return null;}};
  const seen=new Set(), marks=['moon','orbit','dock','station','walk','earth','stone','echo','lunar-relay','return'];
  for(const name of marks)if(read('dk-found-'+name)==='1')seen.add(name);
  function found(id){
    if(seen.has(id))return;
    seen.add(id);
    try{localStorage.setItem('dk-found-'+id,'1');}catch{}
  }
  function finish(type){
    if(embedded)window.parent.postMessage({type},location.origin);
    else location.assign(type==='dk-home'?home:terminal);
  }
  let mode='', clock=0, angle=0, zoom=1, selected=0, timer=0, stamp=0, lastHUD='';
  let ship, walker, chosen=0, drag=null, arrival=0, raf=0, visible=true;
  const keys=new Set(), held=new Map();
  const down=key=>keys.has(key)||(held.size>0&&[...held.values()].includes(key));
  const hud=value=>{if(lastHUD!==value)$('missionReadout').textContent=lastHUD=value;};
  const message=text=>{$('message').textContent=text;};
  const ink='#071422', ice='#76f4ed', white='#e5f3ff', amber='#ffce80', steel='#58728f';
  const TAU=Math.PI*2;
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  function ellipse(x,y,rx,ry,c,stroke=false,width=1,rot=0){
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot,0,TAU);
    if(stroke){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke();}
    else{ctx.fillStyle=c;ctx.fill();}
  }
  function path(points,c,width=0){
    ctx.beginPath();ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    if(width){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke();}
    else{ctx.fillStyle=c;ctx.closePath();ctx.fill();}
  }
  const line=(x,y,u,v,c,w=1)=>path([x,y,u,v],c,w);
  const dot=(x,y,r,c)=>ellipse(x,y,r,r,c);
  function text(str,x,y,size,c=white,align='center'){
    ctx.fillStyle=c;ctx.textAlign=align;ctx.font='bold '+size+'px Consolas, monospace';ctx.fillText(str,x,y);
  }
  function gradient(y,h,...colors){
    const g=ctx.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function halo(x,y,r,c){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');
    rect(x-r,y-r,2*r,2*r,g);
  }
  let seed=127;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const stars=Array.from({length:540},()=>[random()*1200,random()*650,.4+random()**4*2.7]);
  const rubble=Array.from({length:148},()=>[random()*1350,random(),random()**2]);
  const motion=()=>reduced?0:clock;
  function sky(offset=0){
    rect(0,0,1200,650,gradient(0,650,'#01040d','#07122b','#123858'));
    halo(185,417,480,'#34458475');halo(870,425,512,'#16646550');
    for(const [x,y,r] of stars){
      const sx=(x-offset*r%1200+1200)%1200;
      rect(sx,y,r,r,r>2?white:'#68869f');
      if(r>2.95){line(sx-6,y+1,sx+8,y+1,'#c7e4ff91');line(sx+1,y-6,sx+1,y+8,'#c7e4ff91');}
    }
  }

  // A small equirectangular map sampled through a spherical projection.
  // Cache normals, shading and longitude per pixel. Only rotation resamples it.
  let globe,texture,sphere,projection,longitude=-1;
  function planet(){
    const map=document.createElement('canvas');map.width=720;map.height=360;
    const c=map.getContext('2d',{willReadFrequently:true});
    c.fillStyle='#175baf';c.fillRect(0,0,720,360);
    function land(points,color){
      c.beginPath();points.forEach(([lon,lat])=>c.lineTo(360+lon*2,180-lat*2));
      c.closePath();c.fillStyle=color;c.fill();c.strokeStyle='#52b7ba';c.lineWidth=2;c.stroke();
    }
    land([[-167,65],[-149,71],[-115,72],[-95,78],[-61,63],[-68,47],[-81,31],[-82,24],[-94,28],[-84,10],[-76,8],[-82,6],[-104,18],[-119,31],[-126,49],[-149,61],[-164,55]],'#4e9677');
    land([[-82,9],[-69,13],[-49,2],[-34,-7],[-43,-24],[-55,-35],[-66,-55],[-75,-40],[-71,-18],[-81,-5]],'#3f9467');
    land([[-17,17],[-6,35],[11,37],[34,30],[44,12],[51,11],[41,-9],[32,-30],[20,-35],[11,-17],[9,1],[-9,6]],'#b69b6b');
    land([[-10,37],[-8,45],[8,55],[6,70],[27,71],[41,65],[70,72],[104,76],[139,70],[178,67],[169,55],[151,60],[134,46],[121,38],[122,26],[107,19],[109,9],[101,3],[92,22],[86,21],[78,7],[66,24],[55,25],[46,13],[37,32],[30,42],[17,39],[8,45]],'#5a956e');
    land([[113,-22],[128,-12],[141,-17],[146,-10],[154,-26],[147,-39],[132,-31],[115,-35]],'#ab8560');
    land([[-74,78],[-45,84],[-16,78],[-21,66],[-42,59],[-56,67]],'#abd4e2');
    land([[-180,-72],[-110,-76],[-44,-67],[10,-71],[86,-67],[160,-72],[180,-65],[180,-90],[-180,-90]],'#adcada');
    for(let i=0;i<1900;i++){
      const x=random()*720,y=random()*360,sz=2+random()*11;
      c.beginPath();c.ellipse(x,y,sz,random()*2.2,-.55+random()*.85,0,TAU);
      c.fillStyle=i%4?'#d8fbff48':'#f7ffff90';c.fill();
    }
    texture=c.getImageData(0,0,720,360).data;
    globe=document.createElement('canvas');globe.width=globe.height=360;
    sphere=globe.getContext('2d').createImageData(360,360);
    projection=[];
    for(let j=0;j<360;j++)for(let i=0;i<360;i++){
      const x=(i-179.5)/180,y=(j-179.5)/180,z=Math.sqrt(1-x*x-y*y);
      if(!Number.isFinite(z))continue;
      const lon=Math.floor(Math.atan2(x,z)*720/TAU+360),lat=Math.floor(180+360*Math.asin(y)/Math.PI);
      const sun=clamp(-.67*x-.44*y+.52*z,0,1);
      const rim=(1-z)**3;
      projection.push((j*360+i)*4,lat*720,lon,.075+Math.sqrt(sun)*1.13,rim);
    }
  }
  function earth(x,y,r,turn=0){
    if(!globe)planet();
    const rot=(Math.round(turn*2)%720+720)%720;
    if(rot!==longitude){
      longitude=rot;
      const buf=sphere.data;
      for(let i=0;i<projection.length;i+=5){
        const p=projection[i],q=(projection[i+1]+(projection[i+2]+rot)%720)*4,b=projection[i+3],rim=projection[i+4];
        buf[p]=texture[q]*b+rim*92;
        buf[p+1]=texture[q+1]*b+rim*193;
        buf[p+2]=texture[q+2]*b+rim*235+13;
        buf[p+3]=255;
      }
      globe.getContext('2d').putImageData(sphere,0,0);
    }
    halo(x,y,r*1.52,'#389cff8a');ctx.drawImage(globe,x-r,y-r,2*r,2*r);
    ellipse(x,y,r,r,'#79daffab',true,1.8);
  }
function horizon(offset=0,base=492){
    for(let i=0;i<3;i++){
      const points=[0,680];
      for(let x=0;x<=1210;x+=10){
        const q=x+offset*(.09+i*.18);
        const ridge=Math.sin(q*.015+i*2)*22+Math.cos(q*.031+i)*12+Math.sin(q*.202)*3;
        points.push(x,base-92+i*42+ridge);
      }
      points.push(1210,680);
      path(points,['#465b73','#344860','#1d2b3c'][i]);
      path(points.slice(2,-2),['#a0b7c8','#617790','#546573'][i],2);
    }
    rect(0,base,1200,650-base,gradient(base,650-base,'#99a8b7','#68788e','#263448'));
    for(const [x,y,r] of rubble){
      const size=(5+y*49)*(.15+r),sx=(x-offset*(.7+y*.69)%1350+1350)%1350-75;
      const sy=base+6+y*(658-base);
      ellipse(sx,sy,size,size*.2,'#192639bb');
      ellipse(sx,sy+size*.088,size*.93,size*.15,'#afbcc796');
      if(r>.74){
        path([sx-size*.7,sy,sx-size*.22,sy-size*.42,sx+size*.4,sy-size*.34,sx+size*.8,sy],ink);
        path([sx-size*.7,sy,sx-size*.22,sy-size*.42,sx+size*.4,sy-size*.34,sx,sy-size*.28],'#95aec4');
      }
    }
  }
  function module(x,y,w,h){
    rect(x,y,w,h,gradient(y,h,'#bed2dc','#788da8','#2e455f','#101d31'));
    for(let i=x+6;i<x+w;i+=29)rect(i,y,3,h,'#0e20358a');
    rect(x,y+h-5,w,5,ink);
  }
  function array(x,y,w,h){
    rect(x,y,w,h,'#244783');rect(x,y,w,4,white);
    for(let i=0;i<=w;i+=18)rect(x+i,y,2,h,'#5394b9');
    for(let j=12;j<h;j+=12)rect(x,y+j,w,2,'#122651');
    rect(x,y+h,w,4,amber);
  }
  const port={x:796,y:272};
  function portView(){
    const {x,y}=port;
    ctx.save();ctx.translate(x,y);
    rect(194,-194,12,392,steel);array(58,-195,288,57);array(58,142,288,57);
    for(const r of [112,100,80])ellipse(199,0,r*.6,r,r===112?'#94afbc':steel,true,r===100?18:5);
    for(let i=0;i<12;i++){
      const a=i*TAU/12+motion()*.13;
      line(199,0,199+Math.cos(a)*57,Math.sin(a)*97,'#617b8a',5);
      dot(199+Math.cos(a)*65,Math.sin(a)*108,3,ice);
    }
    module(26,-38,244,76);module(95,-58,54,116);module(264,-26,56,52);
    rect(153,-21,92,28,ink);text('SELENE',198,1,20,white);
    line(285,-21,323,-104,white,3);dot(323,-104,5,amber);
    rect(0,-29,41,58,ink);rect(6,-28,6,56,ice);rect(25,-35,7,70,steel);
    for(const side of [-1,1]){
      line(-13,side*52,11,side*35,ice,4);
      line(-13,side*52,-49,side*52,ice,4);
    }
    halo(0,0,77,'#2fffe875');
    ctx.restore();
  }
  function craft(x,y,scale,flame){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    if(flame){
      halo(-37,0,45,'#00edffad');
      path([-19,-10,-87-motion()%1*21,0,-19,10],ice);
      path([-21,-6,-64,0,-21,6],white);
    }
    path([18,0,-28,-39,-38,-38,-25,-6,-26,6,-38,38,-28,39],steel);
    path([-41,-11,11,-14,39,-6,39,6,11,14,-41,11],white);
    path([-41,4,35,3,11,14,-41,11],'#536989');
    rect(-47,-13,15,26,ink);rect(-47,-11,4,22,amber);
    rect(-18,-16,8,31,'#df843c');
    path([0,-10,15,-9,30,-3,4,-3],ink);
    rect(3,-9,10,3,ice);rect(38,-6,6,12,steel);
    ctx.restore();
  }
  function approach(dt){
    if(ship.docked)return;
    const dx=Number(down('right'))-Number(down('left'));
    const dy=Number(down('up'))-Number(down('down'));
    const near=Math.hypot(ship.x-port.x,ship.y-port.y)<110;
    // Local tangential / radial motion, with orbital drift and damped thrusters.
    const n=.019,brake=down('space');
    ship.vx+=(dx*319+2*n*ship.vy)*dt;
    ship.vy+=(-dy*319-2*n*ship.vx+3*n*n*(ship.y-port.y))*dt;
    const drag=brake?10:near?5.7:1.75;
    ship.vx*=Math.exp(-drag*dt);ship.vy*=Math.exp(-drag*dt);
    ship.x=clamp(ship.x+ship.vx*dt,66,port.x-40);
    ship.y=clamp(ship.y+ship.vy*dt,62,495);
    if(ship.x===port.x-40&&ship.vx>0)ship.vx=0;
    ship.d=Math.hypot(ship.x+40-port.x,ship.y-port.y);
    ship.speed=Math.hypot(ship.vx,ship.vy);
    ship.ready=ship.d<63 && ship.speed<45;
    const button=$('dock');
    if(button.dataset.ready!==String(ship.ready)){
      button.dataset.ready=String(ship.ready);
      button.classList.toggle('primary',ship.ready);
      button.textContent=ship.ready?t('E · Dock','E · Dokuj'):t('E · Approach','E · Podejście');
    }
    hud(t('Port ','Port ')+Math.round(ship.d*.15)+' m · '+(ship.speed*.15).toFixed(1)+' m/s · '+
      (Math.abs(ship.y-port.y)<24?'✓':ship.y>port.y?'↑':'↓'));
  }
  function dock(){
    if(ship.docked)return go('station');
    if(!ship.ready){
      message(ship.d>=63?t('Move the nose of your ship into the turquoise brackets.','Wprowadź dziób statku między turkusowe znaczniki.'):
        t('Release the thrusters or hold the brake.','Puść silniki lub przytrzymaj hamulec.'));
      return;
    }
    Object.assign(ship,{docked:true,x:port.x-42,y:port.y,vx:0,vy:0});
    found('dock');hud(t('Docked · 00 m/s','Zadokowano · 00 m/s'));
    message(t('Pressure equalised. A new memory is available.','Ciśnienie wyrównane. Odblokowano wspomnienie.'));
    $('dock').textContent=t('E · Enter station','E · Wejdź na stację');
  }
  function drawOrbit(){
    sky(motion()*.8+ship.x*.009);earth(180,137,68);
    halo(607,697,480,'#8bd9ff45');
    ctx.save();ctx.beginPath();ctx.arc(582,2580,2040,0,TAU);ctx.clip();
    rect(0,536,1200,120,gradient(535,106,'#e5e9f2','#707d94','#32405a'));
    for(const [x,y,r] of rubble){
      const cx=(x+1350-motion()*6%1350)%1350,cy=543+y*120;
      ellipse(cx,cy,r*53,r*9,'#354861');ellipse(cx,cy+r*3,r*49,r*7,'#c7d4d852');
    }
    ctx.restore();
    portView();
    if(!ship.docked){
      ctx.setLineDash([12,10]);line(ship.x+35,ship.y,port.x,port.y,'#72eee99c',2);ctx.setLineDash([]);
      ellipse(port.x-49,port.y,42,42,ship.ready?ice:'#a1dacf79',true,3);
      if(ship.ready)text(t('DOCK','DOKUJ'),port.x-58,port.y-75,25,ice);
    }
    craft(ship.x,ship.y,1,!ship.docked && down('right'));
  }
  const stations=['walk','earth','memories'];
  function drawStation(){
    sky(.5*motion());earth(673,240,174,90);
    horizon(0,565);
    for(let side of [-1,1]){
      const root=side<0?0:1200;
      ctx.save();ctx.translate(root,0);ctx.scale(-side,1);
      path([0,0,374,0,206,93,142,387,295,503,0,575],'#162131');
      path([368,0,205,94,140,389,295,505],'#60849c',12);
      path([318,0,171,87,107,394,249,519],ink,31);
      path([173,91,112,381],ice,4);
      for(let j=0;j<7;j++)rect(36,161+18*j,44,6,j%3?steel:amber);
      ctx.restore();
    }
    path([0,0,1200,0,985,69,215,69],ink);
    rect(325,59,550,4,steel);text('SELENE   /   07',600,39,23);
    path([0,650,0,494,252,425,948,425,1200,494,1200,650],'#26384c');
    rect(128,452,944,169,ink);
    stations.forEach((v,i)=>{
      const x=150+i*303,active=chosen===i;
      rect(x,468,279,128,active?'#214353':'#112538');
      rect(x,468,279,5,active?ice:steel);
      rect(x+18,487,31,9,active?ice:amber);
      text('0'+(i+1),x+240,505,21,steel);
      text(names[v].toUpperCase(),x+139,558,30,active?ice:white);
    });
  }
const sites=[
    {id:'stone',x:440,name:t('Basalt sample','Próbka bazaltu'),
      line:t('Under the stone you find a piece of glass. It catches the whole Earth in a single blue dot.',
        'Pod kamieniem leży grudka szkła. Cała Ziemia odbija się w niej jako niebieska kropka.')},
    {id:'echo',x:1020,name:t('Radio beacon','Radiolatarnia'),
      line:t('The beacon plays four seconds of a tram bell. Someone recorded it before launch.',
        'Radiolatarnia odtwarza cztery sekundy dzwonka tramwaju. Ktoś nagrał go przed startem.')},
    {id:'lunar-relay',x:1590,name:t('Solar relay','Przekaźnik'),
      line:t('A lamp blinks on the station. Your footsteps have reached the flight recorder.',
        'Na stacji miga lampa. Odgłos Twoich kroków dotarł do rejestratora lotu.')}
  ];
  const nearest=()=>sites.find(s=>Math.abs(s.x-walker.x)<86 && walker.height<25);
  function jump(){
    if(walker.height===0){walker.vy=217;start();}
  }
  function inspect(){
    const site=nearest();
    if(!site)return message(t('Stand beside a marked object, then press E.','Stań przy oznaczonym obiekcie i naciśnij E.'));
    found(site.id);message(site.line);start();
  }
  function walk(dt){
    const dir=Number(down('right'))-Number(down('left'));
    walker.vx+=(dir*176-walker.vx)*(1-Math.exp(-dt*11));
    if(dir)walker.face=dir;
    walker.x=clamp(walker.x+walker.vx*dt,10,1810);
    walker.vy-=165*dt;
    walker.height=Math.max(0,walker.height+walker.vy*dt);
    if(walker.height===0)walker.vy=0;
    const site=nearest(),next=sites.find(s=>!seen.has(s.id));
    const action=$('inspect');
    if(action.dataset.site!==(site?.id||'')){
      action.dataset.site=site?.id||'';
      action.textContent='E · '+(site?site.name:t('Inspect','Zbadaj'));
      action.classList.toggle('primary',!!site);
    }
    const progress=sites.filter(s=>seen.has(s.id)).length+'/3';
    if(site)hud(progress+' · '+site.name);
    else if(next)hud(progress+' · '+next.name+' '+(next.x>walker.x?'→ ':'← ')+Math.round(Math.abs(next.x-walker.x)*.15)+' m');
    else hud(progress+' · '+t('Trail complete','Trasa ukończona'));
  }
  function suit(){
    const {x,height,vx,face}=walker;
    const pace=height>0 ? .6 : Math.sin(x*.071)*Math.min(1,Math.abs(vx)/80);
    ellipse(403,517,41,7,'#1020389c');
    ctx.save();ctx.translate(398,514-height);ctx.scale(face,1);
    module(-37,-100,24,61);
    for(const s of [-1,1]){
      const foot=s*12+s*pace*16;
      path([s*12,-46,s*10+s*pace*12,-24,foot,-6],s<0?'#687c9a':'#d6e5ec',16);
      rect(foot-8,-10,24,10,ink);
    }
    module(-24,-95,49,56);rect(-24,-72,47,7,'#ee793e');
    line(0,-82,14-pace*16,-52,white,13);
    dot(0,-114,27,white);ellipse(8,-116,21,17,ink);ellipse(12,-119,14,9,'#875739');
    line(6,-124,23,-120,amber,3);dot(15,-124,3,white);
    rect(-29,-117,6,14,steel);line(-33,-90,-33,-141,steel,2);dot(-33,-141,3,ice);
    ctx.restore();
  }
  function drawWalk(){
    sky(walker.x*.029);earth(830-walker.x*.06,145,86,33);horizon(walker.x);
    for(const site of sites){
      const x=398+site.x-walker.x;
      if(x< -100||x>1300)continue;
      ellipse(x+22,513,74,9,'#14223bab');
      if(site.id==='stone'){
        path([x-51,510,x-17,456,x+28,464,x+57,511],ink);
        path([x-51,510,x-17,456,x+28,464,x-2,480],'#bdccdb');
        path([x-51,510,x-2,480,x+57,511],'#384c65');dot(x+15,484,7,ice);
      }else if(site.id==='echo'){
        line(x,513,x,363,white,6);module(x-21,437,42,70);rect(x-12,448,24,11,ink);
        for(let i=0;i<4;i++)line(x-27+i*4,377+i*13,x+27-i*4,377+i*13,steel,6);
        dot(x,363,7,amber);halo(x,363,24,'#ffb458a3');
      }else{
        module(x-14,437,28,74);array(x-72,380,144,61);
        line(x-39,510,x,455,steel,5);line(x,455,x+39,510,steel,5);
      }
      const c=seen.has(site.id)?ice:amber, y=302+4*Math.sin(motion()*2);
      text(seen.has(site.id)?'✓':two(sites.indexOf(site)+1),x,y,29,c);
      path([x-12,y+13,x,y+25,x+12,y+13],c,4);
    }
    suit();
  }
  function drawEarth(){
    sky(angle*.08);earth(600,265,195*zoom,angle);horizon(0,555);
    line(50,283,88,283,ice,3);line(1112,283,1150,283,ice,3);
    const lens=angle<0?(angle%360+360)%360:angle%360;
    hud(Math.round(lens)+'° · '+zoom.toFixed(1)+'×');
  }
  const two=n=>String(n).padStart(2,'0');
  const log=[
    ['moon','moon',t('Window seat','Przy oknie'),t('Two names appear on the manifest. We never agreed who would get the window, so we built a second one.',
      'Na liście pasażerów są dwa nazwiska. Nie mogliśmy się dogadać, kto siedzi przy oknie. Wstawiliśmy drugie.')],
    ['orbit','orbit',t('An empty channel','Wolny kanał'),t('The station is only a speck. A voice on the radio asks whether the lights by the river are still blue.',
      'Stacja jest jeszcze małą kropką. Ktoś przez radio pyta, czy światła nad rzeką nadal są niebieskie.')],
    ['dock','orbit',t('First contact','Pierwszy kontakt'),t('The instant the clamps close, a spoon rolls down the cabin floor. It is the loudest thing we have heard all day.',
      'Kiedy zamykają się zaczepy, po podłodze kabiny przetacza się łyżeczka. Nic głośniejszego dziś nie słyszeliśmy.')],
    ['station','station',t('The spare key','Zapasowy klucz'),t('There is a key taped under the console. The label reads “roof”. Someone plans to go back.',
      'Pod konsolą przyklejono klucz. Na etykiecie napis „dach”. Ktoś planuje wrócić.')],
    ['walk','walk',t('Footprints','Ślady'),t('Our shadows arrive at the ridge before we do. They look like two friends waiting to meet us.',
      'Cienie docierają na grzbiet przed nami. Wyglądają jak para znajomych, którzy na nas czekają.')],
    ...sites.map(s=>[s.id,'walk',s.name,s.line]),
    ['earth','earth',t('The blue hour','Niebieska godzina'),t('I cover the Earth with my thumb. Under the tip of my glove, someone is putting a kettle on.',
      'Zasłaniam Ziemię kciukiem. Pod czubkiem rękawicy ktoś właśnie nastawia wodę na herbatę.')],
    ['0203','roof',t('After 02:03','Po 02:03'),t('One final pulse crosses the dark side. We recognise Ashfall in the silence after it. The roof lights are still on.',
      'Ostatni impuls obiega ciemną stronę. W ciszy po nim rozpoznajemy Ashfall. Na dachu wciąż palą się światła.')]
  ];
  function complete(id){
    if(id!=='0203')return seen.has(id);
    try{return JSON.parse(read('nf_0203_v1'))?.stage===5;}catch{return false;}
  }
  function unlockHint(id,view){
    if(id==='0203')return t('Finish PROJECT 02:03','Ukończ PROJECT 02:03');
    if(id==='dock')return t('Dock in orbit','Zadokuj na orbicie');
    if(sites.some(s=>s.id===id))return t('Inspect on the surface','Zbadaj na powierzchni');
    return t('Visit','Odwiedź')+' · '+names[view];
  }
  function diary(index){
    selected=index;
    const count=log.filter(([id])=>complete(id)).length;
    hud(t('Recovered ','Odkryte ')+count+'/'+log.length);
    $('diary').innerHTML=log.map(([id,view,title],i)=>`<button type="button" data-entry="${i}" aria-pressed="${i===index}">${two(i+1)} · ${complete(id)?title:'???'}<small>${complete(id)?t('Read entry','Czytaj wpis'):unlockHint(id,view)}</small></button>`).join('');
    const [id,view,title,line]=log[index];
    $('instruction').textContent=complete(id)?title+' · '+line:unlockHint(id,view);
    controls.innerHTML=view==='roof'?`<a href="${roof}">Night Flight ↗</a>`:route(view,names[view]+' →');
    start();
  }
  function drawMemory(){
    sky(selected*111);earth(820,291,134,selected*33);
    if(selected===2||selected===3)craft(423,340,1.8,true);
    else{
      horizon(0,493);
      path([85,471,137,281,162,315,176,425,258,481],ink);
    }
    text('M / '+two(selected+1),136,240,40,ice,'left');
  }
  function drawReturn(){
    const p=clamp(clock/3.3,0,1);
    sky(0);halo(657,390,410,'#ff976e97');
    for(let i=0;i<39;i++){
      const x=i*33-25,y=465+Math.sin(i*1.1)*69+Math.cos(i*.55)*77;
      rect(x,y,48,650-y,ink);
      for(let j=0;j<12;j++)rect(x+6,y+9+j*14,22,4,(i+j)%3?steel:amber);
    }
    if(!reduced)craft(58+p*1035,90+p*218,.55+p,true);
    hud(t('Returning · ','Powrót · ')+Math.ceil((1-p)*3.3)+' s');
    if(p===1&&!arrival){arrival=1;finish('dk-home');}
  }
function button(key,label,kind='hold',id=''){
    const description=({left:t('Left','W lewo'),right:t('Right','W prawo'),up:t('Up','W górę'),down:t('Down','W dół')})[key];
    return `<button type="button" class="${kind}" data-${kind}="${key}"${id?' id="'+id+'"':''}${description?' aria-label="'+description+'"':''}>${label}</button>`;
  }
  const action=(key,label,id)=>button(key,label,'action',id);
  const lr=()=>button('left','←')+button('right','→');
  function selectStation(index){
    chosen=(index+3)%3;
    const links=controls.querySelectorAll('a');
    links.forEach((a,i)=>a.setAttribute('aria-current',String(i===chosen)));
    hud('SELENE / 0'+(chosen+1)+' · '+names[stations[chosen]]);
    start();
  }
  const titles={
    orbit:t('Rendezvous with Selene','Podejście do Selene'),
    station:t('Selene station','Stacja Selene'),
    walk:t('Echo ridge','Grzbiet Echa'),
    earth:t('Earth from the Moon','Ziemia z Księżyca'),
    memories:t('Crew log','Dziennik załogi'),
    return:t('Homebound','Lot do domu')
  };
  function reset(){
    ship={x:150,y:407,vx:0,vy:0,docked:false,ready:false,speed:0,d:700};
    walker={x:80,face:1,vx:0,height:0,vy:0};
    angle=15;zoom=1;arrival=0;message('');
  }
  function enter(id){
    if(mode==='moon'&&id!=='moon')window.dispatchEvent(new Event('moon-leave-film'));
    clearKeys();reset();mode=id;clock=0;stamp=0;
    const film=mode==='moon';
    $('film').hidden=!film;$('lunar').hidden=film;
    $('diary').hidden=id!=='memories';
    nav.querySelectorAll('a').forEach(a=>a.setAttribute('aria-current',a.dataset.view===id?'page':'false'));
    const alt=new URL(location.href);alt.searchParams.set('lang',pl?'en':'pl');$('language').href=alt.href;
    document.title=(film?'ASCII':titles[id])+' / MOON 2.0 — darkOes.exe';
    found(mode);
    if(film){cancelAnimationFrame(raf);raf=0;return;}
    $('lunar').dataset.scene=canvas.dataset.scene=id;
    canvas.setAttribute('aria-label',titles[id]);$('missionTitle').textContent=titles[id];
    let hint='',pad='';
    if(id==='orbit'){
      hint=t('Fly with WASD or arrows. Line up with the turquoise port, brake with Space and press E to dock.',
        'Leć WASD lub strzałkami. Wyrównaj z turkusowym portem, hamuj spacją i zadokuj klawiszem E.');
      pad=lr()+button('up','↑')+button('down','↓')+button('space',t('Brake','Hamuj'))+
        action('interact',t('E · Dock','E · Dokuj'),'dock')+action('reset',t('Reset','Od nowa'));
    }else if(id==='station'){
      hint=t('Select a destination on the console. Use ← → and Enter, or tap a panel.',
        'Wybierz cel na konsoli. Użyj ← → i Enter lub dotknij panelu.');
      pad=stations.map(i=>route(i)).join('');
    }else if(id==='walk'){
      hint=t('Use ← → to walk and Space to jump. Visit the three markers and press E beside each one.',
        'Idź strzałkami ← →. Skacz spacją. Podejdź do trzech znaczników i przy każdym wciśnij E.');
      pad=lr()+action('jump',t('Jump','Skok'))+action('interact',t('E · Inspect','E · Zbadaj'),'inspect')+route('memories');
    }else if(id==='earth'){
      hint=t('Drag across Earth or press ← → to turn the globe. Use ↑ ↓ to zoom.',
        'Przeciągnij po Ziemi lub obróć glob strzałkami ← →. Zmień zbliżenie strzałkami ↑ ↓.');
      pad=lr()+button('up','＋')+button('down','−')+action('reset',t('Reset','Od nowa'));
    }else if(id==='return'){
      hint=t('Returning to the desktop. Select another view to stay.','Wracasz na pulpit. Wybierz inny widok, by zostać.');
      pad=action('home',t('Return now','Wróć teraz'))+route('station',t('Stay on Selene','Zostań na Selene'));
    }
    $('instruction').textContent=hint;controls.innerHTML=pad;
    if(id==='station')selectStation(0);
    if(id==='memories')diary(Math.max(0,log.findIndex(([key])=>complete(key))));
    if(id==='orbit')approach(0);
    if(id==='walk')walk(0);
    start();
  }
  function go(id){
    if(!valid(id))return;
    if(mode!==id)history.pushState(null,'',destination(id));
    enter(id);
    (id==='moon'?nav.querySelector('[data-view="moon"]'):$('missionTitle')).focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function fromURL(){
    const value=new URLSearchParams(location.search).get('mode');
    enter(valid(value)?value:'moon');
  }
  function press(key){
    if(key==='reset'){reset();start();}
    if(key==='jump'&&mode==='walk')jump();
    if(key==='home'&&mode==='return'){arrival=1;finish('dk-home');}
    if(key!=='interact')return;
    if(mode==='walk')return inspect();
    if(mode==='orbit')return dock();
    if(mode==='station')return go(stations[chosen]);
  }
  function clearKeys(){
    keys.clear();held.clear();drag=null;
    controls.querySelectorAll('.active').forEach(b=>b.classList.remove('active'));
  }
  document.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const b=event.target.closest('button,a');
    if(!b)return;
    if(b.dataset.view){event.preventDefault();go(b.dataset.view);}
    else if(b.hasAttribute('data-terminal')&&embedded){event.preventDefault();finish('dk-resume');}
    else if(b.dataset.action)press(b.dataset.action);
    else if(b.dataset.entry!==undefined){
      diary(+b.dataset.entry);$('diary').children[selected].focus({preventScroll:true});
    }
  });
  const dir={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'space'};
  document.addEventListener('keydown',e=>{
    if(!visible||mode==='moon'||mode==='return'||e.altKey||e.ctrlKey||e.metaKey)return;
    if((e.code==='Space'||e.code==='Enter')&&e.target.closest('a,button,input'))return;
    const key=dir[e.code];
    if(!key&&e.code!=='KeyE'&&e.code!=='Enter')return;
    e.preventDefault();
    if(e.repeat)return;
    if(mode==='station'&&(key==='left'||key==='right'))selectStation(chosen+(key==='right'?1:-1));
    else if(mode==='memories'&&(key==='left'||key==='right'))diary((selected+log.length+(key==='right'?1:-1))%log.length);
    else if(key==='space'&&mode==='walk')jump();
    else if(key){keys.add(key);start();}
    else press('interact');
  });
  document.addEventListener('keyup',e=>keys.delete(dir[e.code]));
  controls.addEventListener('pointerdown',e=>{
    const button=e.target.closest('[data-hold]');if(!button)return;
    e.preventDefault();button.setPointerCapture(e.pointerId);
    held.set(e.pointerId,button.dataset.hold);button.classList.add('active');
    start();
  });
  const release=e=>{
    held.delete(e.pointerId);e.target.closest('[data-hold]')?.classList.remove('active');
  };
  for(const name of ['pointerup','pointercancel','lostpointercapture'])controls.addEventListener(name,release);
  canvas.addEventListener('pointerdown',e=>{
    if(mode!=='earth')return;
    canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,angle};
  });
  canvas.addEventListener('pointermove',e=>{
    if(mode==='earth'&&drag){
      angle=drag.angle-(e.clientX-drag.x)*320/canvas.clientWidth;
      start();
    }
  });
  canvas.addEventListener('lostpointercapture',()=>drag=null);
  canvas.addEventListener('click',e=>{
    if(mode!=='station')return;
    const box=canvas.getBoundingClientRect();
    const x=(e.clientX-box.left)*1200/box.width,y=(e.clientY-box.top)*650/box.height;
    if(x>=142&&x<1051&&y>=445&&y<615)go(stations[Math.floor((x-142)/303)]);
  });
  function start(){
    if(!raf&&mode!=='moon'&&visible&&!document.hidden)raf=requestAnimationFrame(frame);
  }
  function frame(now){
    raf=0;if(!visible||document.hidden||mode==='moon')return;
    const dt=stamp?clamp((now-stamp)/1000,0,.045):0;stamp=now;clock+=dt;
    switch(mode){
      case 'orbit':approach(dt);drawOrbit();break;
      case 'station':drawStation();break;
      case 'walk':walk(dt);drawWalk();break;
      case 'earth':
        angle+=(Number(down('right'))-Number(down('left')))*66*dt;
        zoom=clamp(zoom+(Number(down('up'))-Number(down('down')))*dt*.6,.5,1.3);
        drawEarth();break;
      case 'memories':drawMemory();break;
      case 'return':drawReturn();break;
    }
    // Frozen views redraw only on interaction. A stationary astronaut and
    // the docked capsule can also stay idle when motion is reduced.
    if(mode==='earth'&&!keys.size&&!held.size||mode==='memories'||arrival)return;
    if(reduced&&(mode==='station'||mode==='orbit'&&ship.docked||
      mode==='walk'&&!keys.size&&!held.size&&!walker.height&&Math.abs(walker.vx)<.1))return;
    start();
  }
  function resume(){
    stamp=0;clearKeys();
    if(!visible||document.hidden){cancelAnimationFrame(raf);raf=0;}
    else start();
  }
  window.addEventListener('blur',clearKeys);
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('message',e=>{
    if(!embedded||e.origin!==location.origin||e.source!==window.parent||e.data?.type!=='dk-visible')return;
    visible=e.data.visible===true;resume();
  });
  window.addEventListener('popstate',fromURL);
  fromURL();
})();
