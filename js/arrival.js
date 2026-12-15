// A single uninterrupted descent. Nothing here gates boot or starts audio.
(() => {
  'use strict';
  const t=(en,pl)=>DK.pl?pl:en;
  const seenKey='dk-arrival-1';
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  let progress=1;
  function play(quick=false){
    if(document.querySelector('dialog[open]:not(#dk-os)'))return;
    if(window.DKOS?.active||window.DKOS?.space!=='city')window.DKOS?.open('city');
    const before=document.activeElement,layer=document.createElement('dialog');
    const previous=window.DKGhost?.previousVisit;
    const ago=previous&&new Intl.DateTimeFormat(DK.pl?'pl-PL':'en-GB',{
      day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'
    }).format(previous);
    const checks=[
      t('Neural interface','Interfejs neuronowy'),
      t('Skyline connection','Połączenie z miastem'),
      t('GHOST online','GHOST w sieci'),
      t('Unknown signal','Nieznany sygnał')+' · 02:03'
    ];
    layer.id='dk-arrival';layer.setAttribute('aria-label',t('City approach','Przylot do miasta'));
    layer.innerHTML=`
      <canvas aria-hidden="true"></canvas>
      <header><span class="da-mark">DARKOES <b>// OS</b></span><span>NIGHT BUILD</span></header>
      <div class="da-readout">
        <h2>darkOes<span> OS</span></h2>
        <div class="da-progress"><i></i></div>
        <div class="da-list">${checks.map((line,i)=>'<div><b>[ '+(i===3?'??':'OK')+' ]</b>'+line+'</div>').join('')}</div>
      </div>
      <div class="da-message"><b>GHOST</b>${previous?t('Welcome back, netrunner.','Dobrze cię znów widzieć.'):t('Welcome, netrunner.','Witaj w mieście, netrunnerze.')}<small></small></div>
      <div class="da-bottom"><span>NC &nbsp;/&nbsp; <output>00</output></span>
        <button type="button">${t('Skip','Pomiń')} &nbsp; ↵</button></div>`;
    if(ago)layer.querySelector('small').textContent=t('Last visit · ','Ostatnia wizyta · ')+ago;
    const canvas=layer.querySelector('canvas'),g=canvas.getContext('2d',{alpha:true});
    if(!g||!layer.showModal)return;
    const readout=layer.querySelector('.da-readout'),header=layer.querySelector('header');
    const message=layer.querySelector('.da-message'),list=layer.querySelectorAll('.da-list div');
    const output=layer.querySelector('output'),bar=layer.querySelector('i');
    const root=document.body;
    let id,backup,done=false;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const calm=DK.RM||reduce.matches;
    const duration=calm?2400:quick?1080:4350;
    function finish(){
      if(done)return;
      done=true;progress=1;
      cancelAnimationFrame(id);clearTimeout(backup);
      removeEventListener('pagehide',finish);
      reduce.removeEventListener?.('change',finish);
      root.classList.remove('da-landing');
      for(const name of ['--da-y','--da-scale','--da-ui'])root.style.removeProperty(name);
      if(layer.open)layer.close();
      layer.remove();
      if(before?.isConnected&&before!==root)before.focus({preventScroll:true});
    }
    const skip=layer.querySelector('button');
    skip.onclick=finish;
    layer.oncancel=finish;
    layer.onkeydown=e=>{
      if(!['Enter','Escape',' '].includes(e.key))return;
      e.stopPropagation();e.preventDefault();finish();
    };
    document.body.append(layer);
    layer.showModal();
    addEventListener('pagehide',finish);
    reduce.addEventListener?.('change',finish);
    backup=setTimeout(finish,duration+400);
    if(!quick&&!calm)root.classList.add('da-landing');
    // Render wisps once. Different depths use the same camera as the star field.
    let seed=203;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    function vapor(color){
      const texture=document.createElement('canvas');
      texture.width=480;texture.height=270;
      const ctx=texture.getContext('2d');
      for(let j=0;j<90;j++){
        const a=rnd()*Math.PI*2,r=Math.sqrt(rnd());
        const x=240+142*r*Math.cos(a),y=135+60*r*Math.sin(a),s=18+rnd()*58;
        const fog=ctx.createRadialGradient(x,y,0,x,y,s);
        fog.addColorStop(0,color+'2a');fog.addColorStop(.52,color+'12');fog.addColorStop(1,color+'00');
        ctx.fillStyle=fog;ctx.fillRect(x-s,y-s,2*s,2*s);
      }
      return texture;
    }
    const clouds=quick||calm?[]:['#506fb4','#328795','#714ba7'].map(vapor);
    const particles=Array.from({length:390},(_,i)=>({x:rnd()*2-1,y:rnd()*2-1,z:.25+rnd()*1.5,
      light:.28+.69*rnd(),hue:['#6ec0e0','#ebc2ff','#dddfff','#81fff2'][i%4]}));
    const wisps=Array.from({length:24},(_,i)=>({x:(i%2?1:-1)*(.06+rnd()*.59),y:rnd()*.86-.43,z:.5+i/20}));
    let start,prev=-100;
    function draw(now){
      start??=now;
      const f=(now-start)/duration;
      if(f>=1){finish();return;}
      id=requestAnimationFrame(draw);
      if(now-prev<23)return;
      prev=now;
      const w=layer.clientWidth,h=layer.clientHeight;
      if(!w||!h)return;
      const scale=Math.min(1.5,devicePixelRatio,1680/Math.max(w,h));
      if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
        canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
      }
      g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,w,h);
      const descent=calm?0:quick?0:smooth((f-.28)/.68);
      const fade=calm?0:quick?smooth((f-.45)/.55):smooth((f-.51)/.4);
      const hud=calm?1:quick?0:1-smooth((f-.4)/.14);
      readout.style.opacity=header.style.opacity=hud;
      message.style.opacity=calm?0:quick?1-fade:smooth((f-.47)/.08)*(1-smooth((f-.72)/.1));
      const pct=calm?1:Math.min(1,f*2.15);
      bar.style.transform='scaleX('+pct+')';
      output.value=quick||calm?'ONLINE':String(Math.floor(100*f)).padStart(2,'0')+'%';
      list.forEach((row,i)=>row.style.opacity=pct>.05+.222*i?1:.18);
      if(!quick&&!calm){
        progress=smooth((f-.57)/.35);
        root.style.setProperty('--da-scale',String(.87+.13*descent));
        root.style.setProperty('--da-y',((1-descent)*22)+'vh');
        root.style.setProperty('--da-ui',String(smooth((f-.83)/.17)));
      }
      const sky=g.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,'#030610');sky.addColorStop(.62,'#0b1930');sky.addColorStop(1,'#080d1a');
      g.globalAlpha=(1-fade)*(quick?.82:1);g.fillStyle=sky;g.fillRect(0,0,w,h);
      if(calm||quick)return;
      const travel=f*.04+descent*1.35;
      const span=Math.max(w,h*.95),cx=w*.5,cy=h*.53;
      for(const star of particles){
        const z=star.z-travel;if(z<.08)continue;
        const x=cx+star.x*span/z,y=cy+star.y*span/z;
        if(x<0||x>w||y<0||y>h)continue;
        g.globalAlpha=star.light*(1-fade)*(.4+.6*smooth(Math.abs(star.x)*5));
        g.strokeStyle=star.hue;g.lineWidth=Math.min(2,1.15/z);
        const speed=.0006+descent*(1-descent)*.105;
        g.beginPath();g.moveTo(x,y);g.lineTo(cx+star.x*span/(z+speed),cy+star.y*span/(z+speed)+.8);g.stroke();
      }
      for(const [i,p] of wisps.entries()){
        const z=p.z-travel;if(z<.17)continue;
        const x=cx+p.x*span/z,y=cy+p.y*span/z,r=span*.43/z;
        if(x+r<0||x-r>w||y+r*.6<0||y-r*.6>h)continue;
        g.globalAlpha=(.15+.73*smooth((f-.36)/.2))*(1-smooth((f-.66)/.29))*smooth((z-.17)/.25);
        g.drawImage(clouds[i%3],x-r,y-r*.56,r*2,r*1.12);
      }
      g.globalAlpha=1;
    }
    draw(performance.now());
  }
  window.DKArrival={play,start(){
    if(DK.RM)return;
    let quick=false;
    try{quick=localStorage.getItem(seenKey)==='1';localStorage.setItem(seenKey,'1');}catch{}
    play(quick);
  },get progress(){return progress;}};
})();
