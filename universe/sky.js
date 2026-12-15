// Local, deterministic sky. Only the flight geometry and a few hundred stars
// change each frame. Nebulae, atmospheric shading and spiral dust are cached.
window.OrbitalSky=function(canvas){
  'use strict';
  const c=canvas.getContext('2d',{alpha:false}),{sin,cos,abs,min,max,sqrt,pow,PI}=Math,tau=2*PI;
  const surfaces=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
  let seed=21757;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const clamp=x=>min(1,max(0,x)),noise=new Float32Array(65536).map(rand);
  function grain(x,y){
    const i=Math.floor(x),j=Math.floor(y),p=(i&255)+(j&255)*256;
    x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y);
    return (noise[p]*(1-x)+noise[(p+1)&65535]*x)*(1-y)
      +(noise[(p+256)&65535]*(1-x)+noise[(p+257)&65535]*x)*y;
  }
  const cloud=(x,y)=>grain(x,y)*.48+grain(2*x,2*y)*.27+grain(5*x,5*y)*.15+grain(15*x,15*y)*.1;
  const stars=Array.from({length:470},()=>[rand()*tau,rand(),rand(),rand()]);
  const ink=['#78f9ff','#ffc48c','#fc8dac','#7efde8','#ce9ffd','#ffb47a','#fbede2'];
  const bitmaps=new Map();
  let w=0,h=0,u,dpr,back,dust,scape,scale;
  const dot=(ctx,x,y,r,fill)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=fill;ctx.fill();
  };
  function halo(ctx,x,y,r,color,strength){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(.24,color+'5c');g.addColorStop(1,color+'00');
    ctx.save();ctx.globalAlpha=strength;ctx.globalCompositeOperation='lighter';
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore();
  }
  function background(){
    const a=surfaces(720,440),ctx=a.getContext('2d'),img=ctx.createImageData(720,440);
    for(let i=0;i<720*440;i++){
      const x=i%720/720,y=Math.floor(i/720)/440,n=cloud(x*4.5+17,8*y+11);
      const f=cloud(x*8+n,8*y+n),v=(y+x*.62-.86+.32*(n-.5));
      const b=pow(n*f*4,2)/(1+v*v*32);
      const l=clamp(x+.24*cos(x*8+y*7));
      img.data[i*4]=4+b*(6+l*10);
      img.data[i*4+1]=7+b*(15-l*9);
      img.data[i*4+2]=18+b*(23-l*4);
      img.data[i*4+3]=255;
    }
    ctx.putImageData(img,0,0);
    for(let i=0;i<2000;i++){
      ctx.fillStyle=i%4?'#d8eeff':'#ffe6ce';ctx.globalAlpha=pow(rand(),2)*.7;
      ctx.fillRect(rand()*720,rand()*440,.8,.8);
    }
    return a;
  }
  function spiral(){
    const a=surfaces(1000,700),ctx=a.getContext('2d');
    ctx.globalCompositeOperation='lighter';
    halo(ctx,500,350,340,'#9b69f3',.34);
    for(let i=0;i<34000;i++){
      const r=rand(),angle=8*sqrt(r)+i%4*PI/2+(rand()-.5)*(.35+rand()*1.3);
      const depth=1/(1+r*sin(angle)*.21);
      const x=460*r*cos(angle)*depth,y=245*r*sin(angle)*depth+(rand()-.5)*33;
      ctx.fillStyle=r<.22?'#ffcd90':i%8<3?'#ac96ff':'#56dfff';
      ctx.globalAlpha=(1-r)*rand()*.63;
      ctx.fillRect(500+x,350+y-x*.19,depth*1.65,depth*1.42);
    }
    halo(ctx,500,350,100,'#ffc466',.95);
    return a;
  }
  function planet(k){
    if(bitmaps.has(k))return bitmaps.get(k);
    const n=480,a=surfaces(n,n),ctx=a.getContext('2d'),img=ctx.createImageData(n,n);
    const rgb=[[93,197,245],[240,139,63],[221,74,111],[64,230,182],[160,104,235],[255,166,81],[194,215,253]][k];
    for(let i=0;i<n*n;i++){
      const x=i%n*2/n-1,y=Math.floor(i/n)*2/n-1,z2=1-x*x-y*y;
      if(z2<0)continue;
      const z=sqrt(z2),light=clamp(.65*x-.85*y+.27*z),rim=pow(1-z,3);
      const p=cloud(3*x+k+5,4*y+z+9);
      const band=y*.94+x*.27+.15*p+.06*z;
      const layer=cloud(5*x+11,21*band+7);
      const b=k%2===0?.85*layer+.15*sin(81*band):grain(p*7,band*7)*.4+.68*p;
      const lit=light*(.34+1.12*b),ice=max(0,b-.55)*320*light;
      const night=light<.06&&b>.45&&noise[i%65536]>.992?1:0;
      for(let j=0;j<3;j++){
        img.data[i*4+j]=[5,12,29][j]+rgb[j]*(lit+rim*(.25+light))+ice+[246,162,94][j]*night;
      }
      img.data[i*4+3]=255;
    }
    ctx.putImageData(img,0,0);bitmaps.set(k,a);return a;
  }
  function world(x,y,r,k,t){
    const color=ink[k];
    halo(c,x,y,1.7*r,color,.46);
    function rings(start){
      c.save();c.translate(x,y);c.rotate(-.29+.045*k);
      for(let i=0;i<65;i++){
        if((i>27&&i<35)||(i>50&&i<54))continue;
        const radius=r*(1.22+i*.011);
        c.strokeStyle=i%7<3?color:'#e4e6f4';
        c.globalAlpha=noise[i+40]*(start?.35:.61);
        c.lineWidth=r*.0045;
        c.beginPath();c.ellipse(0,0,radius,radius*.21,0,start,start+PI);c.stroke();
      }
      c.restore();
    }
    if(k%2===0)rings(PI);
    c.drawImage(planet(k),x-r,y-r,r*2,r*2);
    // The string follows a curved line of latitude.
    c.save();c.translate(x,y);c.rotate(-.25);c.fillStyle=color;
    c.font=Math.round(max(9,r*.063))+'px monospace';c.textAlign='center';
    for(let i=-16;i<17;i++){
      const z=i*.09,tangent=cos(z);
      c.globalAlpha=.12+.26*tangent;
      c.fillText('..+=o:0*#++...'[(i+21+Math.floor(t*.65))%14],sin(z)*r*.91,r*(.24+.17*tangent));
    }
    c.restore();
    if(k%2===0)rings(0);
    const a=t*.053+2.86;
    dot(c,x+cos(a)*r*1.52,y+sin(a)*r*.6-r*.71,max(3,r*.059),color);
  }
  // Rear chase camera. The hull, canopy, split sails and engine nacelles are
  // independent facets. Sort by average camera depth before rasterising.
  function vessel(x,y,size,t,yaw,roll,warp){
    const cy=cos(yaw),sy=sin(yaw),cr=cos(roll),sr=sin(roll);
    function project([a,b,d]){
      const xx=a*cr-b*sr,yy=b*cr+a*sr,z=5+d*cy-xx*sy;
      return [x+size*(xx*cy+d*sy)*5/z,y+size*(yy-.32*(z-5))*5/z,z];
    }
    const faces=[];
    function face(color,...points){
      const poly=points.map(project);
      faces.push([poly.reduce((s,p)=>s+p[2],0)/poly.length,color,poly]);
    }
    for(const side of [-1,1]){
      const p=(a,b,d)=>[a*side,b,d],pearl=side>0?'#d7e9fc':'#91abc8';
      const fore=p(.08,.02,1.55),ridge=p(0,-.3,.16),keel=p(.1,.2,-.96);
      const port=p(.38,0,-.72),tip=p(1.47,-.15,-.79),elbow=p(.7,-.09,.49);
      const aft=p(.86,.06,-1.03),engine=p(.83,-.18,-.97);
      face('#283354',port,tip,elbow,fore);
      face(pearl,fore,elbow,p(.48,-.1,-.5),port);
      face('#f0a464',tip,elbow,p(.77,-.08,-.32));
      face('#546887',elbow,tip,p(1.27,-.17,-.75),p(.81,-.12,-.36));
      face('#a6ccdb',tip,p(1.14,-.12,-.68),p(1.5,-.51,-.61));
      face('#3a5a7c',port,keel,fore);
      face(pearl,ridge,fore,port);
      face('#557493',ridge,p(0,-.1,-.81),port);
      face('#0a1e35',p(0,-.33,.63),p(.19,-.22,.16),p(0,-.21,-.37));
      face('#6af3f8',p(0,-.33,.63),p(.18,-.22,.16),p(.08,-.24,.15));
      face('#263457',p(.55,.05,.27),elbow,engine,aft);
      face(pearl,elbow,engine,p(.63,-.13,-.97),p(.55,-.04,.01));
      face('#e78c54',engine,p(.63,-.13,-.97),p(.59,.08,-1.04),aft);
      face('#54fff6',p(.81,-.123,-1),p(.65,-.095,-1),p(.65,.02,-1.06),p(.81,.02,-1.06));
    }
    for(const [,color,poly] of faces.sort((a,b)=>b[0]-a[0])){
      c.beginPath();for(const [px,py] of poly)c.lineTo(px,py);
      c.closePath();c.fillStyle=color;c.fill();c.strokeStyle='#071b3488';c.lineWidth=.75;c.stroke();
    }
    for(const side of [-1,1]){
      const [px,py]=project([.73*side,-.04,-1.07]);
      const [tx,ty]=project([.73*side,.02,-(warp?2.45:1.75+.035*sin(12*t))]);
      const trail=c.createLinearGradient(px,py,tx,ty);
      trail.addColorStop(0,'#e0ffff');trail.addColorStop(.19,'#56ecff');trail.addColorStop(1,'#30b8ff00');
      c.fillStyle=trail;c.beginPath();c.moveTo(px-size*.105,py);c.lineTo(tx,ty);c.lineTo(px+size*.105,py);c.fill();
      halo(c,px,py,size*.37,'#49eaff',.96);
      const [a,b]=project([1.5*side,-.51,-.61]);
      dot(c,a,b,1.7,side>0?'#ff9783':'#8afaff');
    }
  }
  // Stylised accretion disk. While dragging, lower the sampling density and
  // refine once the slider rests. This is a visual approximation of lensing.
  function lens(angle,preview){
    const width=preview?360:800,height=preview?234:520,unit=width*99/800;
    const a=surfaces(width,height),ctx=a.getContext('2d'),img=ctx.createImageData(width,height);
    const slant=cos(angle*PI/180),edge=sin(angle*PI/180);
    for(let i=0;i<width*height;i++){
      const x=(i%width-width/2)/unit,y=(Math.floor(i/width)-height/2)/unit;
      const r=sqrt(x*x+y*y),v=y/(.05+slant*.78);
      const bend=edge*pow(max(0,1-(x/2.5)**2),2);
      const arc=(abs(y)-1.12*bend)/(.11+slant*.5);
      const arcMix=clamp((1.85-r)*2.1)*clamp(y*14);
      const upper=y<0;
      const ray=upper?arc:arcMix*arc+(1-arcMix)*v;
      const d=sqrt(x*x+ray*ray);
      const phase=Math.atan2(ray,v<0?-abs(x):x);
      const texture=grain(d*28,phase*1.42+8)*.51+grain(d*9,phase+8)*.49;
      const flux=clamp((3.72-d)*.75)*clamp((d-1.09)*5)*(1.12-.43*x*edge)*(.3+texture*1.25);
      const hot=Math.exp(-abs(r-1)*58)*2.1+Math.exp(-abs(r-1.05)*12)*.77;
      const glow=.15/(r*r+.1);
      const b=r<.987?0:flux*(1-.45*arcMix)+hot+glow;
      img.data[4*i]=285*b;img.data[4*i+1]=159*b**1.31;img.data[4*i+2]=91*b**1.63+glow*100;
      img.data[4*i+3]=r<1?255:255*clamp(b*4);
    }
    ctx.putImageData(img,0,0);return a;
  }
  let lastAngle,lastPreview;
  function blackhole(t,s){
    const r=min(w*.139,h*.224)*sqrt(s.mass/15);
    if(lastAngle!==s.tilt||lastPreview!==s.preview){
      scape=lens(s.tilt,s.preview);lastAngle=s.tilt;lastPreview=s.preview;
    }
    c.save();c.translate(w/2,h/2);c.rotate(-.16);
    halo(c,0,0,r*3.4,'#ec8141',.58);
    c.drawImage(scape,-4.04*r,-2.62*r,8.08*r,5.24*r);
    dot(c,0,0,.98*r,'#010106');
    c.font='11px monospace';c.fillStyle='#ffdda5';
    for(let i=0;i<110;i++){
      const a=i*4+t*(.21+noise[i]*.54),d=1.1+noise[i+220]*2.59;
      const x=d*cos(a),y=d*sin(a)*(.05+.78*cos(s.tilt*PI/180));
      if(x*x+y*y<1.16||y<0&&abs(x)<1.9)continue;
      c.globalAlpha=.29+.5*noise[i];
      c.fillText('*.·+:='[i%6],x*r,y*r);
    }
    c.restore();
  }
  function galaxy(t,s){
    if(!dust)dust=spiral();
    c.drawImage(dust,-w*.035,-h*.05,w*1.07,h*1.1);
    const positions=[[.18,.39],[.51,.21],[.81,.43],[.75,.74],[.45,.78],[.19,.67],[.51,.49]];
    const xy=i=>[positions[i][0]*w,positions[i][1]*h];
    c.save();c.setLineDash([2,5]);c.strokeStyle='#addcf586';c.beginPath();
    for(let i=0;i<7;i++)c.lineTo(...xy(i));
    c.stroke();c.restore();
    for(let i=0;i<7;i++){
      const [x,y]=xy(i),active=i===s.index,color=ink[i];
      if(active){
        halo(c,x,y,58,color,.87);
        const [px,py]=xy(s.from);
        if(s.from!==i){
          const j=.2+.6*(sin(t*.72)*.5+.5);
          c.strokeStyle='#58f4efaa';c.beginPath();c.moveTo(px,py);c.lineTo(x,y);c.stroke();
          dot(c,px+j*(x-px),py+j*(y-py),2,'#83ffff');
        }
      }
      const node=s.markers[i];
      if(node.style.left!==positions[i][0]*100+'%'){
        node.style.left=positions[i][0]*100+'%';node.style.top=positions[i][1]*100+'%';
      }
      halo(c,x,y,22,color,.73);
      dot(c,x,y,active?8:6,color);dot(c,x-2,y+2,active?6:4,'#080f22');
    }
  }
  function draw(s){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return;
    const ratio=min(2,window.devicePixelRatio||1,sqrt(2400000/(width*height)));
    if(width!==w||height!==h||dpr!==ratio){
      w=width;h=height;u=min(w,h);dpr=ratio;scale=min(h,w*.74);
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      c.setTransform(ratio,0,0,ratio,0,0);
    }
    if(!back)back=background();
    c.drawImage(back,0,0,w,h);
    const t=s.t,jump=s.scene==='jump',amount=jump?sin(PI*s.progress):0;
    const cx=w*.5,cy=h*.46;
    c.save();c.font='11px monospace';
    for(const [a,d,speed,size] of stars){
      const z=1-(d+t*.012*(speed+.35)+(jump?s.progress*.8:0))%1;
      const x=cos(a)*w*.17*speed/z,y=sin(a)*h*.24*speed/z;
      if(abs(x)>w*.64||abs(y)>h*.65)continue;
      c.globalAlpha=clamp((1-z)*1.3)*(.48+size*.52);
      c.fillStyle=size>.89?'#ffd89d':'#d7f0ff';
      if(jump){
        c.beginPath();c.moveTo(cx+x,cy+y);c.lineTo(cx+x*(1+amount*1.9),cy+y*(1+amount*1.9));
        c.strokeStyle=size>.67?'#c3c4ff':'#67edff';c.lineWidth=1.4*size+.3;c.stroke();
      }else if(size>.89)c.fillText(size>.97?'+':'.',cx+x,cy+y);
      else c.fillRect(cx+x,cy+y,size*1.4+1,size*1.4+1);
    }
    c.restore();
    if(s.scene==='map')return galaxy(t,s);
    if(s.scene==='hole')return blackhole(t,s);
    if(jump){
      halo(c,cx,cy,scale*.76,'#7e71ff',amount*.76);
      halo(c,cx,cy,scale*.44,'#72ffff',amount);
      vessel(cx,h*.71,scale*(.18-.14*s.progress),t,0,.19*sin(t*4),true);
      return;
    }
    const intro=s.scene==='intro',small=w<=680;
    const x=w*(intro?(small?.94:.753):.61),y=h*(intro&&small?.46:.415);
    const radius=scale*(intro?.34:.32);
    world(x,y,radius,s.index,t);
    if(intro){
      const fog=c.createLinearGradient(0,0,w,0);
      fog.addColorStop(0,'#020617da');fog.addColorStop(small?.67:.47,'#04091b8a');fog.addColorStop(1,'#09162d00');
      c.fillStyle=fog;c.fillRect(0,0,w,h);
    }
    const px=w*(intro?(small?.61:.65):.36)+s.dx*u*.14;
    const py=h*(intro?.79:.66)+s.dy*u*.085+sin(t*.84)*3;
    vessel(px,py,min(scale*.135,w*.088),t,.42+.09*cos(t*.46)+s.dx*.36,-.18+.055*cos(t)+s.dx*.32,false);
  }
  // Sample the projected frame in character cells. This keeps the same camera
  // and perspective even during a jump or while adjusting the accretion disk.
  const grid=surfaces(1,1),readback=grid.getContext('2d',{willReadFrequently:true});
  const ramp=' .:+~=x*0O8@#',colors=['#76f6ff','#ffc89a','#d7bbff','#eafaff'];
  function ascii(){
    const cw=max(6,Math.ceil(w/158)),ch=Math.round(cw*1.6);
    const cols=Math.ceil(w/cw),rows=Math.ceil(h/ch);
    if(grid.width!==cols||grid.height!==rows){grid.width=cols;grid.height=rows;}
    readback.drawImage(canvas,0,0,cols,rows);
    const data=readback.getImageData(0,0,cols,rows).data;
    c.save();c.fillStyle='#020611a6';c.fillRect(0,0,w,h);
    c.font=ch+'px monospace';c.textBaseline='top';
    for(let i=0;i<cols*rows;i++){
      const r=data[4*i],g=data[4*i+1],b=data[4*i+2];
      const brightness=.3*r+.47*g+.23*b;
      if(brightness<17)continue;
      const symbol=min(12,1+Math.floor(sqrt(brightness-17)*.8));
      c.fillStyle=colors[r>1.17*b?1:g>r*1.18?0:b>g*1.24?2:3];
      c.globalAlpha=clamp(.19+brightness/176);
      c.fillText(ramp[symbol],i%cols*cw,Math.floor(i/cols)*ch);
    }
    c.restore();
  }
  return s=>{draw(s);if(s.ascii&&w&&h)ascii();};
};
