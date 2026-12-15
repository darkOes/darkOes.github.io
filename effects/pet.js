(() => {
  'use strict';
  const {c,t,run,hint,make,button,overlay,rand,tau,rect,line,circle,label,gradient,get,put}=FX;
  const key='dk-byte-v1', yellow='#fcee0a',mint='#72fff2',pink='#ff829f',white='#eafaff';
  const bubble=make('p','',overlay);bubble.className='bubble';bubble.setAttribute('role','status');
  const name=make('b',t('Byte','Bajt'),bubble);name.className='thought';
  const talk=make('span','',bubble);
  let counts=[0,0,0],action=-1,born=0,gaze=.5;
  try {
    const saved=JSON.parse(get(key));
    if(Array.isArray(saved)&&saved.length===3&&saved.every(n=>Number.isSafeInteger(n)&&n>=0&&n<1e9))counts=saved;
  }catch{}
  const bonds=()=>counts.filter(Boolean).length;
  const sum=()=>counts.reduce((a,b)=>a+b,0);
  talk.textContent=sum()?t('There you are!','Jesteś!'):t('Is this seat taken?','Wolne miejsce?');
  const phrases=[
    [t('purrrrr.exe','mrrrrrr.exe'),t('Right behind my ear.','Właśnie za uchem.'),t('I saved you a warm spot.','Zostawiłem ci ciepłe miejsce.')],
    [t('One byte at a time!','Po jednym bajcie!'),t('Tastes like the sea.','Smakuje jak morze.'),t('Crunch. Nom. Repeat.','Chrup. Mniam. Powtórz.')],
    [t('That star is mine!','Ta gwiazdka jest moja!'),t('Gravity is optional.','Grawitacja? Po co?'),t('Did you see that jump?','Ale skok! Widzisz?')]
  ];
  function update(ok=true){
    hint((ok?'':t('Session only. ','Tylko w tej sesji. '))+
      (bonds()<3?t('Try all 3 actions to earn a crown','Wypróbuj 3 akcje i zdobądź koronę')+' · '+bonds()+'/3':
       t('Crowned companion','Przyjaciel w koronie')+' · ♥ '+sum())+' · 1 / 2 / 3');
  }
  function react(n) {
    const old=bonds();
    action=n; born=FX.clock;
    const phrase=phrases[n][counts[n]%3];counts[n]++;
    talk.textContent=old===2&&bonds()===3?t('A crown! For me?','Korona? Dla mnie?'):phrase;
    update(put(key,JSON.stringify(counts)));
  }
  [t('Pet','Pogłaszcz'),t('Feed','Nakarm'),t('Play','Zabawa')].forEach((text,i)=>{
    const b=button(text,()=>react(i)); b.setAttribute('aria-keyshortcuts',String(i+1));
  });
  update();
  run({
    description:t('An ASCII cat on a windowsill. Tap to pet.','Kot ASCII na parapecie. Dotknij, by pogłaskać.'),
    fps:20,
    tap(x){gaze=x;react(0);},move(x){gaze=x;},
    key(k){if(['1','2','3'].includes(k))react(Number(k)-1);else if(k===' '||k==='Enter')react(0);else return false;return true;},
    draw(w,h,time,paused){
      const floor=h*.82, center=w*.5, age=paused?.62:time-born;
      const active=age<2.6?action:-1,d=Math.max(.1,Math.min(w/24,h/21));
      rect(0,0,w,h,gradient(0,h,'#030912','#102946','#395678','#19344b'));
      for(let i=0;i<80;i++)rect(w*rand(i),h*.6*rand(2*i+6),1,1,'#93b7e0');
      for(let j=0;j<2;j++)for(let i=0;i<28;i++){
        const step=w/26,x=i*step,y=floor-h*(.09+rand(i+j*117)*.3-j*.14);
        rect(x,y,step*1.04,floor-y,j?'#040c19':'#102035');
        for(let l=0;l<12;l++)if(rand(l*70+i)>.58)rect(x+step*.28,y+l*7+4,step*.42,2,i%5?'#397897':'#c99967');
      }
      for(let i=0;i<180;i++){
        const x=w*rand(i),y=(rand(i+8)*h+time*(60+rand(i+11)*100))%h;
        line(x,y,x-3,y+12,'#b3eaff22');
      }
      for(const x of [w*.12,w*.88]){rect(x,0,6,floor,'#060c17');rect(x+6,0,1,floor,'#4e738c');}
      rect(0,floor-4,w,4,'#4d8194');rect(0,floor,w,h-floor,gradient(floor,h-floor,'#12304a','#071321','#030609'));
      c.beginPath();c.ellipse(center,floor+5,d*6,d*.48,0,0,tau);c.fillStyle='#010812';c.fill();
      const sway=active===0?Math.sin(age*10)*.22:0;
      const hop=active===2?Math.abs(Math.sin(age*5))*(1-age/2.6)*d*1.5:0;
      const high=floor-hop;
      c.save();c.translate(center,high);
      for(let i=0;i<10;i++){
        const f=i/9;
        label(i===9?'*':'#',d*(4+Math.sin(f*2.85)*2.1+f*Math.sin(time*3)*.65),d*(-.7-f*3.3),d,mint,'center');
      }
      const row=(s,y,color=white)=>label(s,0,d*y,d,color,'center');
      row(' /           \\ ',-3.6);row(' /    : : :    \\ ',-2.6);
      row(' |    /   \\    | ',-1.6);row('(_____)   (_____)',-.6);
      if(bonds()>=1)row('===[ * ]===',-3.85,bonds()>=2?pink:mint);
      c.translate(d*(gaze-.5)*.8,d*(Math.sin(time*2)*.08+sway));
      c.fillStyle='#071321';c.beginPath();c.ellipse(0,-d*6.6,d*5.4,d*3.2,0,0,tau);c.fill();
      row('/\\           /\\',-10.45,mint);
      row('/  \\_________/  \\',-9.45,mint);
      row('/   .    :    .   \\',-8.45);
      row('|                 |',-7.45);
      const eye=active===0?'^':active===1?'*':time%5>4.78?'-':gaze<.28?'<':gaze>.72?'>':'O';
      row('  '+eye+'       '+eye+'  ',-7.45,yellow);
      row('--{  ///   v   ///  }--',-6.45);
      row(active===1&&Math.sin(age*10)>0?'--\\      O      /--':'--\\     \\_/     /--',-5.45);
      row('  \\___________/  ',-4.45,mint);
      if(bonds()===3){row('v^v^v',-11.25,yellow);row('[===]',-10.25,yellow);}
      c.restore();
      if(active>=0)for(let i=0;i<5;i++){
        const f=(age*.63+i*.2)%1;
        const x=center+(i%2?1:-1)*d*(6+f*2);
        c.globalAlpha=1-f*.77;
        label(['<3','><>','+'][active],x,high-d*(4+f*7),d*1.18,[pink,mint,yellow][active],'center');
      }
    }
  });
})();
