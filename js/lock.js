// An optional, local clock view for darkOes OS. No password or session state.
(() => {
  'use strict';
  const {pl,RM}=DK, t=(en,polish)=>pl?polish:en;
  const panel=document.createElement('dialog');
  panel.id='dk-lock';
  panel.setAttribute('aria-labelledby','dkl-title');
  panel.setAttribute('aria-describedby','dkl-hint');
  panel.innerHTML=`
    <div class="dkl-scene" aria-hidden="true">
      <div class="dkl-stars"></div>
      <svg class="dkl-city" viewBox="0 0 1440 228" preserveAspectRatio="none"></svg>
    </div>
    <div class="dkl-screen">
      <div class="dkl-top">
        <h2 id="dkl-title"><i>&gt;_</i> darkOes OS</h2>
        <span class="dkl-motif">0<span>+</span>2<span>=</span>1</span>
      </div>
      <div class="dkl-center">
        <div class="dkl-watch">
          <div class="dkl-local"></div>
          <time class="dkl-time"></time>
          <div class="dkl-track" aria-hidden="true"><i></i></div>
          <div class="dkl-calendar"></div>
        </div>
        <div class="dkl-print">
          <div class="dkl-frame">
            <canvas class="dkl-copy" hidden role="img"></canvas>
            <span class="dkl-idle" aria-hidden="true">0+2=1</span>
          </div>
          <div class="dkl-credit" aria-hidden="true"><span>whoami</span><i></i><span>ASCII</span></div>
        </div>
      </div>
      <div class="dkl-foot">
        <button type="button" class="dkl-back" autofocus>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l8-8 8 8M4 20l8-8 8 8"/></svg>
          <span></span>
        </button>
        <p id="dkl-hint"></p>
      </div>
    </div>
    <div class="dkl-stage" aria-hidden="true"></div>`;
  const $=selector=>panel.querySelector(selector);
  $('.dkl-local').textContent=t('Local time','Czas lokalny');
  $('.dkl-back span').textContent=t('Unlock','Odblokuj');
  $('#dkl-hint').textContent=t('Swipe up, press Enter or Esc','Przesuń w górę lub wciśnij Enter albo Esc');
  const copy=$('.dkl-copy'), stage=$('.dkl-stage');
  copy.setAttribute('aria-label',t('ASCII portrait of a girl and a wolf','Dziewczyna z wilkiem. Portret ASCII.'));
  panel.classList.toggle('dkl-quiet',RM);
  document.body.append(panel);

  // The skyline is deterministic. A whole row of windows shares one SVG path.
  function skyline() {
    const svg=$('.dkl-city'), ns='http://www.w3.org/2000/svg';
    let seed=203;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function path(d,style){
      const shape=document.createElementNS(ns,'path');
      shape.setAttribute('d',d);shape.setAttribute('class',style);svg.append(shape);
    }
    for(let n=0;n<3;n++) {
      let mass='',windows='',tops='';
      for(let x=0;x<1440;){
        const w=Math.round(14+random()*(30+n*10)), depth=Math.abs(720-x)/720;
        const h=Math.round((40+random()*107)*(1-n*.25)*(.51+.77*depth)), y=228-h;
        mass+='M'+x+' 229V'+y+'h'+w+'V229Z';
        if(h>55 && random()>.38){
          const a=x+Math.round(.38*w);
          mass+='M'+a+' '+y+'v-14h7v14ZM'+(a+2)+' '+(y-14)+'v-15h2v15Z';
          tops+='M'+(a+1)+' '+(y-31)+'h4v3h-4Z';
        }
        for(let r=y+5;r<224;r+=9) for(let u=x+4;u<x+w-5;u+=7)
          if(random()>.79)windows+='M'+u+' '+r+'h3v2h-3Z';
        x+=w+Math.floor(random()*4);
      }
      path(mass,'dkl-level-'+n);
      path(windows,'dkl-lights');
      path(tops,'dkl-tip');
    }
  }
  const clock=$('.dkl-time'), calendar=$('.dkl-calendar'), sweep=$('.dkl-track i');
  const dateFormat=new Intl.DateTimeFormat(pl?'pl-PL':'en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const pad=value=>String(value).padStart(2,'0');
  let timer=0, capture=0, returnTo, frame, marker, gesture, drawn=false;
  function tick() {
    clearTimeout(timer);
    if(!panel.open || document.hidden)return;
    const now=new Date(), text=pad(now.getHours())+':'+pad(now.getMinutes());
    if(clock.textContent!==text){
      clock.dateTime=text;clock.textContent=text;
    }
    const label=dateFormat.format(now);
    if(calendar.textContent!==label)calendar.textContent=label;
    sweep.style.transform='scaleX('+((now.getSeconds()+1)/60)+')';
    timer=setTimeout(tick,(RM?60-now.getSeconds():1)*1000-now.getMilliseconds()+12);
  }

  // portrait.js owns every pixel. Its IntersectionObserver pauses offscreen
  // canvases, including Contact in a minimized window. Briefly expose only
  // the existing frame to the viewport behind this opaque dialog.
  function restoreFrame() {
    clearTimeout(capture);
    if(marker?.parentNode && frame?.parentNode===stage)marker.replaceWith(frame);
    else marker?.remove();
    marker=frame=null;
  }
  function portrait() {
    const source=document.getElementById('face');
    if(!source)return;
    const ctx=copy.getContext('2d');
    if(!ctx)return;
    const rect=source.getBoundingClientRect();
    const visible=rect.width>0 && rect.height>0 && rect.bottom>0 && rect.right>0 &&
      rect.top<innerHeight && rect.left<innerWidth;
    if(!RM && !visible){
      frame=source.closest('.portrait-frame');
      if(frame?.parentNode){
        marker=document.createComment('whoami');
        frame.before(marker);stage.append(frame);
      }
    }
    const start=performance.now();
    function sample() {
      if(!panel.open || document.hidden){restoreFrame();return;}
      // The untouched default canvas is 300 × 150. The actual portrait
      // is square even when browser zoom makes its backing store smaller.
      const ready=source.width>0 && source.width===source.height;
      if(ready){
        try {
          if(copy.width!==source.width)copy.width=source.width;
          if(copy.height!==source.height)copy.height=source.height;
          ctx.clearRect(0,0,copy.width,copy.height);
          ctx.drawImage(source,0,0);
          copy.hidden=false;
        } catch {restoreFrame();return;}
      }
      if(RM || performance.now()-start>2700){restoreFrame();return;}
      capture=setTimeout(sample,85);
    }
    sample();
  }
  function resetGesture() {
    gesture=null;
    panel.style.removeProperty('--dkl-y');
  }
  function cleanup() {
    clearTimeout(timer);restoreFrame();resetGesture();
    if(returnTo?.isConnected && !panel.open && document.activeElement!==returnTo)
      returnTo.focus({preventScroll:true});
    returnTo=null;
  }
  function close() {
    if(!panel.open)return;
    panel.close();cleanup();
  }
  function open() {
    if(panel.open || typeof panel.showModal!=='function')return false;
    if(!drawn){skyline();drawn=true;}
    returnTo=document.activeElement;
    panel.classList.toggle('dkl-winter',!!document.querySelector('.hero.winter'));
    const os=document.getElementById('dk-os');
    const ink=getComputedStyle(document.documentElement).getPropertyValue('--os-accent').trim() ||
      (os && getComputedStyle(os).getPropertyValue('--os-accent').trim());
    if(ink)panel.style.setProperty('--dkl-ink',ink);
    else panel.style.removeProperty('--dkl-ink');
    panel.showModal();tick();portrait();
    return true;
  }
  $('.dkl-back').onclick=close;
  panel.addEventListener('cancel',e=>{e.preventDefault();close();});
  panel.addEventListener('close',()=>{if(!panel.open)cleanup();});
  panel.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    e.stopPropagation();
    if(['Escape','Enter',' ','ArrowUp'].includes(e.key)){
      e.preventDefault();if(!e.repeat)close();
    }
  });
  panel.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || gesture)return;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY};
    // Keep a simple tap on the button a native button click.
    if(!e.target.closest('button'))panel.setPointerCapture?.(e.pointerId);
  });
  panel.addEventListener('pointermove',e=>{
    if(e.pointerId!==gesture?.id || RM)return;
    const rise=Math.min(32,Math.max(0,gesture.y-e.clientY)*.23);
    panel.style.setProperty('--dkl-y',-rise+'px');
  });
  panel.addEventListener('pointerup',e=>{
    if(e.pointerId!==gesture?.id)return;
    const dy=gesture.y-e.clientY, dx=Math.abs(gesture.x-e.clientX);
    resetGesture();
    if(dy>Math.min(72,innerHeight*.14) && dy>dx*1.35) close();
  });
  for(const name of ['pointercancel','lostpointercapture'])panel.addEventListener(name,e=>{
    if(e.pointerId===gesture?.id)resetGesture();
  });
  document.addEventListener('visibilitychange',()=>{
    if(!panel.open)return;
    restoreFrame();resetGesture();tick();
    if(!document.hidden)portrait();
  });
  window.DKLock={open,close,get isOpen(){return panel.open;}};
})();
