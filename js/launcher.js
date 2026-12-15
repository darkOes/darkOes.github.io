// Search only the portfolio's public destinations and the Skyline FM playlist.
(() => {
  'use strict';
  const t=(en,pl)=>DK.pl?pl:en;
  const groups={
    app:['App','Aplikacja','apps aplikacje narzedzia'],
    project:['Project','Projekt','projects projekty'],
    music:['Music','Muzyka','songs tracks playlist utwory piosenki odtworz play skyline fm'],
    secret:['Secret','Sekret','secrets sekrety tajemnice easter eggs'],
    system:['System','System','desktop pulpit akcje actions'],
    profile:['Portfolio','Portfolio','profil profile']
  };
  const catalog=[
    ['files','app','Projects','Projekty','folder browser pliki katalog repos projekty'],
    ['whoami','profile','WHOAMI · About me','WHOAMI · O mnie','darkoes author profile autor portret girl wolf dziewczyna wilk ascii'],
    ['arcade','app','Arcade · Games and missions','Arcade · Gry i misje','games gry misje missions play zagraj puzzle'],
    ['terminal','app','Terminal','Terminal','shell console konsola polecenia komendy neural link secrets sekrety weather pogoda'],
    ['intro','system','Replay intro','Powtórz wejście','boot start animacja intro wejscie'],
    ['universe','secret','The Lost Signal','Zaginiony sygnał','starwars galaktyka galaxy kosmos wszechswiat orbita stacja hyperspace'],
    ['relay','project','Signal Relay · Campaign','Przekaźnik · Kampania','daily dzienna zagadka puzzle breach protocol replay powtorka gra'],
    ['effects','secret','Terminal FX','Efekty terminala','deszcz znakow matrix hollywood pet time travel sleep'],
    ['ghost','project','GHOST','GHOST','model gpt neural tower run uruchom jezykowy llm 819k'],
    ['fm','app','Skyline FM','Skyline FM','radio player odtwarzacz music muzyka'],
    ['flight','project','Night Flight','Night Flight','fly webgl gra lot nocny game free roam neon rush swobodny lot'],
    ['neural','project','Neural Net Playground','Neural Net Playground','compare networks porownaj dwie sieci trening adam'],
    ['arena','project','Prompt Injection Arena','Prompt Injection Arena','defense obrona raport simulation symulacja cyber'],
    ['city','app','ASCII City','Miasto ASCII','skyline night city krajobraz'],
    ['mail','app','Mail','Poczta','inbox skrzynka odbiorcza wiadomosci messages'],
    ['settings','app','Settings','Ustawienia','preferences tapeta wallpaper motyw theme kolor accent'],
    ['lab','project','AI Engineering Lab','AI Engineering Lab','laboratorium ai tokenizer warstwy layers predictions trening training'],
    ['playground','project','AI Playground','AI Playground','transformer driving evolution swarm optimizers jazda ewolucja roj optymalizatory eksperymenty symulacje'],
    ['security','project','Security projects','Cyberbezpieczeństwo','cyber cyberbezpieczenstwo bezpieczenstwo phishing scanner password haslo ice prompt injection arena'],
    ['chat','app','Chat with GHOST','Czat z GHOST','ask rozmowa pytanie guide pomoc zapytaj asystent'],
    ['home','app','GHOST’s flat','Dom GHOST','ghost home apartment room mieszkanie pokoj'],
    ['journal','app','Journal','Dziennik','diary notatki wspomnienia ghost'],
    ['about','profile','Skills','Warsztat','skills stack technologie architecture umiejetnosci'],
    ['contact','profile','Contact','Kontakt','email linkedin github napisz'],
    ['logs','profile','Build logs','Notatki techniczne','devlog tech logi artykuly jak to dziala'],
    ['panorama','system','Full-screen skyline','Panorama miasta','city fullscreen pelny ekran ascii'],
    ['classic','system','Classic portfolio','Klasyczne portfolio','strona glowna klasyczny widok website exit wyjscie'],
    ['lock','system','Lock screen','Zablokuj ekran','blokada ekranu zablokowanie'],
    ['advent','secret','Advent calendar','Kalendarz adwentowy','swieta grudzien christmas adwent prezenty'],
    ['0203','secret','PROJECT 02:03','PROJEKT 02:03','0+2=1 sygnal signal ashfall popielisko night flight'],
    ['silent','secret','Silent Night','Silent Night','24.12 cicha noc christmas wigilia winter square aurora night flight'],
    ['newyear','secret','Midnight Circuit','Midnight Circuit','new year sylwester nowy rok nowyrok o polnocy polnoc 31.12 night flight'],
    ['moon','secret','ASCII Moon','Księżyc ASCII','luna lot na ksiezyc moon ascii fazy orbita spacer']
  ];
  for (const {title,index,bpm} of window.DKRadio?.tracks || []) {
    catalog.push(['track-'+index,'music',title,title,(index+1)+' '+bpm+' bpm',index]);
  }
  const clean=value=>value.toLowerCase().replace(/ł/g,'l').normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const items=catalog.map(([id,group,en,pl,aliases,track])=>{
    const names=[id,en,pl].map(clean);
    const words=clean([id,en,pl,aliases,...groups[group]].join(' ')).split(' ');
    return {id,group,label:t(en,pl),kind:t(...groups[group]),names,words,track};
  });
  const byId=new Map(items.map(item=>[item.id,item]));
  const store='dk-os-launcher-recent';
  let recent=[];
  try {
    const saved=JSON.parse(localStorage.getItem(store));
    if(Array.isArray(saved))recent=[...new Set(saved.filter(id=>byId.has(id)))].slice(0,5);
  } catch {}
  function remember(ids) {
    recent=ids;
    try { localStorage.setItem(store,JSON.stringify(ids)); } catch {}
  }
  function rank(item,q,terms) {
    if(item.names.includes(q))return 1000;
    if(item.names.some(s=>s.replaceAll(' ','')===q.replaceAll(' ','')))return 900;
    let score=item.names.some(s=>s.startsWith(q))?100:0;
    for(const word of terms) {
      if(item.words.includes(word))score+=20;
      else if(item.words.some(s=>s.startsWith(word)))score+=8;
      else if(item.words.some(s=>s.includes(word)))score++;
      else return 0;
    }
    return score;
  }

  const paths={
    app:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    project:'m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18',
    music:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
    secret:'M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10Z',
    system:'M3 7h3m5 0h10M3 17h10m5 0h3M6 4h5v6H6zM13 14h5v6h-5z',
    profile:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0',
    files:'M2 5h8l2 3h10v12H2zM2 10h20', terminal:'m4 6 6 6-6 6m9 0h7',
    ghost:'M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3zM9 9v3m6-3v3',
    flight:'M2 20 12 3l10 17-10-5zM12 4v11', city:'M2 21V10h5v11m0 0V4h8v17m0 0V8h7v13z',
    mail:'M2 5h20v14H2zM2 6l10 8L22 6',
    search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 5.5 5 5'
  };
  function icon(key) {
    return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[key]+'"/></svg>';
  }
  const dlg=document.createElement('dialog');
  dlg.id='dk-launcher';
  dlg.setAttribute('aria-label',t('Quick launch','Szybkie uruchamianie'));
  dlg.classList.toggle('kl-still',DK.RM);
  dlg.innerHTML=`
    <div class="kl-search">
      ${icon('search')}
      <input id="kl-input" type="text" role="combobox" aria-controls="kl-list" aria-expanded="true" aria-autocomplete="list"
        autocapitalize="off" autocomplete="off" spellcheck="false" autofocus enterkeyhint="go"
        aria-label="${t('Search commands','Szukaj poleceń')}" placeholder="${t('Search apps, projects, music…','Szukaj aplikacji, projektów, muzyki…')}">
      <button type="button" class="kl-exit" aria-label="${t('Close','Zamknij')}">Esc</button>
    </div>
    <div id="kl-list" role="listbox" aria-label="${t('Results','Wyniki')}"></div>
    <div class="kl-status" role="status"></div>
    <div class="kl-footer">
      <span><kbd>↑↓</kbd> ${t('Select','Wybierz')}</span><span><kbd>↵</kbd> ${t('Open','Otwórz')}</span>
      <button type="button" class="kl-clear">${t('Clear recent','Wyczyść ostatnie')}</button>
    </div>`;
  document.body.append(dlg);
  const input=dlg.querySelector('#kl-input'), list=dlg.querySelector('#kl-list');
  const status=dlg.querySelector('.kl-status'), clear=dlg.querySelector('.kl-clear');
  let rows=[], selected=-1;
  function select(index,scroll=true) {
    if(!rows.length || index===selected)return;
    rows[selected]?.setAttribute('aria-selected','false');
    selected=(index+rows.length)%rows.length;
    const row=rows[selected];
    row.setAttribute('aria-selected','true');
    input.setAttribute('aria-activedescendant',row.id);
    if(scroll)row.scrollIntoView({block:'nearest'});
  }
  function group(label,entries) {
    if(!entries.length)return;
    const panel=document.createElement('div'), head=document.createElement('div');
    panel.setAttribute('role','group');panel.setAttribute('aria-label',label);
    head.className='kl-title';head.setAttribute('aria-hidden','true');head.textContent=label;
    panel.append(head);
    for(const item of entries) {
      const row=document.createElement('div');
      row.className='kl-item';row.id='kl-'+item.id;
      row.setAttribute('role','option');row.setAttribute('aria-selected','false');
      row.dataset.id=item.id;row.dataset.kind=item.group;
      const symbol=item.id==='fm'?'music':item.id==='settings'?'system':Object.hasOwn(paths,item.id)?item.id:item.group;
      row.innerHTML=icon(symbol)+'<span></span><small></small>';
      row.querySelector('span').textContent=item.label;
      row.querySelector('small').textContent=item.kind;
      const index=rows.length;
      row.onpointermove=e=>{if(e.pointerType==='mouse' && !e.buttons)select(index,false);};
      row.onclick=()=>run(item);
      rows.push(row);panel.append(row);
    }
    list.append(panel);
  }
  function render() {
    const q=clean(input.value).replace(/^(open|otworz) /,'');
    input.removeAttribute('aria-activedescendant');list.replaceChildren();rows=[];selected=-1;
    clear.hidden=!!q || !recent.length;
    if(q) {
      const terms=q.split(' ');
      const hits=items.map(item=>({item,score:rank(item,q,terms)})).filter(r=>r.score)
        .sort((a,b)=>b.score-a.score).map(r=>r.item);
      group(t('Results','Wyniki')+' · '+hits.length,hits);
    } else {
      group(t('Recent','Ostatnio używane'),recent.map(id=>byId.get(id)));
      group(t('All actions','Wszystkie akcje'),items.filter(item=>!recent.includes(item.id)));
    }
    list.scrollTop=0;select(0,false);
    status.classList.toggle('kl-empty',!rows.length);
    status.textContent=rows.length?t('Results: ','Wyniki: ')+rows.length:
      t('No results. Try “music” or “city”.','Brak wyników. Spróbuj „muzyka” lub „miasto”.');
  }
  function run(item) {
    if(!dlg.open || !item)return;
    remember([item.id,...recent.filter(id=>id!==item.id)].slice(0,5));
    dlg.close();
    if(item.group==='music') {
      // Both calls must run inside the same user gesture for Web Audio.
      window.DKOS.open('fm');
      window.DKRadio.playTrack(item.track);
    } else window.DKOS.open(item.id);
  }
  function fit() {
    const v=window.visualViewport;
    if(!v || !dlg.open)return;
    dlg.style.setProperty('--kl-height',v.height+'px');
    dlg.style.setProperty('--kl-offset',v.offsetTop+'px');
  }
  function open() {
    if(document.querySelector('.city-open, dialog[open]:not(#dk-os):not(#dk-launcher)')) return false;
    if(!dlg.open) {
      input.value='';render();dlg.showModal();fit();
      window.visualViewport?.addEventListener('resize',fit);
      window.visualViewport?.addEventListener('scroll',fit);
    }
    input.focus({preventScroll:true});
    return true;
  }
  dlg.onclose=()=>{
    window.visualViewport?.removeEventListener('resize',fit);
    window.visualViewport?.removeEventListener('scroll',fit);
  };
  dlg.querySelector('.kl-exit').onclick=()=>dlg.close();
  clear.onclick=()=>{remember([]);render();input.focus();};
  dlg.onclick=e=>{
    if(e.target!==dlg)return;
    const r=dlg.getBoundingClientRect();
    if(e.clientX<r.left || e.clientY<r.top || e.clientX>r.right || e.clientY>r.bottom)dlg.close();
  };
  input.oninput=render;
  dlg.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.isComposing)return;
    if(e.key==='Escape'){ e.preventDefault();dlg.close();return; }
    if(e.target!==input)return;
    if(e.key==='ArrowDown' || e.key==='ArrowUp'){
      e.preventDefault();select(selected+(e.key==='ArrowDown'?1:-1));
    } else if(e.key==='Enter') {
      e.preventDefault();
      if(!e.repeat)run(byId.get(rows[selected]?.dataset.id));
    }
  });
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented || e.isComposing || e.altKey || e.shiftKey || !(e.ctrlKey || e.metaKey) ||
      !(e.code==='KeyK' || e.key?.toLowerCase()==='k'))return;
    if(open()){e.preventDefault();e.stopPropagation();}
  },true);
  window.DKLauncher=Object.freeze({open});
})();
