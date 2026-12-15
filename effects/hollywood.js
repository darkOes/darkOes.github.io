(() => {
  'use strict';
  const {c,t,run,hint,make,button,rand,rect,gradient,line,circle,label,tau,clamp}=FX;
  const routes=[
    [t('East pier','Pomost E'),t('Tide lamps in sight.','Widać światła portu.'),t('Crew of two aboard.','Załoga na pokładzie.'),120,160],
    [t('Ferry lane','Promy'),t('Third ferry below us.','Mijamy trzeci prom.'),t('Gulls on the left.','Mewy po lewej.'),380,440],
    [t('Glass ridge','Grań'),t('Wind turns north.','Wiatr z północy.'),t('Canopy iced over.','Lód na owiewce.'),1550,730],
    [t('High cloud','Chmury'),t('Whiteout for 3 km.','Mgła przez 3 km.'),t('A gap in the clouds.','Prześwit w chmurach.'),2900,880],
    [t('North tower','Wieża N'),t('Roof lights are blue.','Błękitny dach.'),t('Mail delivered.','Poczta doręczona.'),260,110]
  ];
  const gold='#ffd076',cyan='#51ecff',text='#e3f7ff',grid='#163849',dim='#97bac9',rose='#ff6587';
  let origin=0,aim=.05,lift=.52,view=0,shown=-1;
  button('←',()=>step(-1),t('Previous stage','Poprzedni etap'));
  const stage=make('strong','');
  button('→',()=>step(1),t('Next stage','Następny etap'));
  const cam=button(t('Map','Mapa'),switchCamera);
  function switchCamera(){view=1-view;cam.textContent=view?'3D':t('Map','Mapa');}
  function index(){return Math.floor((FX.clock-origin)/12)%routes.length;}
  function step(n){origin=FX.clock-((index()+routes.length+n)%routes.length)*12;}
  hint(t('Fictional flight · Drag to bank. Arrows change stage, Space switches camera.','Fikcyjny lot · Przeciągnij, by skręcić. Strzałki zmieniają etap, spacja kamerę.'));
  function panel(x,y,w,h) {
    rect(x,y,w,h,'#06121b');
    for(const a of [0,1])for(const b of [0,1]){
      const px=x+a*w,py=y+b*h;
      line(px,py,px+(1-a*2)*8,py,'#55727e');line(px,py,px,py+(1-b*2)*8,'#55727e');
    }
  }
  function radar(x,y,r,time) {
    c.save();c.translate(x,y);
    for(let i=1;i<=4;i++)circle(0,0,r*i/4,grid);
    for(let i=0;i<8;i++)line(0,0,r*Math.sin(i*tau/8),r*Math.cos(i*tau/8),grid);
    for(let i=0;i<15;i++){
      const a=i/6+time*.12,b=r*(.25+.66*rand(i));
      rect(b*Math.cos(a)-1,b*Math.sin(a)-1,3,3,i%4?cyan:gold);
    }
    c.rotate(time*1.17);
    for(let i=0;i<19;i++){c.globalAlpha=(19-i)*.024;line(0,0,r,0,cyan,2);c.rotate(-.021);}
    c.restore();
  }
  function plots(x,y,w,h,time,part){
    panel(x,y,w,h);
    const alt=Math.round(part[3]+Math.sin(time)*19),vel=Math.round(part[4]+Math.sin(time*.67)*15);
    const compact=h<140;
    for(let k=0;k<2;k++){
      const color=k?gold:cyan,top=y+h*k/2;
      label(k?vel+' km/h':alt+' m',x+8,top+(compact?10:17),compact?11:15,color);
      label(k?t('SPD','PRĘD.'):t('ALT','WYS.'),x+w-8,top+(compact?10:17),10,dim,'right');
      const height=h/2-(compact?19:31),bottom=top+h/2-4;
      for(let j=0;j<10;j++)line(x+j*w/10,bottom,x+j*w/10,bottom-height,grid);
      c.beginPath();
      for(let j=0;j<=96;j++){
        const a=j*.115+time*(k?.84:1.55);
        const val=k?.38+.25*Math.sin(a*1.83)+.13*Math.cos(a*7):.44+.27*Math.sin(a)+.11*Math.sin(a*3);
        c.lineTo(x+3+j*(w-6)/96,bottom-val*height);
      }
      c.strokeStyle=color;c.lineWidth=1.5;c.stroke();
      c.lineTo(x+w-3,bottom);c.lineTo(x+3,bottom);c.fillStyle=color+'16';c.fill();
    }
  }
  function map(w,h,time,n,fraction) {
    const gap=clamp(w/33,12,30);
    c.save();c.translate(w/2,h/2);c.rotate(-.27);
    for(let i=-Math.ceil(w/gap);i<=w/gap;i++){
      const river=Math.sin(i*.27)*h*.19;
      for(let j=-Math.ceil(h/gap+w/gap*.2);j<=h/gap+w/gap*.2;j++){
        const x=i*gap,y=j*gap;
        if(Math.abs(y-river)<gap*1.1){rect(x,y,gap,gap,'#123852');continue;}
        if(rand(i*87+j)>.12){
          const color=rand(i*33+j)>.6?'#12333f':'#0d2735';
          rect(x,y,gap-2,gap*.41,color);
          rect(x,y+gap*.5,gap-2,gap*.41,color);
        }
      }
    }
    c.restore();
    const points=[[.12,.62],[.32,.37],[.49,.73],[.72,.24],[.89,.5]].map(([x,y])=>[x*w,24+(h-24)*y]);
    points.forEach(([x,y],i)=>{
      if(i)line(...points[i-1],x,y,i<=n?gold:cyan,2);
      circle(x,y,7,'#06121b',true);circle(x,y,7,i<=n?gold:cyan);
      label(i+1,x,y,10,text,'center');
    });
    const [x,y]=points[n],[tx,ty]=points[Math.min(n+1,4)];
    const px=x+(tx-x)*fraction,py=y+(ty-y)*fraction;
    circle(px,py,12+5*Math.sin(time*2),gold);circle(px,py,4,gold,true);
    label(routes[n][0],10,h-13,12,text);
  }
  function flight(w,h,time,n){
    const deck=h*.36;
    rect(0,0,w,h,gradient(0,h,'#020a13','#14374b','#050c14'));
    for(let i=0;i<95;i++)rect(w*rand(i),deck*rand(i+102),1,1,'#86cce0');
    const sun=Math.min(w,h)*.15;
    for(let i=-sun;i<sun;i+=3){
      const dx=Math.sqrt(Math.max(0,sun*sun-i*i));
      rect(w*.64-dx,deck+i,2*dx,2,gold+'c0');
    }
    c.save();c.translate(w*.5,h*.52);c.rotate(aim*.17+.035*Math.sin(time));c.translate(-w*.5,-h*.52);
    // Perspective mesh. Moving the sample plane reveals new ridges on the horizon.
    let previous;
    for(let j=48;j>=0;j--){
      const points=[],z=j+1-time*6%1,s=5/(z+3);
      for(let k=-22;k<=22;k++){
        const x=w*(.5+s*(.163*k+aim*.27+Math.sin(z*.1+time*.43)*.23));
        const u=k*1.8,v=(j+Math.floor(time*6))*.3;
        const ridge=Math.max(0,Math.abs(k)-1.9)*(.06+n*.007)*(1.3+.46*Math.cos(v+u*.36)+.24*Math.sin(v*.7-u*.44)+.12*Math.cos(v*1.3+u));
        const y=deck+h*s*(.62-ridge);
        points.push([x,y]);
      }
      if(previous){
        c.beginPath();
        for(const p of previous)c.lineTo(...p);
        for(let i=points.length-1;i>=0;i--)c.lineTo(...points[i]);
        c.closePath();c.fillStyle='#061521';c.fill();
        for(let i=0;i<points.length;i++){
          const [x,y]=points[i];
          if(i)line(...points[i-1],x,y,'#2d8ca5');
          line(...previous[i],x,y,i===20||i===24?gold:'#18526a');
        }
      }
      previous=points;
    }
    c.restore();
    const x=w*(.5+aim*.13), y=h*(.55+lift*.2), unit=Math.min(w*.135,h*.23);
    c.save();c.translate(x,y);c.rotate(aim*.32+.06*Math.sin(time));
    for(const a of [-1,1]){
      c.save();c.scale(a*unit,unit);
      c.beginPath();c.moveTo(.12,.06);c.lineTo(.22,.06);c.lineTo(.39,1.3);c.lineTo(.04,1.3);
      c.fillStyle=gradient(.06,1.2,cyan,cyan+'00');c.fill();
      c.beginPath();c.moveTo(0,-.55);c.lineTo(.17,-.27);c.lineTo(.95,.12);c.lineTo(.92,.2);
      c.lineTo(.26,.12);c.lineTo(.11,.22);c.lineTo(0,.15);
      c.fillStyle='#0c2434';c.fill();c.strokeStyle=text;c.lineWidth=.016;c.stroke();
      line(.17,-.26,.24,.1,cyan,.022);line(0,-.18,.88,.13,cyan,.015);
      line(.85,.12,.98,.15,a>0?rose:gold,.048);
      c.restore();
    }
    c.restore();
    line(w*.5-9,h*.44,w*.5+9,h*.44,text);
    line(w*.5,h*.44-9,w*.5,h*.44+9,text);
    for(let i=0;i<19;i++){
      const len=i%3?5:12,y=h*.23+i*h*.03;
      line(9,y,9+len,y,cyan);line(w-9,y,w-9-len,y,cyan);
    }
  }
  run({
    description:t('Fictional mail flight over a blue wireframe valley.','Fikcyjny lot pocztowy przez błękitną dolinę z siatki linii.'),
    fps:24,
    tap(x,y){aim=x*2-1;lift=y;},move(x,y){aim=x*2-1;lift=y;},
    key(k){if(k==='ArrowLeft'||k==='ArrowRight')step(k==='ArrowLeft'?-1:1);
      else if(k===' '||k==='Enter')switchCamera();
      else if(k==='ArrowUp'||k==='ArrowDown')lift=clamp(lift+(k==='ArrowUp'?-.1:.1),0,1);
      else return false;return true;},
    draw(w,h,time){
      const indexNow=index(),part=routes[indexNow],sec=(time-origin)%12;
      if(shown!==indexNow){shown=indexNow;stage.textContent=(shown+1)+'/5 '+part[0];}
      const wide=w>570,margin=wide?14:7,gap=8;
      const right=wide?Math.min(w*.28,290):0,foot=wide?74:55;
      const small=wide?0:clamp(h*.22,67,140);
      const width=w-margin*2-(wide?right+gap:0),height=h-margin*2-foot-small-gap*(wide?1:2);
      rect(0,0,w,h,'#02070e');
      c.save();c.translate(margin,margin);panel(0,0,width,height);
      c.save();c.beginPath();c.rect(1,1,width-2,height-2);c.clip();
      if(view)map(width,height,time,shown,sec/12);else flight(width,height,time,shown);
      rect(0,0,width,23,'#03101ce8');label('RUNE / 06',9,12,12,gold);
      label('T+ '+String(shown*12+Math.floor(sec)).padStart(2,'0')+'.'+Math.floor(sec*10)%10,width-9,12,12,text,'right');
      rect(0,height-3,width*sec/12,3,cyan);c.restore();
      const y=height+gap;
      const rh=wide?Math.min(right,height*.52):small;
      const rx=wide?width+gap:0,ry=wide?0:y,rw=wide?right:Math.min(112,width*.34);
      panel(rx,ry,rw,rh);
      radar(rx+rw/2,ry+rh/2,Math.min(rw,rh)*.43,time);
      if(wide)plots(rx,rh+gap,right,h-margin*2-rh-gap,time,part);
      else plots(rw+gap,y,width-rw-gap,small,time,part);
      const log=h-margin*2-foot;
      panel(0,log,width,foot);
      label('LOG / 0'+(shown+1),9,log+foot*.25,11,gold);
      const scale=clamp(width/24,10,14);
      label('01   '+part[1],9,log+foot*.53,scale,text);
      label('02   '+(sec<3?'…':part[2]),9,log+foot*.81,scale,cyan);
      if(width>470){
        c.beginPath();
        for(let i=0;i<150;i++){
          const wave=Math.cos(i*.44+time*5)*Math.sin(i*.15-time*3);
          c.lineTo(width*(.68+i*.002),log+foot*(.5+.32*wave));
        }
        c.strokeStyle=gold;c.lineWidth=1.5;c.stroke();
      }
      c.restore();
    }
  });
})();
