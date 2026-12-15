(() => {
  'use strict';
  const {c,t,run,hint,button,make,rand,tau,clamp,rect,circle,line,label}=FX;
  const charset='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ<>+*#%&?!=:/|^';
  const colors=['#4bffa3','#1de4ff','#ffc766'];
  let x=.5,y=.48,birth=-.75,palette=0,speed=1,origin=0,phase=0,pulses=0;
  const atlas=document.createElement('canvas'), a=atlas.getContext('2d');
  atlas.width=charset.length*24; atlas.height=96;
  a.font='bold 31px monospace'; a.textAlign='center'; a.textBaseline='middle';
  function tint() {
    a.clearRect(0,0,atlas.width,atlas.height);
    [colors[palette],'#eefffc'].forEach((color,row)=>{
      a.fillStyle=color;
      for(let i=0;i<charset.length;i++)a.fillText(charset[i],i*24+12,row*48+24);
    });
  }
  tint();
  function pulse(){ birth=FX.clock; pulses++; }
  button(t('Pulse','Impuls'),pulse);
  const color=button(t('Mint','Mięta'),()=>{
    palette=(palette+1)%3; tint();
    color.textContent=[t('Mint','Mięta'),t('Ice','Lód'),t('Amber','Bursztyn')][palette];
    pulse();
  },t('Change color','Zmień kolor'));
  const slider=make('input','');
  slider.type='range'; slider.min=.25; slider.max=2.5; slider.step=.25; slider.value=1;
  slider.setAttribute('aria-label',t('Rain speed','Prędkość deszczu'));
  const rate=make('strong','1×');
  slider.oninput=()=>{
    phase+=(FX.clock-origin)*speed; origin=FX.clock; speed=+slider.value;
    rate.textContent=speed+'×';
  };
  hint(t('Drag to bend the rain. Tap or use arrows and Space.','Przeciągnij, by zakrzywić deszcz. Dotknij lub użyj strzałek i spacji.'));
  run({
    description:t('Falling green letters bend around the pointer and scatter in waves.','Deszcz znaków omija kursor i rozchodzi się falami.'),
    tap(u,v){ x=u;y=v;pulse(); },
    move(u,v){ x=u;y=v; },
    key(k) {
      if(k===' '||k==='Enter')pulse();
      else if(k.startsWith('Arrow')){
        x=clamp(x+.05*((k==='ArrowRight')-(k==='ArrowLeft')),0,1);
        y=clamp(y+.05*((k==='ArrowDown')-(k==='ArrowUp')),0,1);
      }else return false;
      return true;
    },
    draw(w,h,time,paused){
      const now=phase+(time-origin)*speed, px=x*w,py=y*h;
      const unit=clamp(Math.sqrt(w*h/6700),9,24), aura=Math.min(w,h)*.23;
      const ring=paused ? (.15+pulses%4*.09)*Math.min(w,h) : (time-birth)*Math.max(w,h)*.72;
      rect(0,0,w,h,'#010709');
      const glow=c.createRadialGradient(px,py,0,px,py,aura*1.6);
      glow.addColorStop(0,colors[palette]+'27'); glow.addColorStop(1,'#00000000');
      rect(0,0,w,h,glow);
      c.globalCompositeOperation='lighter';
      for(let layer=0;layer<2;layer++){
        const step=unit*(layer?1.46:1), rows=Math.ceil(h/(step*1.32));
        for(let i=0;i<w/step+1;i++){
          const seed=i+layer*1157;
          const tail=8+Math.floor(rand(seed+22)*19),cycle=tail+4+Math.floor(rand(seed+12)*12);
          const fall=rand(seed)*cycle+now*(layer?9:5)*(1+rand(seed-37));
          for(let j=0;j<=rows;j++){
            const age=(Math.floor(fall)-j+cycle*rows)%cycle;
            if(age>tail)continue;
            const tx=i*step+step*.5,ty=j*step*1.32,dx=tx-px,dy=ty-py,d=Math.hypot(dx,dy)+.01;
            const wave=Math.max(0,1-Math.abs(d-ring)/(unit*4));
            const lens=Math.max(0,1-d/aura);
            const push=(lens*lens*.55*aura+wave*step*1.2)/d;
            const bx=tx+dx*push-dy*lens*.28, by=ty+dy*push+dx*lens*.28;
            const char=Math.floor(rand(seed*800+j+Math.floor(now*2)*37)*charset.length);
            const light=age===0||wave>.68;
            c.globalAlpha=clamp((1-age/tail)**1.4*(layer?.9:.37)+wave*.8+lens*.35,0,1);
            if(light)rect(bx-step*.54,by-step*.72,step,step*1.4,colors[palette]+'38');
            c.drawImage(atlas,char*24,light?48:0,24,48,bx-step*.5,by-step*.85,step,step*1.7);
          }
        }
      }
      c.globalAlpha=1;
      const ink=colors[palette];
      circle(px,py,unit*1.85,ink+'94');
      line(px-6,py,px+6,py,'#fff');line(px,py-6,px,py+6,'#fff');
      if(ring<Math.hypot(w,h))circle(px,py,ring,ink+'57');
      label(Math.round(px)+' · '+Math.round(py),clamp(px,48,w-48),clamp(py+unit*2+10,10,h-10),11,ink,'center');
    }
  });
})();
