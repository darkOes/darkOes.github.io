(() => {
  'use strict';
  const {c,t,lang,run,hint,make,button,overlay,rand,tau,clamp,rect,circle,line,gradient}=FX;
  const moods=[
    ['#050d23','#23446a','#83cbc1','#73ffc1','#97ddff'],
    ['#0c081d','#502f66','#fc957d','#ff9585','#ffdfbb'],
    ['#090d21','#303664','#8196e9','#79b6ff','#baa7ff']
  ];
  let palette=0,stamp='',star=null;
  const clock=make('div','',overlay); clock.className='clock';
  const time=make('time','',clock), date=make('p','',clock);
  const local=new Intl.DateTimeFormat(lang==='pl'?'pl-PL':'en-GB',{weekday:'short',day:'numeric',month:'short'});
  function update(){
    const d=new Date(), text=[d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
    if(text===stamp)return;
    stamp=text;time.dateTime=text;time.textContent=text;date.textContent=local.format(d);
  }
  update(); setInterval(update,15000);
  const style=button('',()=>change(1),t('Change sky','Zmień niebo'));
  function change(n){palette=(palette+3+n)%3;style.textContent=[t('Aurora','Zorza'),t('Dusk','Zmierzch'),t('Indigo','Indygo')][palette];}
  change(0);
  const toggle=button(t('Clock','Zegar'),()=>{
    clock.hidden=!clock.hidden;toggle.setAttribute('aria-pressed',String(!clock.hidden));
  });
  toggle.setAttribute('aria-pressed','true');
  function wish(x=.75,y=.27){star={x,y,start:FX.clock};}
  button(t('Make a wish','Życzenie'),()=>wish(.3+.55*rand(FX.clock),.07+.33*rand(FX.clock+5)));
  hint(t('Tap the sky for a shooting star. Move or press Tab to show controls.','Dotknij nieba, by zobaczyć spadającą gwiazdę. Porusz myszą lub naciśnij Tab, aby wrócić do menu.'));
  run({
    description:t('A moonlit lake, drifting northern lights and the local time.','Jezioro w świetle księżyca, zorza i czas lokalny.'),
    fps:20,
    tap:wish,
    key(k){if(k==='ArrowLeft'||k==='ArrowRight')change(k==='ArrowLeft'?-1:1);
      else if(k===' '||k==='Enter')wish();else return false;return true;},
    draw(w,h,now,paused){
      const [dark,blue,mist,aurora,moon]=moods[palette], coast=h*.67;
      const mx=w*.755,my=h*.245,r=Math.min(w*.093,h*.09);
      rect(0,0,w,h,gradient(0,coast,dark,blue,mist));
      for(let i=0;i<Math.min(550,w*.48);i++) {
        const x=rand(i)*w,y=rand(i+310)*coast;
        c.globalAlpha=.5+.3*Math.sin(now+i*3); rect(x,y,i%6?1:2,i%6?1:2,'#d7f0ff');
      }
      c.globalAlpha=1;
      const curtain=gradient(0,h*.22,aurora+'00',aurora+'32',aurora+'a4',aurora+'00');
      c.save();
      for(let i=0;i<w;i+=3) {
        const v=i/w;
        const y=h*(.12+.095*Math.sin(v*6+now*.16)+.03*Math.sin(v*17-now*.27)+.013*Math.sin(v*38-now*.4));
        c.save();c.translate(i,y);c.transform(1,0,-.17,1,0,0);
        c.globalAlpha=.32+.5*rand(i)+.15*Math.sin(i*.05+now);rect(0,0,3,h*.22,curtain);c.restore();
      }
      c.restore();
      const halo=c.createRadialGradient(mx,my,0,mx,my,r*3.4);
      halo.addColorStop(0,moon+'ad');halo.addColorStop(.38,moon+'36');halo.addColorStop(1,moon+'00');
      rect(0,0,w,coast,halo); circle(mx,my,r,moon,true);
      for(let i=0;i<28;i++){
        const a=rand(i)*tau,b=rand(i+35)*r*.78;
        circle(mx+b*Math.cos(a),my+b*Math.sin(a),(.02+.14*rand(i+33))*r,blue+'1b',true);
      }
      if(star||now%15>13){
        const age=star?(paused?.25:now-star.start):now%15-13;
        if(age<1.6){
          const sx=(star?.x??.55)*w,sy=(star?.y??.15)*h;
          const sign=sx>w/2?-1:1;
          const dx=Math.min(w,h)*.42*sign;
          const x=sx+dx*age,y=sy+h*.18*age;
          c.globalAlpha=clamp(1.6-age,0,1);
          const beam=c.createLinearGradient(x,y,x-dx*.5,y-h*.09);
          beam.addColorStop(0,'#fff');beam.addColorStop(1,moon+'00');
          line(x,y,x-dx*.5,y-h*.09,beam,2);circle(x,y,2,'#fff',true);c.globalAlpha=1;
        }else star=null;
      }
      const shore=['#233654','#13243c','#081321'];
      for(let layer=0;layer<3;layer++) {
        const points=[...Array(15)].map((_,i)=>rand(i+31*layer));
        const ridge=x=>{
          const u=x/w*13,a=Math.floor(u);
          return coast-h*((.15-layer*.045)*(.45+.8*(points[a]+(points[a+1]-points[a])*(u-a)))+.022*rand(Math.floor(x/4)+layer));
        };
        c.fillStyle=shore[layer];c.beginPath();c.moveTo(0,coast);
        for(let x=0;x<w;x+=3)c.lineTo(x,ridge(x));
        c.lineTo(w,ridge(w));c.lineTo(w,coast);c.fill();
        if(layer===2)for(let i=0;i<w/3;i++){
          const x=rand(i+9)*w,y=ridge(x)+h*.022,s=(.01+.053*rand(i))*h;
          for(let j=0;j<3;j++){
            const mid=y-s+j*s*.21,b=s*(.11+j*.04);
            c.beginPath();c.moveTo(x,mid);c.lineTo(x-b,mid+s*.6);c.lineTo(x+b,mid+s*.6);c.fill();
          }
        }
      }
      rect(0,coast,w,h-coast,gradient(coast,h-coast,blue,dark,'#030916'));
      for(let i=0;i<Math.min(2300,w*1.6);i++){
        const v=rand(i+45), y=coast+v*v*h*.33;
        const x=i%3?w*rand(i):mx+(rand(i)-.5)*(r*1.2+v*r*3)+8*Math.sin(now*1.7+v*93);
        const shine=Math.max(0,1-Math.abs(x-mx)/(r*(.8+v)));
        c.globalAlpha=.08+shine*rand(i+98)*.8;
        rect(x,y,(.4+rand(i+8))*w*.014*(.5+.45*Math.sin(now+i)+v),1+v,moon);
      }
      c.globalAlpha=1;
      for(let i=0;i<14;i++){
        const x=w*(.12+rand(i+1)*.23),s=rand(i)*h*.038;
        rect(x,coast-s,s*.64,s,'#030b16');rect(x+1,coast-s+2,2,2,'#ffb468');
        rect(x,coast+3,2,3+5*rand(i),'#ffc08368');
      }
    }
  });
})();
