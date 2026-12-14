// Static glyph layers are drawn once per resize. Only their offsets, the traffic,
// lit windows, rain and the broken reflection at the quay move between frames.
(() => {
  const {RM, hs} = DK;
  const canvas = document.getElementById('city'), ctx = canvas.getContext('2d');
  const hero = document.getElementById('top'), moon = document.getElementById('moon-link');
  const layers = [], lights = [], stars = [];
  const cyan = '#36f8ff', rose = '#ff397c', gold = '#ffda73';
  const reflection = document.createElement('canvas'), water = reflection.getContext('2d');
  let W, H, D, dx, dy, horizon, unit, left, mx, my, radius;
  let target = 0, pan = 0, pointer = null, last = -Infinity;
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
  // The game owns progress. The skyline only mirrors its latest checkpoint.
  const mission=byId('silent-link'), signs=byId('sky-ads');
  const station=byId('ad-ghost').querySelector('b'), poster=byId('ad-silent').querySelector('b');
  let stage, lastAd=-1, tuned=-Infinity;
  function updatePosters(frame){
    if(frame===lastAd)return;
    lastAd=frame;
    station.textContent=frame%2?'24.12':'GHOST';
    poster.textContent=['SILENT','NIGHT',stage===6?'AURORA':DK.pl?'GRAJ ↗':'PLAY ↗'][frame%3];
  }
  function syncStory(){
    stage=0;
    try {
      const saved=JSON.parse(localStorage.getItem('nf_silent_v1'))?.stage;
      if(Number.isInteger(saved) && saved>=1 && saved<=6)stage=saved;
    } catch {}
    mission.dataset.stage=String(stage);
    mission.classList.toggle('complete',stage===6);
    mission.querySelector('b').textContent=stage===6?'Aurora ✓':stage?
      (DK.pl?'Wznów':'Resume')+' '+stage+'/5 ↗':(DK.pl?'Graj ↗':'Play ↗');
    lastAd=-1;updatePosters(0);
  }
  syncStory();
  addEventListener('storage',e=>{if(!e.key || e.key==='nf_silent_v1')syncStory();});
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
    const cx=mx+shift*.08, note=stage===6?'AURORA':'TUNE 24.12';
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
    let enabled=d.getMonth()===11 || (d.getMonth()===0 && d.getDate()<=6);
    try {const saved=localStorage.getItem('dk-winter'); if(saved!==null)enabled=saved==='1';}catch{}
    return enabled;
  }
  let winter=winterMode();
  function season(){
    snowSwitch.title=DK.pl?'Świąteczna zima':'Winter lights & snow';
    snowSwitch.setAttribute('aria-label',snowSwitch.title);
    snowSwitch.setAttribute('aria-pressed',String(winter));
    hero.classList.toggle('winter',winter);
    treeLink.hidden=!winter;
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
  function skyLayer(g) {
    const grad=g.createLinearGradient(0,0,0,horizon);
    skies[phase].forEach((col,i)=>grad.addColorStop(i*.25,col));
    g.fillStyle=grad; g.fillRect(-24,0,W+48,horizon);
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
      tower(front,xAt(t),yAt(h),Math.max(w*unit,4*dx),col,s,2,sign);
    }
    block(.035,.38,.095,rose,66);
    block(.17,.48,.12,cyan,46,'CMD');
    block(.305,.247,.057,cyan,6);
    block(.306,.305,.092,cyan,7,'SEC');
    block(.36,.455,.049,gold,37);
    block(.251,.535,.061,rose,35);
    block(.45,.626,.08,cyan,9);
    block(.67,.51,.077,rose,8);
    block(.76,.344,.072,cyan,12,'GHOST');
    block(.865,.165,.058,rose,18);
    block(.87,.244,.092,rose,19,'NEURAL');
    block(.962,.388,.096,cyan,11);
    block(1.05,.51,.12,gold,5);
    const quay=layer();
    for(let i=0,x=-24;x<W+32;i++){
      const w=dx*(5+Math.floor(hs(9,i)*9));
      tower(quay,x+w/2,yAt(.73+hs(73,i)*.2),w,[rose,gold,cyan,cyan][i%4],i+78,3);
      x+=w;
    }
    for(let x=-24;x<W+26;x+=dx){
      letters(quay,'=',x,horizon-dy,hs(x,1)>.55?gold:cyan,.76);
    }
  }
  function resize(){
    const scale=Math.min(devicePixelRatio||1,2);
    if (W===canvas.clientWidth && H===canvas.clientHeight && scale===D) return;
    D=scale;
    W=canvas.clientWidth;H=canvas.clientHeight;
    if(!W || !H)return;
    canvas.width=W*D;canvas.height=H*D;
    dx=W<640?4:W<1100?5:6;dy=2*dx;
    const cw=Math.round(dx*D),ch=cw*2;
    DK.grid={cw,ch,font:'bold '+Math.round(ch*.88)+'px '+Ascii.FAM};
    horizon=Math.ceil(H*.825);unit=W<760?Math.min(W,720):Math.min(W*.582,H*1.8);
    left=W-unit; mx=xAt(.547);my=yAt(.324);
    radius=Math.min(.147*unit,horizon*.199);
    Object.assign(moon.style,{width:2*radius+'px',height:2*radius+'px',left:mx-radius+'px',top:canvas.offsetTop+my-radius+'px'});
    map.hidden=byId('sky-settings').hidden=false;
    for(const a of map.children){
      const [x,y]=a.dataset.site.split(',').map(Number);
      Object.assign(a.style,{left:xAt(x)+'px',top:yAt(y)+'px',height:Math.max(42,yAt(.78-y))+'px'});
    }
    for(const a of signs.children){
      const [x,y]=a.dataset.sign.split(',').map(Number);
      Object.assign(a.style,{left:xAt(x)+'px',top:yAt(y)+'px'});
    }
    signs.hidden=false;
    layers.length=lights.length=stars.length=0;
    skyLayer(layer());
    skyline();
    if(winter) buildPine();
    // Keep a narrow copy of the shore so sampling many strips never copies
    // the whole main canvas or reads back from the active draw target.
    reflection.width=canvas.width;
    reflection.height=Math.ceil((6+(H-horizon)*2.2)*D);
    for(const layer of layers) water.drawImage(layer,-24*D,reflection.height-layer.height);
    draw(0);
  }
  function airTraffic(t){
    // Dirigible, escort drones and a scrolling projection above the station.
    const x=xAt(1.27-((t/93+.17)%1)*2),y=yAt(.23)+5*Math.sin(t*.41);
    letters(ctx,'  .-=======-.',x,y-dy,'#adfaff',.85);
    letters(ctx,'><[  GHOST  ]>',x,y,'#ffc079');
    letters(ctx,'  \\___[=]__/',x,y+dy,'#d1e8ff');
    glow(ctx,x+6*dx,y+dy,dy*2,'#ffb13450');
    for(let i=0;i<3;i++){
      const tx=xAt(((t*.027+.56)%1)*1.6-.53)-i*dx*6, ty=yAt(.38)+Math.sin(t*1.1-i)*dy+i*dy;
      glow(ctx,tx,ty,13,'#36f8ff66');letters(ctx,'-v-',tx-dx,ty-dy/2,'#a5efff');
    }
  }
  function transit(t){
    const y=horizon-dy*1.8;
    ctx.fillStyle='#061322';ctx.fillRect(0,y+dy*.82,W,dy*.4);
    for(let x=0;x<W;x+=dx*9){
      letters(ctx,'====-====',x,y+dy*.7,'#4ba5c3',.78);
      letters(ctx,'\\|/',x,y+dy*1.1,gold,.67);
    }
    const tx=(1-((t/19+.23)%1))*(W+dx*57)-dx*54;
    ctx.fillRect(tx,y,dx*50,dy);
    ctx.shadowColor=cyan;ctx.shadowBlur=6;
    letters(ctx,'/==[••••]===|=[•••••]==|==[•••••]=|==[••••]===\\',tx,y,'#86ffff');
    ctx.shadowBlur=0;glow(ctx,tx,y+dy/2,18,'#fff5baba');
    const words=['GHOST','AI LAB','FLIGHT'], ix=Math.floor(t/6)%3;
    const ax=xAt(winter?.704:.575)-dx*5, ay=yAt(.71), col=[cyan,gold,rose][ix];
    glow(ctx,ax+dx*5,ay,5*dx,col+'55');
    ctx.fillStyle='#061420ea';ctx.fillRect(ax,ay-dy*.25,dx*10,dy*1.5);
    ctx.shadowColor=col;ctx.shadowBlur=6;
    letters(ctx,'[ '+words[ix]+' ]',ax,ay,col,.88+.1*Math.sin(t*8));ctx.shadowBlur=0;
  }
  // A printed fir with four tiers and a garland. Cache the tiny branches.
  let trunk,topOfTree,treeH,treeW;
  const bulbs=['#ff5781','#fff195','#43ffdf','#ffac49','#a89eff'];
  function buildPine(){
    trunk=xAt(.576);treeH=Math.round(Math.min(horizon*.4,unit*.29));
    treeW=Math.round(treeH*.66);topOfTree=horizon-treeH-dy*1.35;
    Object.assign(treeLink.style,{left:trunk+'px',top:topOfTree-4+'px',width:Math.max(37,treeW*.85)+'px',height:treeH+'px'});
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
    const x=trunk+shift, y=topOfTree;
    for(const [a,b,low,high] of [[.078,.305,.61,.41],[.305,.472,.41,.69],[.689,.865,.66,.34],[.865,1.08,.34,.52]]){
      const count=Math.ceil(unit*(b-a)/(dx*1.9));
      for(let i=0;i<count;i++){
        const f=i/count, bx=xAt(a+(b-a)*f)+shift,by=yAt(low+(high-low)*f+.065*Math.sin(Math.PI*f));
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
    if(ms-last<32 && ms)return;
    last=ms;
    const t=ms*.001;
    const minute=Math.floor(Date.now()/30000);
    if(minute!==lastMinute){
      lastMinute=minute;
      const before=phase;climate();
      if(before!==phase){W=0;resize();return;}
    }
    pan+=(target-pan)*.12;
    const offsetX=Math.round(-pan*13);
    if(shift!==offsetX){shift=offsetX;canvas.parentElement.style.setProperty('--pan',shift+'px');}
    ctx.setTransform(D,0,0,D,0,0);
    ctx.font='bold '+(dy*.94)+'px '+Ascii.FAM;ctx.textBaseline='top';
    const offset=i=>Math.round(-pan*(i*4+1))-24;
    for(let i=0;i<layers.length;i++){
      const layer=layers[i];
      ctx.drawImage(layer,offset(i),0,layer.width/D,layer.height/D);
      if(!i)for(const {x,y} of stars)letters(ctx,'+',x,y,'#ddfaff',.5+.45*Math.sin(t*2+x));
      if(i===1)airTraffic(t);
      if(i===3 && !RM && t%41>36){
        const k=t%41-36, x=xAt([.17,.305,.76,.87][Math.floor(t/41)%4])+shift;
        const w=unit*.115;
        const shade=ctx.createLinearGradient(x-w*.5,0,x+w*.5,0);
        for(const [u,c] of [[0,'00'],[.18,'ed'],[.82,'ed'],[1,'00']])shade.addColorStop(u,'#030913'+c);
        ctx.globalAlpha=Math.min(1,k*3,5-k);
        ctx.fillStyle=shade;ctx.fillRect(x-w*.5,yAt(.45),w,yAt(.55));ctx.globalAlpha=1;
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
        const x=light.x+offset(i)+24,y=light.y;
        if(Math.sin(x+4*t)>.68)glow(ctx,x,y,8,light.col+'99');
        if(pointer && Math.hypot(x-pointer.x,y-pointer.y)<74)glow(ctx,x,y,37,'#63f9ff88');
      }
    }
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
    if(winter)festive(t);
    atmosphere(t,ms);
    transmission(t);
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
    if(e.persisted && winter!==winterMode()){winter=winterMode();season();forecast=0;W=0;climate();resize();}
  });
  addEventListener('keydown',e=>{if(e.key==='Escape')cancelFlight();});
  if(!RM){
    hero.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse')return;
      const rect=canvas.getBoundingClientRect();
      target=2*(e.clientX-rect.left)/W-1;
      pointer={x:e.clientX-rect.left,y:e.clientY-rect.top};
    });
    hero.addEventListener('pointerleave',()=>{target=0;pointer=null;});
  }
  if(RM)for(const a of hero.querySelectorAll('a[href*="entry=city"]'))a.href+='&lite=1';
  resize(); DK.onResize(resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  DK.loop(canvas,draw);
})();
