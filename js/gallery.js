// Public portfolio entries. Arcade and Projects share the same catalogue.
(() => {
  'use strict';
  const t=(en,pl)=>DK.pl?pl:en;
  const labels={all:t('All','Wszystkie'),ai:'AI',arcade:'Arcade',security:t('Security','Cyber'),notes:t('Logs','Logi')};
  const items=[
    ['ghost','GHOST','ai','ghost/',['PyTorch','INT8','JS'],
      'Run 819,328 parameters in your browser. Step through my model one letter at a time.',
      'Uruchom mój model w przeglądarce. Zobacz, jak 819 328 parametrów pomaga wybrać kolejną literę.'],
    ['flight','Night Flight','arcade','night-flight/',['WebGL 2','GLSL','Web Audio'],
      'Pilot a plane over the city, land on a rooftop and explore the streets on foot.',
      'Przeleć nad miastem, wyląduj na dachu i rusz pieszo w neonowe ulice.'],
    ['lab','AI Engineering Lab','ai','engineering/',['GHOST','Transformer'],
      'Follow your text through four layers in 3D and compare predictions.',
      'Prześledź tekst przez cztery warstwy modelu w 3D i porównaj prognozy.'],
    ['arena','Prompt Injection Arena','security','prompt-injection-arena/',['AI',t('Simulation','Symulacja')],
      'Try eight levels of a local simulation, then take the defender’s role and review your decisions.',
      'Przejdź osiem poziomów symulacji. Wciel się w obrońcę i sprawdź raport z rundy.'],
    ['playground','AI Playground','ai','playground/#driving',['Q-learning','Canvas','JavaScript'],
      'Watch a car learn to drive by trial and error. Try four more experiments.',
      'Zobacz, jak auto uczy się jeździć metodą prób i błędów. Sprawdź też cztery inne eksperymenty.'],
    ['0203','PROJECT 02:03','arcade','night-flight/?story=0203',['Night Flight','0+2=1'],
      'Pick up a signal at 02:03. Decide who gets to hear the recording.',
      'Odbierz sygnał o 02:03. Zdecyduj, kto usłyszy nagranie.'],
    ['ice','ICE Password Analyzer','security','https://darkoes.github.io/ice-password-analyzer/',['JavaScript','Offline'],
      'Try a made-up password and see which patterns make it predictable.',
      'Wpisz zmyślone hasło i zobacz, które wzorce zdradzają jego budowę.'],
    ['scanner','Phishing URL Scanner','security','https://darkoes.github.io/phishing-url-scanner/',['URL','Unicode'],
      'Inspect the parts of a suspicious URL without visiting the site.',
      'Obejrzyj podejrzany adres i znajdź mylące znaki bez otwierania strony.'],
    ['neural','Neural Net Playground','ai','compare/',['A/B','JavaScript'],
      'Draw a dataset. Train two networks side by side and compare where they draw the line.',
      'Narysuj punkty. Wytrenuj obok siebie dwie sieci i porównaj, jak rozdzielają klasy.'],
    ['silent','Silent Night','arcade','night-flight/?story=silent',['Night Flight','24.12'],
      'Recover three missing notes to light up the star in Winter Square.',
      'Odszukaj trzy zaginione nuty, żeby zapalić gwiazdę na zimowym placu.'],
    ['newyear',t('Midnight Circuit','O północy'),'arcade','night-flight/?story=newyear',['Night Flight','31.12'],
      'Fly the New Year route and watch fireworks over the river.',
      'Poleć sylwestrową trasą i obejrzyj fajerwerki nad rzeką.'],
    ['breach','Breach Protocol','arcade','https://darkoes.github.io/breach-protocol/',[t('Puzzle','Łamigłówka'),'JavaScript'],
      'Connect the codes by switching between rows and columns against the clock.',
      'Połącz kody, przeskakując między wierszami i kolumnami na czas.'],
    ['moon','Moon ASCII','arcade','moon-ascii/',['ASCII','JavaScript'],
      'Check today’s phase, walk the surface or dock in orbit.',
      'Sprawdź dzisiejszą fazę, przejdź się po Księżycu lub zadokuj na orbicie.'],
    ['logs',t('Engineering logs','Dziennik inżyniera'),'notes','logs/',['GHOST','WebGL'],
      'Explore GHOST’s memory, the city generator and Arena’s local scorecard.',
      'Sprawdź, jak działa pamięć GHOST, generator miasta i lokalny raport Areny.']
  ];
  const clean=s=>s.toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const el=(tag,cls,label)=>{
    const node=document.createElement(tag);node.className=cls;
    if(label!=null)node.textContent=label;
    return node;
  };
  const flagship=['ghost','flight','arena'];
  const missions=items.filter(row=>row[3].includes('?story='));
  const byId=new Map(items.map(item=>[item[0],item]));
  const aliases={
    flight:'neon rush free roam swobodny lot arcade samolot gra prism vale tideworks nocny rozkwit drugi prąd fotoreporter tapeta photo reporter wallpaper orbita orbit',
    lab:'tokenizer tokeny uwaga attention 3d transformer',
    ghost:'gpt llm neural temperature top-k temperatura memory pamięć przechytrz challenge',
    arena:'obrona defender defence defense raport report sentinel',
    neural:'comparison networks porównanie trening sieci adam przeuczenie overfitting test xor',
    playground:'driving jazda samochód replay powtórka transformer optimizers optymalizatory evolution ewolucja swarm rój',
    moon:'demo interactive fazy phases księżyc orbit orbita walk spacer stacja universe galaktyka starwars',
    breach:'przekaźnik relay kampania zagadka dnia daily replay powtórka',
    logs:'dziennik inżyniera engineering logi pamięć miasto night flight arena'
  };
  const button=(label,cls,run)=>{
    const b=el('button',cls,label);b.type='button';b.onclick=run;return b;
  };
  const outside=(link,label)=>{
    link.target='_blank';link.rel='noopener';
    link.title=t('Open in a new tab','Otwórz w nowej karcie');
    link.setAttribute('aria-label',label+' · '+link.title);
  };
  window.DKGallery=(root,key,launch)=>{
    const arcade=key==='arcade';
    const catalog=items.filter(row=>!arcade||row[2]==='arcade');
    if(!arcade)catalog.sort((a,b)=>Number(flagship.includes(b[0]))-Number(flagship.includes(a[0])));
    const bar=el('div','pg-tools'),filters=el('div','pg-filters'),field=el('div','pg-field');
    const input=el('input','pg-search'),count=el('span','pg-count'),grid=el('div','pg-grid');
    const cards=[],categoryButtons=new Map();
    const options=arcade?{all:t('All','Wszystko'),mission:t('Missions','Misje'),game:t('Games','Gry'),demo:'Demo'}:labels;
    input.type='search';input.autocomplete='off';
    input.placeholder=arcade?t('Search Arcade','Szukaj w Arcade'):t('Search projects or tech','Projekt lub technologia');
    input.setAttribute('aria-label',input.placeholder);
    filters.setAttribute('role','group');filters.setAttribute('aria-label',t('Categories','Kategorie'));
    count.setAttribute('role','status');
    field.append(input,count);bar.append(filters,field);
    const empty=el('div','pg-empty',t('No matching projects.','Brak pasujących projektów.'));
    const reset=button(t('Reset filters','Wyczyść filtry'),'',()=>{show('all');input.focus();});
    const detail=el('section','pg-detail');detail.hidden=true;
    empty.append(reset);root.append(bar,grid,empty,detail);
    let category='all',returnFocus,scroll=0;

    // Modified clicks retain the normal standalone destination.
    function connect(link,item,hash=''){
      const [id,title,,href]=item;
      link.href=href+hash;
      if(href.startsWith('https:')){
        outside(link,link.textContent?link.textContent+' · '+title:title);return;
      }
      link.onclick=e=>{
        if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
        e.preventDefault();launch(id,link,hash||new URL(href,location.href).hash);
      };
    }
    function poster(id){
      const art=el('div','pg-art');
      art.setAttribute('aria-hidden','true');art.append(window.DKProjectArt(id));return art;
    }
    // Keep the original launches and group each new experience with its project.
    const sideTrips={
      breach:['relay','',t('Campaign','Kampania')],
      moon:['universe','',t('Galaxy','Galaktyka')],
      ghost:['ghost','#challenge',t('Outsmart GHOST','Przechytrz GHOST')]
    };
    function trip(id){
      const [key,hash,label]=sideTrips[id];
      const b=button(label+' →','pg-trip',()=>launch(key,b,hash));
      return b;
    }
    for(const item of catalog){
      const [id,title,group,href,tags,en,pl]=item,mission=missions.includes(item);
      const kind=arcade?(mission?'mission':id==='moon'?'demo':'game'):group;
      const wrap=el('article','pg-entry'),card=el('a','pg-card'),copy=el('div','pg-copy');
      const heading=el('strong','pg-title',title),tech=el('div','pg-tags');
      card.dataset.project=id;connect(card,item);
      const arrow=el('span','pg-arrow',card.target?'↗':'→');arrow.setAttribute('aria-hidden','true');
      for(const tag of tags)tech.append(el('span','',tag));
      heading.append(arrow);
      if(arcade&&id==='flight')copy.append(el('span','pg-feature',t('Free flight  /  Neon Rush','Swobodny lot  /  Neon Rush')));
      copy.append(heading,el('p','pg-description',t(en,pl)),tech);
      card.append(poster(id),copy);wrap.append(card);
      if(flagship.includes(id)&&!arcade)wrap.classList.add('pg-lead');
      if(arcade&&id==='flight')wrap.classList.add('pg-runway');
      let info;
      if(window.DKProjectGuide?.[id]){
        const tools=el('div','pg-more');
        const label=t('How it works','Jak to działa');
        info=button(label+'  →','pg-info',()=>inspect(id,info));
        info.setAttribute('aria-label',label+' · '+title);
        tools.append(info);
        if(sideTrips[id])tools.append(trip(id));
        if(id==='flight'){
          const stories=button(t('3 missions','3 misje'),'pg-stories',()=>inspect(id,stories,'missions'));
          tools.append(stories);
        }
        wrap.append(tools);
      }
      grid.append(wrap);
      const js=tags.includes('JS')||tags.includes('JavaScript')?'JavaScript JS':'';
      const words=clean([id,title,group,options[kind],...tags,js,en,pl,aliases[id],mission?'mission missions misja misje':'' ].join(' '));
      cards.push({id,card,wrap,kind,mission,words,info});
    }
    function render(){
      const query=clean(input.value),terms=query.split(/\s+/);
      const initial=category==='all'&&!query;
      grid.classList.toggle('pg-overview',!arcade&&initial);
      let shown=0,total=0;
      for(const row of cards){
        const grouped=!arcade&&!query&&(row.mission||(row.kind==='notes'&&category!=='notes'));
        if(!grouped)total++;
        const match=terms.every(w=>w==='ai'?/\bai\b/.test(row.words):row.words.includes(w));
        row.card.hidden=row.wrap.hidden=grouped||(category!=='all'&&row.kind!==category)||!match;
        if(!row.card.hidden)shown++;
      }
      const noun=t(shown===1?'result':'results',shown===1?'wynik':shown>=2&&shown<=4?'wyniki':'wyników');
      count.textContent=initial?shown+' / '+total:shown+' '+noun;
      empty.hidden=shown!==0;grid.hidden=!shown;root.scrollTop=0;
    }
    function back(focus=true){
      if(detail.hidden)return;
      detail.hidden=true;detail.replaceChildren();bar.hidden=false;
      render();root.scrollTop=scroll;
      if(focus)(returnFocus||input).focus({preventScroll:true});
    }
    function inspect(id,trigger,tab='demo'){
      const guide=window.DKProjectGuide?.[id],item=byId.get(id);
      if(!guide||!item)return;
      if(detail.hidden){scroll=root.scrollTop;returnFocus=trigger;}
      bar.hidden=grid.hidden=empty.hidden=true;
      detail.hidden=false;detail.dataset.project=id;
      const [,title,,href,tags,en,pl]=item;
      const nav=el('div','pg-nav'),hero=el('div','pg-hero'),intro=el('div','pg-intro');
      const exit=button('← '+(arcade?'Arcade':t('Projects','Projekty')),'pg-back',()=>back());
      nav.append(exit);
      const panel=el('div','pg-page');
      const open=el('a','pg-go',t('Launch','Uruchom')+(href.startsWith('https:')?' ↗':' →'));
      connect(open,item);
      const actions=el('div','pg-actions');actions.append(open);
      if(sideTrips[id])actions.append(trip(id));
      if(guide.extra){
        const [label,url]=guide.extra,a=el('a','pg-out',label+' ↗');a.href=url;outside(a,label);actions.append(a);
      }
      intro.append(el('h3','',title),el('p','',t(en,pl)),el('span','pg-meta',(guide.facts||tags).join('  ·  ')),actions);
      hero.append(poster(id),intro);
      const tabs=el('div','pg-tabs');
      tabs.setAttribute('role','group');tabs.setAttribute('aria-label',title);
      const sections={demo:'Demo',...(guide.story&&{story:t('Behind the project','Kulisy projektu')}),build:t('Architecture','Budowa'),code:t('Code','Kod')};
      if(guide.log)sections.log=t('Logs','Logi');
      if(id==='flight')sections.missions=t('Missions','Misje');
      const buttons=new Map();
      function change(mode){
        for(const [name,b] of buttons)b.setAttribute('aria-pressed',String(name===mode));
        panel.replaceChildren();
        if(mode==='demo'){
          const name=el('b','pg-guide-name','GHOST');
          const line=el('p','');line.setAttribute('aria-live','polite');
          const track=el('div','pg-steps');
          let index=0;
          const prev=button('←','',()=>step(index-1)),next=button('→','',()=>step(index+1));
          const number=el('span','');
          prev.setAttribute('aria-label',t('Previous tip','Poprzednia wskazówka'));
          next.setAttribute('aria-label',t('Next tip','Następna wskazówka'));
          function step(n){
            const len=guide.steps.length;
            index=(n+len)%len;number.textContent=(index+1)+' / '+len;
            line.textContent=guide.steps[index];
          }
          track.append(name,prev,number,next);panel.append(track,line);step(0);
        }else if(mode==='story'){
          const columns=el('div','pg-columns pg-story');
          for(const [name,text] of guide.story){
            const col=el('div','');col.append(el('strong','',name),el('p','',text));columns.append(col);
          }
          panel.append(columns);
        }else if(mode==='build'){
          const columns=el('div','pg-columns');
          for(let i=0;i<guide.build.length;i+=2){
            const col=el('div','');col.append(el('strong','',guide.build[i]),el('p','',guide.build[i+1]));columns.append(col);
          }
          panel.append(columns);
        }else if(mode==='code'){
          for(const [label,url] of guide.code){
            const a=el('a','pg-ref',label+' ↗');a.href=url;outside(a,label);panel.append(a);
          }
        }else if(mode==='log'){
          const [hash,label]=guide.log,a=el('a','pg-ref',label+' →');
          connect(a,byId.get('logs'),hash);panel.append(a);
        }else if(mode==='missions'){
          for(const story of missions){
            const a=el('a','pg-ref');connect(a,story);
            a.append(el('strong','',story[1]+' →'),el('span','',t(story[5],story[6])));panel.append(a);
          }
          panel.append(el('p','',t('For two more GHOST jobs in Prism Vale and Tideworks, open Free Roam → Pause → Missions.','Dwa dodatkowe zlecenia GHOST w Prism Vale i Tideworks znajdziesz w Free Roam → Pauza → Misje.')),
            el('p','',t('Open Free Roam → Pause → Flight to take photos for Skyline FM or launch from Northfield. Climb to 280 m and press O for orbit.','W Free Roam wybierz Pauza → Lot. Możesz robić zdjęcia dla Skyline FM albo wystartować z dachu Northfield. Wznieś się na 280 m i wciśnij O, by wejść na orbitę.')));
        }
      }
      for(const [name,label] of Object.entries(sections)){
        const b=button(label,'',()=>{change(name);tabs.scrollIntoView?.({block:'nearest'});});
        buttons.set(name,b);tabs.append(b);
      }
      detail.replaceChildren(nav,hero,tabs,panel);change(tab);
      root.scrollTop=0;exit.focus({preventScroll:true});
      if(tab==='missions')tabs.scrollIntoView?.({block:'start'});
    }
    function select(next){
      category=categoryButtons.has(next)?next:'all';
      for(const [cat,b] of categoryButtons)b.setAttribute('aria-pressed',String(cat===category));
      render();
    }
    for(const [cat,label] of Object.entries(options)){
      const b=button(label,'',()=>select(cat));b.dataset.cat=cat;filters.append(b);categoryButtons.set(cat,b);
    }
    const show=cat=>{back(false);input.value='';select(cat);};
    show.back=()=>{if(detail.hidden)return false;back();return true;};
    show.explain=id=>{
      const row=cards.find(row=>row.id===id);
      if(!row?.info)return;
      show('all');inspect(id,row.info);
    };
    root.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||e.defaultPrevented||e.isComposing)return;
      if(!detail.hidden){e.preventDefault();back();}
      else if(e.target===input&&input.value){e.preventDefault();input.value='';render();}
    });
    input.oninput=render;select('all');
    return show;
  };
})();
