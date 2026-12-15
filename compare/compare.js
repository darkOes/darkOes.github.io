(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const net=window.CompareNet;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const query=new URLSearchParams(location.search),lang=query.get('lang');
  let pl=lang==='pl';
  if(lang!=='pl'&&lang!=='en')try{pl=localStorage.getItem('dk-lang')==='pl';}catch{}
  const t=(en,polish)=>pl?polish:en;
  document.documentElement.lang=t('en','pl');
  document.title=t('Compare models','Porównaj modele')+' · Neural Net Playground';
  $('demo').href='?demo=overfit&lang='+document.documentElement.lang;
  $('lang').textContent=t('PL','EN');
  $('lang').setAttribute('aria-label',t('Przełącz na język polski','Switch to English'));
  $('lang').onclick=()=>{
    const url=new URL(location.href),next=t('pl','en');
    try{localStorage.setItem('dk-lang',next);}catch{}
    url.searchParams.set('lang',next);location.replace(url.href);
  };
  const buttons=[$('mint'),$('gold')];
  const cap=2000;
  let seed=net.seed,points=net.examples('rings',seed),label=0,pair,sets;
  let playing=false,last=0,frame=0,stroke=null;
  const edits=[],panels=[];
  $('preset').value='rings';
  $('split').value='20';
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const fmt=(n,digits)=>pl?n.toFixed(digits).replace('.',','):n.toFixed(digits);
  const note=text=>{$('feedback').textContent=text;};
  const resetMsg=t('Both models reset. Train or step one epoch.','Oba modele wyzerowane. Uruchom trening lub wykonaj jedną epokę.');
  const limitMsg=t('Point limit reached. Undo a stroke or pick a dataset.','Limit punktów. Cofnij ostatni ruch lub wybierz dane.');

  // Both panels cover exactly the same input domain, including after resizing.
  const W=138,H=92;
  function draw(panel){
    const {canvas,map,img,scores,model}=panel;
    const px=img.data,g=canvas.getContext('2d');
    const width=canvas.clientWidth;
    if(!width)return;
    const height=width*2/3,dpr=Math.min(2,window.devicePixelRatio||1);
    const w=Math.round(width*dpr),h=Math.round(height*dpr);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    g.setTransform(w/width,0,0,h/height,0,0);
    for(let i=0;i<H;i++)for(let j=0;j<W;j++){
      const k=i*W+j;
      const z=scores[k]=model.logit((j+.5)*3/W-1.5,1-(i+.5)*2/H);
      const strength=.15+.85*Math.min(1,Math.abs(z)/3);
      px[k*4]=z>=0?17+98*strength:13+2*strength;
      px[k*4+1]=z>=0?24+44*strength:25+75*strength;
      px[k*4+2]=z>=0?40-9*strength:42+58*strength;
      px[k*4+3]=255;
    }
    map.getContext('2d').putImageData(img,0,0);
    g.drawImage(map,0,0,width,height);
    g.strokeStyle='#c9dded17';g.lineWidth=.8;g.beginPath();
    for(let i=1;i<12;i++){const x=i*width/12;g.moveTo(x,0);g.lineTo(x,height);}
    for(let i=1;i<8;i++){const y=i*height/8;g.moveTo(0,y);g.lineTo(width,y);}
    g.stroke();g.strokeStyle='#d5efff40';g.beginPath();
    g.moveTo(width/2,0);g.lineTo(width/2,height);g.moveTo(0,height/2);g.lineTo(width,height/2);g.stroke();

    // Interpolate the zero contour of each cell rather than snapping it to pixels.
    const sx=width/W,sy=height/H;
    g.strokeStyle='#e3faffcc';g.lineWidth=1.45;g.beginPath();
    for(let i=0;i<H-1;i++)for(let j=0;j<W-1;j++){
      const k=i*W+j,a=scores[k],b=scores[k+1],c=scores[k+W+1],d=scores[k+W];
      if((a>=0)===(b>=0)&&(a>=0)===(c>=0)&&(a>=0)===(d>=0))continue;
      const x=sx*(j+.5),y=sy*(i+.5);
      let linked=false;
      const vertex=(u,v)=>{if(linked)g.lineTo(u,v);else g.moveTo(u,v);linked=!linked;};
      if((a>=0)!==(b>=0))vertex(x+sx*a/(a-b),y);
      if((b>=0)!==(c>=0))vertex(x+sx,y+sy*b/(b-c));
      if((c>=0)!==(d>=0))vertex(x+sx*d/(d-c),y+sy);
      if((d>=0)!==(a>=0))vertex(x,y+sy*a/(a-d));
    }
    g.stroke();
    const radius=clamp(width/128,2.7,4.6);
    for(let i=0;i<points.length;i++){
      const [a,b,y]=points[i],held=sets.held[i],r=radius+(held ? .65 : 0);
      const u=(a+1.5)*width/3,v=(1-b)*height/2;
      if((model.logit(a,b)>=0)!==!!y){
        g.beginPath();g.arc(u,v,r+2.7,0,2*Math.PI);
        g.strokeStyle='#f8fbffb5';g.lineWidth=1;g.stroke();
      }
      g.beginPath();
      if(y){
        const q=r*1.23;
        g.moveTo(u,v-q);g.lineTo(u+q,v);g.lineTo(u,v+q);g.lineTo(u-q,v);g.closePath();
      }else g.arc(u,v,r,0,2*Math.PI);
      const color=y?'#ffbf69':'#60f6db';
      g.fillStyle=held?'#04121e':color;g.fill();
      g.strokeStyle=held?color:'#04121e';g.lineWidth=held?1.8:1.1;g.stroke();
    }
    if(panel.keyboard){
      const [x,y]=panel.cursor,u=(x+1.5)*width/3,v=(1-y)*height/2;
      g.beginPath();g.arc(u,v,10,0,Math.PI*2);g.strokeStyle='#050e19';g.lineWidth=4;g.stroke();
      g.strokeStyle=label?'#ffbf69':'#60f6db';g.lineWidth=2;g.stroke();
    }
  }
  function summary(){
    $('epoch').textContent=pair.epoch;
    $('seed').textContent=seed;
    $('count').textContent=points.length+' / '+net.limit+t(' points',' pkt');
    $('trainCount').textContent=t('Training ','Trening ')+sets.train.length;
    $('testCount').textContent='Test '+sets.test.length;
    $('undo').disabled=!edits.length||!!stroke;
    $('train').disabled=!points.length||!!stroke||pair.epoch>=cap;
    $('step').disabled=playing||$('train').disabled;
  }
  function controls(){
    $('train').textContent=playing?t('Ⅱ Pause','Ⅱ Pauza'):t('▶ Train','▶ Trenuj');
    summary();
  }
  function result(p,row,{errors,loss},n){
    const accuracy=n?(n-errors)*100/n:null;
    p.get(row+' .accuracy').textContent=n?fmt(accuracy,1)+'%':'—';
    p.get(row+' .errors').textContent=n?errors+'/'+n:'—';
    p.get(row+' .loss').textContent=n?fmt(loss,4):'—';
    return accuracy;
  }
  function chart(p,max,trainAcc,testAcc){
    const {get,history:h}=p,epoch=pair.epoch,best=h.best;
    const x=i=>400*i/Math.max(1,epoch);
    const path=series=>{
      if(series.length<2)return '';
      // Keep the complete time axis and the exact minimum at long run times.
      const step=Math.max(1,Math.ceil(series.length/600));
      let d='';
      for(let i=0;i<series.length;i++){
        if(i%step&&i!==best&&i!==epoch)continue;
        d+=(i?'L':'M')+x(i).toFixed(2)+' '+(80-80*series[i]/max).toFixed(2);
      }
      return d;
    };
    const small=sets.test.length<8;
    const warning=!small&&h.warning;
    get('.train-line').setAttribute('d',path(h.train));
    get('.test-line').setAttribute('d',path(h.test));
    get('.marker').setAttribute('d',epoch&&best!==null?'M'+x(best)+' 0V80':'');
    get('.zone').setAttribute('x',warning?x(best):0);
    get('.zone').setAttribute('width',warning?400-x(best):0);
    get('.peak').textContent=fmt(max,2);
    get('.end').textContent=epoch;
    get('.best').textContent=best===null?'':t('Test min. ','Min. w teście ')+fmt(h.test[best],4)+t(' · epoch ',' · epoka ')+best;
    const status=get('.diagnosis');
    status.setAttribute('data-warning',String(warning));
    if(!points.length)status.textContent=t('Add points on either map.','Dodaj punkty na dowolnej mapie.');
    else if(!sets.test.length)status.textContent=+$('split').value
      ?t('Test needs two points of the same class.','Test wymaga dwóch punktów tej samej klasy.')
      :t('All points used for training.','Wszystkie punkty służą do treningu.');
    else if(small)status.textContent=t('Too few test points to flag overfitting.','Za mało punktów testowych do oceny przeuczenia.');
    else if(warning)status.textContent=t('Possible overfitting · train loss ↓, test loss ↑','Możliwe przeuczenie · strata w treningu ↓, w teście ↑');
    else{
      const gap=trainAcc-testAcc;
      status.textContent=t('Accuracy gap (train − test) ','Różnica trafności (trening − test) ')+(gap>=.05?'+':'')+
        fmt(Math.abs(gap)<.05?0:gap,1)+t(' pp',' p.p.');
    }
  }
  function paint(){
    const max=Math.max(.1,...panels.map(p=>Math.ceil(p.history.peak*10)/10));
    for(const p of panels){
      const a=result(p,'.training',p.stats,sets.train.length);
      const b=result(p,'.testing',p.testStats,sets.test.length);
      chart(p,max,a,b);
      draw(p);
    }
    summary();
  }
  function score(){
    for(const p of panels){
      p.stats=p.model.metrics(sets.train);
      p.testStats=p.model.metrics(sets.test);
      p.history.add(p.stats.loss,p.testStats.loss);
    }
  }
  function pause(){
    playing=false;cancelAnimationFrame(frame);if(pair)controls();
  }
  function reset(initial=0){
    pause();
    sets=net.split(points,+$('split').value,seed);
    pair=new net.Pair(sets.train,panels.map(p=>({width:+p.width.value,activation:p.act.value,rate:+p.rate.value})),seed);
    panels.forEach((p,i)=>{
      p.model=pair.models[i];p.history=new net.LossHistory();p.act.disabled=!p.model.width;
      p.get('h2').textContent=p.model.width?t('Hidden layer','Warstwa ukryta'):t('Linear model','Model liniowy');
      p.get('.params').textContent=p.model.w.length+t(' parameters',' parametrów');
    });
    score();
    for(let i=0;i<initial;i++){pair.step();score();}
    paint();controls();
    note(initial?t('Paused after '+initial+' epochs. Reset to start at zero.','Pauza po '+initial+' epokach. Reset cofa trening do zera.'):
      !points.length?t('Draw some points on either map.','Narysuj punkty na dowolnej mapie.'):points.length>=net.limit?limitMsg:resetMsg);
  }
  function advance(n){
    for(let i=0;i<n&&pair.epoch<cap;i++){pair.step();score();}
    paint();
    if(pair.epoch===cap){pause();note(t('2,000 epochs complete. Reset for a new run.','Ukończono 2000 epok. Reset rozpocznie nowy trening.'));}
  }
  function tick(now){
    if(!playing)return;
    if(!last||now-last>=(motion.matches?360:75)){last=now;advance(motion.matches?4:1);}
    if(playing)frame=requestAnimationFrame(tick);
  }
  $('train').onclick=()=>{
    if(playing){pause();note(t('Paused. Both models kept their weights.','Pauza. Oba modele zachowały wagi.'));return;}
    playing=true;last=0;controls();note(t('Training on the same batches.','Oba modele uczą się na tych samych partiach.'));
    frame=requestAnimationFrame(tick);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)$('train').click();});
  $('step').onclick=()=>{note(t('One full pass over the data.','Jedno przejście przez cały zbiór.'));advance(1);};
  $('reset').onclick=()=>reset();
  function sample(){
    stroke=null;
    const name=$('preset').value;
    $('sample').disabled=name==='blank';edits.length=0;
    points=name==='blank'?[]:net.examples(name,seed);reset();
    if(name==='noisy'&&sets.test.length)note(t('Train for 100 epochs and compare the loss curves.','Trenuj przez 100 epok i porównaj krzywe straty.'));
  }
  $('sample').onclick=()=>{seed++;sample();};
  $('preset').onchange=sample;
  $('split').onchange=()=>reset();
  $('undo').onclick=()=>{points.length=edits.pop();reset();};
  buttons.forEach((b,i)=>b.onclick=()=>{
    label=i;buttons.forEach((button,k)=>button.setAttribute('aria-pressed',String(label===k)));
  });
  function add(p,x,y){
    if(points.length>=net.limit){note(limitMsg);return;}
    const prev=points.at(-1);
    if(stroke&&points.length>stroke.start&&Math.hypot(x-prev[0],y-prev[1])<.055)return;
    points.push([x,y,label]);p.cursor=[x,y];
    reset();
    if(points.length===net.limit)note(limitMsg);
  }
  function editable(p){
    const c=p.canvas;
    function point(e){
      const r=c.getBoundingClientRect();
      const x=3*(e.clientX-r.left)/r.width-1.5,y=1-2*(e.clientY-r.top)/r.height;
      add(p,clamp(x,-1.47,1.47),clamp(y,-.97,.97));
    }
    c.onpointerdown=e=>{
      if(stroke||e.button!==0||points.length>=net.limit)return;
      c.setPointerCapture(e.pointerId);p.keyboard=false;
      stroke={id:e.pointerId,start:points.length};edits.push(points.length);point(e);
    };
    c.onpointermove=e=>{if(stroke?.id===e.pointerId)point(e);};
    c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{
      if(stroke?.id!==e.pointerId)return;stroke=null;controls();
    };
    c.onblur=()=>{p.keyboard=false;draw(p);};
    c.onfocus=()=>{p.keyboard=true;draw(p);};
    c.onkeydown=e=>{
      const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
      if(stroke||e.ctrlKey||e.altKey||e.metaKey||(!delta&&e.key!==' '))return;
      e.preventDefault();p.keyboard=true;
      if(!delta){
        if(e.repeat||points.length>=net.limit)return;
        edits.push(points.length);add(p,...p.cursor);
      }else{
        const d=e.shiftKey?.2:.05;
        p.cursor=[clamp(p.cursor[0]+delta[0]*d,-1.47,1.47),clamp(p.cursor[1]+delta[1]*d,-.97,.97)];draw(p);
      }
    };
  }
  for(const [i,name] of ['A','B'].entries()){
    const root=$('panel').content.firstElementChild.cloneNode(true),get=q=>root.querySelector(q);
    $('pair').append(root);get('.id').textContent=name;
    root.setAttribute('aria-label','Model '+name);
    const map=document.createElement('canvas');map.width=W;map.height=H;
    const p={get,map,canvas:get('canvas'),img:map.getContext('2d').createImageData(W,H),scores:new Float32Array(W*H),
      cursor:[0,0],width:get('.width'),act:get('.act'),rate:get('.rate')};
    p.canvas.setAttribute('aria-label',t('Decision map and drawing pad ','Mapa decyzji i obszar rysowania ')+name);
    p.width.value=i?'12':'0';p.rate.value='0.03';p.act.value='tanh';
    for(const control of [p.width,p.act,p.rate])control.onchange=()=>reset();
    editable(p);panels.push(p);
  }
  if(pl){
    for(const el of document.querySelectorAll('[data-pl]'))el.textContent=el.dataset.pl;
    for(const el of document.querySelectorAll('[data-aria]'))el.setAttribute('aria-label',el.dataset.aria);
  }
  window.addEventListener('resize',()=>panels.forEach(draw));
  if(query.get('demo')==='overfit'){
    $('demo').hidden=true;
    $('preset').value='noisy';points=net.examples('noisy',seed);
    reset(100);
    note(t('Model B · After epoch 20, training loss drops while test loss rises. Reset and train to replay.',
      'Model B · Po 20. epoce strata treningowa maleje, a testowa rośnie. Wybierz Reset i Trenuj, by zobaczyć przebieg.'));
  }else{
    reset(20);
  }
})();
