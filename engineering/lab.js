(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const el=(name,cls='',text='')=>{
    const n=document.createElement(name);
    if(cls) n.className=cls;
    n.textContent=text;
    return n;
  };
  const svg=(parent,name,attrs,text='')=>{
    const n=document.createElementNS('http://www.w3.org/2000/svg',name);
    for(const [key,value] of Object.entries(attrs))n.setAttribute(key,value);
    n.textContent=text;parent.append(n);return n;
  };
  let pl=document.documentElement.lang==='pl';
  const t=(en,polish)=>pl?polish:en;
  const number=(num,digits=0)=>num.toLocaleString(pl?'pl-PL':'en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits});
  const pct=v=>v>0&&v<.0005?t('<0.1%','<0,1%'):number(v*100,1)+'%';
  const show=ch=>ch===' '?'␣':ch==='\n'?'↵':ch;
  const spoken=ch=>ch===' '?t('space','spacja'):ch==='\n'?t('newline','nowy wiersz'):ch;
  const best=values=>values.indexOf(Math.max(...values));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let lite=false;
  try{lite=localStorage.getItem('dk-lite')==='1';}catch{}
  const lowMotion=()=>lite || reduced.matches;
  const settings=[{temperature:.6,k:8},{temperature:1.2,k:45}];
  let worker,meta,result,seq=0,pos=null,timer,focus=4,clock,loading='busy',runningSample=false;
  let training,history=[],trainingTimer,logView=false,lesson=0,revealed=false;
  const prompt=$('prompt');
  const valid=()=>!!result?.prefix.length;
  const prefix=()=>result.prefix.map(id=>meta.vocab[id]).join('');
  const layerName=i=>i===0?t('Embedding','Osadzenie'):t('Block ','Blok ')+i;
  const empty=()=>t('Enter a character GHOST knows, such as A.','Wpisz znak znany modelowi GHOST, np. A.');
  const translations=Array.from(document.querySelectorAll('[data-pl]'),node=>[node,node.textContent]);
  function localize() {
    document.documentElement.lang=pl?'pl':'en';
    for(const [node,en] of translations)node.textContent=t(en,node.dataset.pl);
    $('lang').textContent=t('PL','EN');
    $('lang').lang=t('pl','en');
    $('lang').setAttribute('aria-label',t('Zmień język na polski','Switch to English'));
    $('spinLeft').setAttribute('aria-label',t('Rotate left','Obróć w lewo'));
    $('spinRight').setAttribute('aria-label',t('Rotate right','Obróć w prawo'));
    for(let i=0;i<2;i++) {
      $('head'+i).textContent=(i?'B':'A')+'  /  '+t('Sampling','Losowanie');
      $('temp'+i).textContent=t('Temperature','Temperatura');
      settingsLabel(i);
    }
    $('rateVal').value=number(+$('rate').value,2);
    status();
    if(result)render();
    if(meta)drawLoss();
  }
  $('lang').onclick=()=>{
    pl=!pl;
    if(window.self===window.top)try{localStorage.setItem('dk-lang',pl?'pl':'en');}catch{}
    if(new URLSearchParams(location.search).has('lang')){
      const url=new URL(location.href);
      url.searchParams.set('lang',pl?'pl':'en');
      window.history.replaceState(null,'',url);
    }
    localize();
  };
  function nav() {
    for(const link of document.querySelectorAll('nav a')){
      if(link.hash===(location.hash||'#tokenizer'))link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  addEventListener('hashchange',nav);
  nav();
  function status() {
    const active=loading==='ready';
    $('status').dataset.state=loading;
    $('status').textContent=active?'GHOST · '+number(meta.stats.params)+t(' parameters · local',' parametrów · lokalnie'):
      loading==='error'?t('Could not load or verify GHOST. Check your connection.','Nie udało się wczytać lub sprawdzić GHOST. Sprawdź połączenie.'):
      t('Loading GHOST…','Wczytuję model GHOST…');
    $('retry').hidden=loading!=='error';
    $('tour').disabled=!active;
    $('workspace').inert=!active;
  }
  function failed() {
    stopPlay();stopTrain();clearTimeout(timer);worker?.terminate();
    loading='error';runningSample=false;status();
  }
  function init() {
    worker?.terminate();
    loading='busy';status();
    try {
      worker=new Worker('worker.js?v=3d1');
      worker.onerror=failed;
      worker.onmessage=({data})=>{
        if(data.type==='error')return failed();
        if(data.type==='init'){
          meta=data;loading='ready';status();
          $('checkpoint').max=data.stats.curve.length-1;
          $('checkpoint').value=$('checkpoint').max;
          resetTrain();inspect(0);return;
        }
        if(data.seq!==seq)return;
        if(data.type==='inspect'){
          result=data;render();$('workspace').setAttribute('aria-busy','false');
        } else if(data.type==='generate'){
          runningSample=false;$('generate').disabled=false;
          $('samples').replaceChildren();
          data.samples.forEach((text,i)=>{
            const box=el('div','pad'), line=el('code');
            line.lang='en';line.append(prefix(),el('span','',text));
            box.append(el('strong','',i?'B':'A'),line);$('samples').append(box);
          });
          $('samples').hidden=false;
        }
      };
      worker.postMessage({type:'init'});
    } catch {failed();}
  }
  $('retry').onclick=init;
  function clearSamples() {
    $('samples').hidden=true;runningSample=false;
    $('generate').disabled=!valid();
  }
  function inspect(delay=0){
    stopPlay();clearSamples();
    revealed=false;
    $('generate').disabled=true;
    $('workspace').setAttribute('aria-busy','true');
    const id=++seq;
    clearTimeout(timer);
    timer=setTimeout(()=>worker.postMessage({type:'inspect',seq:id,text:prompt.value,pos,settings}),delay);
  }
  prompt.oninput=()=>{pos=null;focus=4;inspect(100);};
  for(const button of document.querySelectorAll('[data-example]')) button.onclick=()=>{
    prompt.value=button.dataset.example;pos=null;focus=4;inspect();
  };
  $('whole').onclick=()=>{pos=null;inspect();};
  function renderTokens() {
    const {cells,prefix:ids}=result;
    const tokens=$('tokens'),n=ids.length;
    const selected=tokens.contains(document.activeElement)?document.activeElement.dataset.pos:null;
    tokens.replaceChildren();
    const skipped=cells.filter(c=>c.id<0).length;
    const normalized=cells.some(c=>c.id>=0&&c.raw!==c.ch);
    for(const c of cells){
      if(c.id<0) {
        const chip=el('span','token skip',c.raw);chip.append(el('small','','×'));
        chip.title=t('Outside the vocabulary','Poza słownikiem');tokens.append(chip);continue;
      }
      const node=el('button','token'+(c.pos>=n?' later':''),show(c.ch));
      node.type='button';node.append(el('small','',c.id));
      node.dataset.pos=c.pos+1;
      node.setAttribute('aria-label',t('Read up to ','Czytaj do pozycji ')+(c.pos+1)+' · '+spoken(c.ch)+' · ID '+c.id);
      node.setAttribute('aria-pressed',String(c.pos===n-1));
      node.onclick=()=>{pos=c.pos+1;inspect();};
      tokens.append(node);
      if(selected===node.dataset.pos)node.focus({preventScroll:true});
    }
    $('tokenCount').textContent=n+' / '+result.ids.length+t(' tokens',' tokenów');
    $('tokenHint').textContent=(skipped?t('Outside vocabulary, skipped','Poza słownikiem, pominięto')+' × '+skipped+'. ':'')+
      (normalized?t('Quotes normalized. ','Cudzysłowy ujednolicono. '):'')+
      (!n?empty():t('Select a token to stop the context there.','Kliknij token, by zakończyć na nim kontekst.'));
    $('whole').disabled=!n||result.ids.length===n;
    $('context').textContent=n?prefix():'—';
    const active=tokens.querySelector('[aria-pressed=true]');
    if(active)keepVisible(tokens,active);
  }
  function keepVisible(list,item) {
    if(item.offsetTop<list.scrollTop || item.offsetTop+item.offsetHeight>list.scrollTop+list.clientHeight){
      list.scrollTop=item.offsetTop-(list.clientHeight-item.offsetHeight)/2;
    }
  }
  function drawCircuit() {
    const root=$('circuit');root.replaceChildren();
    const ok=valid();
    const rows=[-2,-1,0,1,2], xs=[116,188,260,332];
    const y=n=>98+31*n;
    for(let col=0;col<=4;col++) {
      for(const row of rows)for(const d of [-1,0,1]){
        if(Math.abs(row+d)>2 || (!col&&d) || (col===4&&d))continue;
        const x1=col?xs[col-1]:60, x2=col===4?390:xs[col];
        const from=col?y(row):98, to=col===4?98:y(row+d);
        const mid=(x1+x2)/2, hot=row===0&&d===0;
        svg(root,'path',{d:'M'+x1+' '+from+'C'+mid+' '+from+' '+mid+' '+to+' '+x2+' '+to,
          fill:'none',stroke:hot?(col<=focus?'#00f0ff':'#47627d'):'#234153','stroke-width':hot?1.8:1});
      }
    }
    xs.forEach((x,i)=>{
      const state=ok?result.states[i+1]:null;
      const scores=state?Array.from(state.probs).sort((a,b)=>b-a):[];
      rows.forEach(row=>{
        const weight=scores[({0:0,1:1,2:3,'-1':2,'-2':4})[row]]||0;
        const col=row===0&&i+1===focus?'#fcee0a':row===0?'#00f0ff':'#599fb3';
        svg(root,'circle',{cx:x,cy:y(row),r:5+8*Math.sqrt(weight),fill:'#061520',stroke:col,'stroke-width':1.2});
        svg(root,'circle',{cx:x,cy:y(row),r:2+6*Math.sqrt(weight),fill:col,opacity:row?.6:1});
      });
      if(state)svg(root,'text',{x,y:190,fill:'#b9d1df','font-size':15,'text-anchor':'middle'},show(meta.vocab[best(state.probs)]));
    });
    const output=ok?meta.vocab[best(result.states[4].probs)]:'?';
    for(const i of [0,1]){
      const x=i?417:33,col=i?'#fcee0a':'#00f0ff';
      svg(root,'rect',{x:x-27,y:68,width:54,height:60,fill:'#091522',stroke:col,'stroke-width':1.6});
      svg(root,'text',{x,y:109,fill:col,'font-size':34,'font-weight':700,'text-anchor':'middle'},i?show(output):ok?show(prefix().at(-1)):'?');
    }
  }
  function stopPlay(){
    clearInterval(clock);clock=null;
    $('play').textContent=t('Play ▶','Odtwórz ▶');
  }
  function play(){
    if(clock)return stopPlay();
    if(!valid())return;
    focus=0;renderFlow();
    $('play').textContent=t('Pause','Pauza');
    clock=setInterval(()=>{
      focus++;renderFlow();
      if(focus===4)stopPlay();
    },1650);
  }
  $('play').onclick=play;
  $('step').onclick=()=>{stopPlay();focus=(focus+1)%5;renderFlow();};
  $('tour').onclick=()=>{
    if(!valid()){prompt.value='The Robots are ';pos=null;inspect();prompt.focus();return;}
    $('orbit').scrollIntoView({behavior:lowMotion()?'instant':'smooth'});
    stopPlay();
    if(lowMotion()){focus=1;renderFlow();}else play();
  };
  const stages=Array.from({length:5},(_,i)=>{
    const button=el('button','stage');
    button.type='button';
    button.onclick=()=>{stopPlay();focus=i;renderFlow();};
    $('flow').append(button);return button;
  });
  function selectLayer(index) {
    if(!valid())return;
    stopPlay();focus=index;renderFlow();
  }
  const orbit=EngineeringOrbit.mount($('volume'),selectLayer,lowMotion);
  const planes=Array.from({length:4},(_,i)=>{
    const b=el('button');b.type='button';
    b.onclick=()=>selectLayer(i+1);
    $('planes').append(b);
    return b;
  });
  const symbol=probs=>show(meta.vocab[best(probs)]);
  const prediction=probs=>symbol(probs)+' · '+pct(probs[best(probs)]);
  function renderOrbit(){
    const {states}=result;
    orbit(states,focus);
    const labels=[];
    planes.forEach((b,i)=>{
      const p=states[i+1]?.probs;
      b.disabled=!p;
      b.setAttribute('aria-pressed',String(focus===i+1));
      b.replaceChildren(el('span','',layerName(i+1)),el('b','',p?symbol(p):'—'),el('small','',p?pct(p[best(p)]):'—'));
      if(p)labels.push(layerName(i+1)+' · '+prediction(p));
    });
    $('volume').setAttribute('aria-label',labels.join('. ')||empty());
    const attention=states[focus]?.attention;
    const index=attention?best(attention):null;
    $('orbitFocus').textContent=!valid()?empty():!focus?
      t('Embedding · before the first block','Osadzenie · przed pierwszym blokiem'):
      layerName(focus)+t(' · Peak attention ',' · Największa uwaga ')+
      '#'+(index+1)+' '+show(meta.vocab[result.prefix[index]])+' · '+pct(attention[index]);
    renderLesson();
  }
  const tasks=[
    ['Does the winner change?', 'Czy lider się zmienia?',
      'Start with the embedding. Which character leads after four blocks?',
      'Zacznij od osadzenia. Jaki znak wygra po czterech blokach?',
      'Compare predictions','Porównaj prognozy'],
    ['Where does attention go?', 'Dokąd płynie uwaga?',
      'Look for the brightest point in block 1. Does block 4 focus on the same position?',
      'Znajdź jasny punkt w bloku 1. Czy w bloku 4 wygra ta sama pozycja?',
      'Compare positions','Porównaj pozycje'],
    ['One character less', 'O znak mniej',
      'What would GHOST predict without the last character? Compare both contexts.',
      'Co przewidzi GHOST po usunięciu ostatniego znaku? Porównaj oba konteksty.',
      'Test shorter context','Sprawdź krótszy tekst']
  ];
  function renderLesson(){
    const {states:s,previous,prefix:ids}=result;
    const task=tasks[lesson],run=$('testIdea'),output=$('finding');
    $('lessonCount').textContent=(lesson+1)+' / '+tasks.length;
    $('lessonTitle').textContent=t(task[0],task[1]);
    $('lessonText').textContent=t(task[2],task[3]);
    $('prevLesson').disabled=!lesson;
    $('nextLesson').textContent=lesson===2?t('Restart','Od nowa'):t('Next →','Dalej →');
    run.textContent=revealed?t('Try again','Spróbuj ponownie'):t(task[4],task[5]);
    run.disabled=!valid()||(lesson===2&&!previous);
    if(run.disabled){
      output.textContent=lesson===2?t('Use at least two tokens.','Użyj przynajmniej dwóch tokenów.'):empty();
      return;
    }
    const position=i=>{
      const a=s[i].attention,index=best(a);
      return '#'+(index+1)+' '+show(meta.vocab[ids[index]])+' · '+pct(a[index]);
    };
    const pair=(a,b)=>a+(revealed?'  →  '+b:'  →  ?');
    if(lesson===0)output.textContent=pair(prediction(s[0].probs),prediction(s[4].probs));
    if(lesson===1)output.textContent=pair(position(1),position(4));
    if(lesson===2)output.textContent=ids.length+' → '+(ids.length-1)+t(' tokens',' tokenów')+'\n'+pair(prediction(s[4].probs),prediction(previous));
    if(!revealed)return;
    const same=lesson===1?best(s[1].attention)===best(s[4].attention):
      best(lesson===0?s[0].probs:previous)===best(s[4].probs);
    output.textContent+='\n'+(lesson===1?
      (same?t('Same position.','Ta sama pozycja.'):t('The peak moved.','Zmieniła się pozycja.')):
      (same?t('Same top character.','Nadal prowadzi ten sam znak.'):t('A different character leads.','Prowadzi inny znak.')));
  }
  function changeTask(index) {
    lesson=index;revealed=false;stopPlay();focus=[0,1,4][lesson];renderFlow();
  }
  $('prevLesson').onclick=()=>changeTask(Math.max(0,lesson-1));
  $('nextLesson').onclick=()=>changeTask((lesson+1)%tasks.length);
  $('testIdea').onclick=()=>{
    if(revealed)return changeTask(lesson);
    revealed=true;selectLayer(4);
  };
  function renderFlow(){
    drawCircuit();
    const {states,embedding,prefix:ids}=result;
    const ok=valid(), strip=$('attention');
    renderOrbit();
    strip.replaceChildren();strip.classList.toggle('vector',focus===0&&ok);
    $('step').disabled=$('play').disabled=!ok;
    $('play').textContent=clock?t('Pause','Pauza'):t('Play ▶','Odtwórz ▶');
    stages.forEach((button,i)=>{
      const p=states[i]?.probs, winner=ok?best(p):0;
      button.disabled=!ok;button.setAttribute('aria-pressed',String(i===focus));
      button.replaceChildren(el('span','',layerName(i)),el('b','',ok?show(meta.vocab[winner]):'—'),el('em','',ok?pct(p[winner]):'—'));
      button.style.setProperty('--level',ok?p[winner]*100+'%':'0%');
    });
    $('focusTitle').textContent=layerName(focus);
    $('counter').textContent=focus+' / 4';
    if(!ok){$('readout').textContent=empty();$('attentionHint').textContent='';return;}
    if(focus===0) {
      $('readout').textContent=t('GHOST adds the character and position embeddings. Each square shows one of the resulting 128 values.',
        'GHOST sumuje wektory znaku i jego pozycji. Każdy kwadrat pokazuje jedną ze 128 wartości wyniku.');
      const max=Math.max(...embedding.map(Math.abs))||1;
      embedding.forEach((v,i)=>{
        const cell=el('i');cell.style.background=v<0?'#ff6597':'#00f0ff';cell.style.opacity=.13+.87*Math.abs(v)/max;
        cell.title=(i+1)+'  '+number(v,4);strip.append(cell);
      });
      $('attentionHint').textContent=t('Cyan is positive, pink is negative. Range ','Turkus oznacza wartości dodatnie, róż oznacza ujemne. Zakres ')+number(Math.min(...embedding),3)+' … '+number(Math.max(...embedding),3)+'.';
      return;
    }
    const {attention:weights,probs}=states[focus],strongest=best(weights), id=best(probs);
    const prev=best(states[focus-1].probs);
    const top=show(meta.vocab[id]);
    $('readout').textContent=(focus===4?t('Final prediction','Prognoza końcowa'):t('Intermediate prediction','Prognoza pośrednia'))+
      '  '+(prev===id?'':show(meta.vocab[prev])+' → ')+top+'  ('+pct(probs[id])+'). '+
      t('Most attention goes to ','Najwięcej uwagi otrzymuje ')+spoken(meta.vocab[ids[strongest]])+
      t(' at position ',' na pozycji ')+(strongest+1)+' ('+pct(weights[strongest])+').';
    weights.forEach((v,i)=>{
      const rel=v/weights[strongest];
      const chip=el('span','token'+(rel>.59?' bright':'')+(strongest===i?' max':''),show(meta.vocab[ids[i]]));
      chip.style.setProperty('--strength',.09+.86*rel);
      chip.title='#'+(i+1)+' · '+pct(v);chip.append(el('small','',pct(v)));strip.append(chip);
    });
    keepVisible(strip,strip.children[strongest]);
    $('attentionHint').textContent=t('Attention for this block, averaged over four heads. Brighter cells carry more weight.','Uwaga w tym bloku, uśredniona po czterech głowach. Jaśniejsze pola mają większą wagę.');
  }
  function settingsLabel(i) {
    $('temperature'+i).value=number(settings[i].temperature,2);
    $('k'+i).value=settings[i].k===75?t('All 75','Wszystkie 75'):settings[i].k;
  }
  settings.forEach((s,i)=>{
    const box=el('div','pad'), header=el('h3');
    header.id='head'+i;box.append(header);
    for(const key of ['temperature','k']){
      const label=el('label','slider'),name=el('span','',key==='k'?'Top-k':''),value=el('output'),input=el('input');
      if(key==='temperature')name.id='temp'+i;
      input.type='range';input.min=key==='k'?1:.1;input.max=key==='k'?75:2;input.step=key==='k'?1:.05;input.value=s[key];
      input.id=key+'Input'+i;value.id=key+i;value.setAttribute('for',input.id);
      input.oninput=()=>{s[key]=+input.value;settingsLabel(i);inspect(25);};
      label.append(name,value,input);box.append(label);
    }
    $('parameters').append(box);
  });
  const choices=Array.from({length:6},()=>{
    const button=el('button','choice');button.type='button';
    button.onclick=()=>{
      if(!valid()||result.prefix.length>=128)return;
      prompt.value=prefix()+meta.vocab[+button.dataset.id];pos=null;focus=4;inspect();
    };
    $('distribution').append(button);return button;
  });
  function renderComparison() {
    const {compare}=result;
    const ids=valid()?Array.from(meta.vocab.keys()).filter(id=>compare[0][id]||compare[1][id])
      .sort((a,b)=>compare[1][b]-compare[1][a] || compare[0][b]-compare[0][a]).slice(0,6):[];
    const left=[1,1];
    choices.forEach((btn,i)=>{
      const id=ids[i];btn.hidden=id===undefined;
      if(btn.hidden)return;
      btn.disabled=result.prefix.length>=128;
      btn.dataset.id=id;btn.replaceChildren(el('b','',show(meta.vocab[id])));
      let description=spoken(meta.vocab[id]);
      compare.forEach((p,j)=>{
        const bar=el('i'),fill=el('span');
        left[j]-=p[id];fill.style.setProperty('--w',100*p[id]+'%');bar.append(fill);
        btn.append(bar,el('em','',pct(p[id])));
        description+=(j?' · B ':' · A ')+pct(p[id]);
      });
      btn.setAttribute('aria-label',description);
    });
    $('remainder').textContent=!valid()?empty():
      (result.prefix.length>=128?t('128 characters reached. ','Osiągnięto 128 znaków. '):'')+
      t('Other characters','Pozostałe znaki')+'   A '+pct(Math.max(0,left[0]))+'  ·  B '+pct(Math.max(0,left[1]));
    $('rollover').hidden=result.prefix.length+40<=128;
    $('generate').disabled=!valid()||runningSample;
  }
  $('seed').oninput=()=>{if(runningSample)seq++;clearSamples();};
  $('generate').onclick=()=>{
    if(!valid()||runningSample)return;
    const seed=$('seed');
    if(!seed.value)seed.value=203;
    if(!seed.reportValidity())return;
    runningSample=true;$('generate').disabled=true;$('samples').hidden=false;
    $('samples').replaceChildren(el('div','pad',t('Sampling…','Losuję znaki…')));
    worker.postMessage({type:'generate',seq:++seq,ids:result.prefix,settings,seed:+seed.value,count:40});
  };
  function render(){renderTokens();renderFlow();renderComparison();}
  function stopTrain(){
    clearInterval(trainingTimer);trainingTimer=null;
    $('train').textContent=t('Train ▶','Trenuj ▶');
  }
  function resetTrain() {
    stopTrain();training=Engineering.trainer($('corpus').value,meta.vocab);
    history=training?[training.metrics()]:[];drawLoss();
  }
  function advance() {
    if(!training||history.length>60)return stopTrain();
    history.push(training.epoch(+$('rate').value));
    if(history.length>60)stopTrain();
    drawLoss();
  }
  function switchTraining(log) {
    stopTrain();logView=log;
    $('simSettings').hidden=log;$('logInfo').hidden=!log;
    $('sim').setAttribute('aria-pressed',String(!log));$('recorded').setAttribute('aria-pressed',String(log));
    drawLoss();
  }
  $('sim').onclick=()=>switchTraining(false);
  $('recorded').onclick=()=>switchTraining(true);
  $('checkpoint').oninput=()=>drawLoss();
  $('rate').oninput=()=>{$('rateVal').value=number(+$('rate').value,2);};
  $('train').onclick=()=>{
    if(trainingTimer){stopTrain();drawLoss();return;}
    if(history.length>60)resetTrain();
    trainingTimer=setInterval(advance,125);
    advance();
  };
  $('reset').onclick=resetTrain;
  $('epoch').onclick=()=>{stopTrain();advance();};
  $('corpus').oninput=resetTrain;
  function drawLoss(){
    const chart=$('lossChart');
    chart.replaceChildren();
    const series=logView?meta.stats.curve:history;
    const current=series[logView?+$('checkpoint').value:series.length-1];
    const maxSteps=logView?meta.stats.steps:60;
    $('train').disabled=!training;
    $('epoch').disabled=!training||history.length>60||!!trainingTimer;
    $('train').textContent=trainingTimer?t('Pause','Pauza'):history.length>60?t('Train again','Powtórz trening'):t('Train ▶','Trenuj ▶');
    $('splitCount').textContent=training?
      t('Known characters','Znane znaki')+' · '+t('training ','trening ')+training.trainCount+' · '+t('validation ','walidacja ')+training.valCount:
      t('Enter at least 20 known characters.','Wpisz co najmniej 20 znanych znaków.');
    $('logFacts').textContent=number(meta.stats.params)+t(' parameters, ',' parametrów, ')+number(meta.stats.steps)+
      t(' steps, batches of ',' kroków, partie po ')+meta.stats.batch+t(' sequences.',' sekwencje.');
    if(logView)$('checkpointVal').value=number(current.step);
    $('progress').textContent=current?(logView?t('Step ','Krok '):t('Epoch ','Epoka '))+number(current.step)+' / '+number(maxSteps):'—';
    $('lossTrain').textContent=current?number(current.train,3):'—';
    $('lossVal').textContent=current?number(current.val,3):'—';
    $('takeaway').textContent=!current?'':logView?
      t('Move the step slider to read a checkpoint.','Przesuń suwak kroku, aby odczytać pomiar.'):
      current.step===0?t('Start training or advance a single epoch. The last 20% is held out for validation.','Rozpocznij trening lub wykonaj jedną epokę. Ostatnie 20% tekstu służy do walidacji.'):
      t('Validation loss minus training loss','Strata walidacyjna minus treningowa')+'  '+number(current.val-current.train,3)+'.';
    chart.setAttribute('aria-label',[$('progress').textContent,t('Training','Trening'),$('lossTrain').textContent,t('Validation','Walidacja'),$('lossVal').textContent].join(' '));
    const maxLoss=Math.max(5,Math.ceil(Math.max(0,...series.flatMap(r=>[r.train,r.val]))));
    const xx=v=>44+404*v/maxSteps,yy=v=>237-216*v/maxLoss;
    for(let i=0;i<=5;i++){
      const y=yy(maxLoss*i/5);
      svg(chart,'line',{x1:44,x2:448,y1:y,y2:y,stroke:'#304052'});
      svg(chart,'text',{x:35,y:y+5,'text-anchor':'end'},number(maxLoss*i/5,maxLoss%5?1:0));
      svg(chart,'text',{x:xx(maxSteps*i/5),y:263,'text-anchor':'middle'},maxSteps*i/5);
    }
    if(!current)return;
    svg(chart,'line',{x1:xx(current.step),x2:xx(current.step),y1:17,y2:237,stroke:'#8699aa','stroke-dasharray':'4 4'});
    for(const key of ['train','val']){
      const color=key==='train'?'#00f0ff':'#ff6597';
      const pts=series.map(v=>xx(v.step)+','+yy(v[key])).join(' ');
      svg(chart,'polyline',{points:pts,fill:'none',stroke:color,'stroke-width':3,'stroke-linejoin':'round','stroke-dasharray':key==='train'?'':'7 4'});
      svg(chart,'circle',{cx:xx(current.step),cy:yy(current[key]),r:key==='train'?6:4,stroke:color,fill:'#05080c','stroke-width':3});
    }
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){stopPlay();stopTrain();if(meta)drawLoss();}
  });
  function receive() {
    const incoming=Engineering.fromHash(location.hash);
    if(!incoming)return;
    $('importRow').hidden=false;
    prompt.value=incoming.prompt;
    $('seed').value=incoming.seed;
    pos=null;focus=4;lesson=0;
    incoming.settings.forEach((s,i)=>{
      Object.assign(settings[i],s);
      $('temperatureInput'+i).value=s.temperature;
      $('kInput'+i).value=s.k;
      settingsLabel(i);
    });
    if(loading==='ready')inspect();
    $('tokenizer').scrollIntoView({block:'start'});
  }
  addEventListener('hashchange',receive);
  localize();receive();drawCircuit();init();
})();
