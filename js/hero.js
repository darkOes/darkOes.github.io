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
  function skyLayer(g) {
    const grad=g.createLinearGradient(0,0,0,horizon);
    ['#050914','#07172a','#11314b','#394568','#793e69'].forEach((col,i)=>grad.addColorStop(i*.25,col));
    g.fillStyle=grad; g.fillRect(-24,0,W+48,horizon);
    glow(g,mx,my,radius*3.1,'#ff994651');
    glow(g,mx,my,radius*1.6,'#ffd56e66');
    glow(g,mx,my,radius*1.14,'#ffcb7aaf');
    for(let i=0;i<140;i++){
      const x=hs(i,33)*W,y=hs(i,34)*horizon*.7;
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
        g.fillStyle=v>.38?'#ff8b67':'#ffc767';g.globalAlpha=.72;g.fillRect(x,y,dx+.5,dy+.5);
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
    block(.17,.48,.12,cyan,46);
    block(.305,.247,.057,cyan,6);
    block(.306,.305,.092,cyan,7,'NIGHT');
    block(.36,.455,.049,gold,37);
    block(.251,.535,.061,rose,35);
    block(.45,.626,.08,cyan,9);
    block(.67,.51,.077,rose,8);
    block(.76,.344,.072,cyan,12,'GHOST');
    block(.865,.165,.058,rose,18);
    block(.87,.244,.092,rose,19,'FLIGHT');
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
    layers.length=lights.length=stars.length=0;
    skyLayer(layer());
    skyline();
    // Keep a narrow copy of the shore so sampling many strips never copies
    // the whole main canvas or reads back from the active draw target.
    reflection.width=canvas.width;
    reflection.height=Math.ceil((6+(H-horizon)*2.2)*D);
    for(const layer of layers) water.drawImage(layer,-24*D,reflection.height-layer.height);
    draw(0);
  }
  function draw(ms){
    if(ms-last<32 && ms)return;
    last=ms;
    const t=ms*.001;
    pan+=(target-pan)*.12;
    ctx.setTransform(D,0,0,D,0,0);
    ctx.font='bold '+(dy*.94)+'px '+Ascii.FAM;ctx.textBaseline='top';
    const offset=i=>Math.round(-pan*(i*4+1))-24;
    for(let i=0;i<layers.length;i++){
      const layer=layers[i];
      ctx.drawImage(layer,offset(i),0,layer.width/D,layer.height/D);
      if(!i)for(const {x,y} of stars)letters(ctx,'+',x,y,'#ddfaff',.5+.45*Math.sin(t*2+x));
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
    if(!RM){
      for(let i=0;i<W*.08;i++){
        const y=(hs(i,30)*H+ms*(.14+.15*hs(i,7)))%H;
        letters(ctx,'/',(hs(i,8)*W-y*.17+W)%W,y,'#75e4ff',.11+.18*hs(i,3));
      }
    }
  }
  if(!RM){
    hero.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse')return;
      const rect=canvas.getBoundingClientRect();
      target=2*(e.clientX-rect.left)/W-1;
      pointer={x:e.clientX-rect.left,y:e.clientY-rect.top};
    });
    hero.addEventListener('pointerleave',()=>{target=0;pointer=null;});
  }
  resize(); DK.onResize(resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  DK.loop(canvas,draw);
})();
