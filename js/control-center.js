// BOOT OS settings. The skyline, radio and desktop remain the sources of truth.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const t = (en,pl) => window.DK?.pl ? pl : en;
  const colors = [
    ['#68f6e2','Mint','Mięta'], ['#ffc478','Amber','Bursztyn'],
    ['#fda3ec','Orchid','Orchidea'], ['#a8beff','Periwinkle','Błękit'],
    ['#c6f97a','Lime','Limonka']
  ];
  const papers = [
    ['city','Live city','Miasto'],['afterglow','Afterglow','Poświata'],
    ['borealis','Borealis','Zorza'],['blue','Blue hour','Błękit'],['flight','My photo','Mój kadr']
  ];
  const paths = {
    radio:'<circle cx="12" cy="12" r="2"/><path d="M8 8a6 6 0 0 0 0 8m8 0a6 6 0 0 0 0-8M5 5a10 10 0 0 0 0 14m14 0a10 10 0 0 0 0-14"/>',
    prev:'<path d="M5 5v14"/><path fill="currentColor" stroke="none" d="M19 4v16L7 12z"/>',
    next:'<path d="M19 5v14"/><path fill="currentColor" stroke="none" d="M5 4v16l12-8z"/>',
    play:'<path fill="currentColor" stroke="none" d="M6 3v18l15-9z"/>',
    pause:'<path fill="currentColor" stroke="none" d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
    volume:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>',
    silent:'<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5l-5 5"/>',
    time:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    weather:'<path d="M7 17a4 4 0 0 1 0-8 6 6 0 0 1 11 2 3 3 0 0 1 0 6zM9 20l-1 2m6-2-1 2"/>',
    winter:'<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m15 9-4 1 1 4M3 14l4 1-1 4m15-9-4-1 1-4"/>',
    effects:'<path d="M3 13q7-1 8-9 1 8 8 9-7 1-8 9-1-8-8-9zM19 2v6m-3-3h6"/>',
    globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    external:'<path d="m6 18 12-12M6 6h12v12"/>'
  };
  const icon = key => '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[key]+'</svg>';
  const preview = id => id==='city' ?
    '<svg class="dkcc-art" viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true"><circle cx="73" cy="17" r="9" fill="#ffefc6"/><path fill="#101935" d="M0 48V19h10v15h5V11h4V6h2v5h5v10h6v7h6V17h9v13h9v-9h8v6h7v7h9V19h11v5h9v24z"/><path stroke="#78e6ff" stroke-width="2" d="M3 24v11m16-19v19m6-1h12m4-11v8m17-6v8m26-10v10"/><path stroke="#ff72b7" stroke-width="2" d="M11 37h30m4-17v13m19-8v13m24-14v11"/></svg>' :
    '<svg class="dkcc-art" viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true"><circle cx="62" cy="21" r="12" fill="var(--day)"/><path fill="#13183080" d="M0 30 18 23 27 26 41 16 70 33 83 21 100 29V48H0Z"/><path fill="#0c122b" d="M0 25 36 37 50 34 71 38 100 22V48H0Z"/><path stroke="var(--day)" stroke-opacity=".5" stroke-width=".8" d="M38 40h42m-35 3h24m-20 3h14"/></svg>';

  function panel(container) {
    const root=document.createElement('div'), ctl=new AbortController();
    const on=(el,key,fn)=>el.addEventListener(key,fn,{signal:ctl.signal});
    const find=name=>root.querySelector('[data-cc="'+name+'"]');
    let rememberedVolume=65;
    root.className='dkcc';
    root.lang=t('en','pl');
    root.innerHTML=`
      <div class="dkcc-panel">
        <div class="dkcc-player" role="group" aria-label="Skyline FM">
          <button data-cc="open" type="button" class="dkcc-now">
            <span>${icon('radio')} SKYLINE FM ${icon('external')}</span>
            <b data-cc="track"></b>
          </button>
          <div class="dkcc-transport">
            <button type="button" data-cc="prev">${icon('prev')}</button>
            <button type="button" data-cc="play"></button>
            <button type="button" data-cc="next">${icon('next')}</button>
          </div>
          <div class="dkcc-sound">
            <button type="button" data-cc="mute"></button>
            <input data-cc="volume" type="range" min="0" max="100" step="1" value="65" aria-label="${t('Volume','Głośność')}">
            <span data-cc="level"></span>
          </div>
        </div>
        <div class="dkcc-grid">
          <button type="button" data-cc="sky-hour">${icon('time')}<span>${t('Time of day','Pora dnia')}<b></b></span></button>
          <button type="button" data-cc="sky-wx">${icon('weather')}<span>${t('Weather','Pogoda')}<b></b></span></button>
          <button type="button" data-cc="sky-winter">${icon('winter')}<span>${t('Winter','Zima')}</span><i></i></button>
          <button type="button" data-cc="effects">${icon('effects')}<span>${t('Effects','Efekty')}</span><i></i></button>
        </div>
        <div class="dkcc-city-hint" data-cc="hint" role="status" hidden>
          <span>${t('Time and weather only affect the city wallpaper.','Pora dnia i pogoda są widoczne na tapecie Miasto.')}</span>
          <button type="button" data-cc="show-city">${t('Use city','Włącz Miasto')}</button>
        </div>
        <section>
          <h3>${t('Wallpaper','Tapeta')}</h3>
          <div class="dkcc-paper">${papers.map(([id,en,pl])=>`
            <button type="button" data-cc="${id}"><span>${id==='flight'?'':preview(id)}</span>${t(en,pl)}</button>`).join('')}
          </div>
        </section>
        <div class="dkcc-ink" role="group" aria-label="${t('Accent color','Kolor akcentu')}">
          <b>${t('Accent','Akcent')}</b>
          ${colors.map(([color,en,pl],i)=>`<button type="button" data-cc="sw${i}" style="--sw:${color}" aria-label="${t(en,pl)}" title="${t(en,pl)}"><span>${icon('check')}</span></button>`).join('')}
        </div>
        <div class="dkcc-footer">
          <button type="button" data-cc="lang">${icon('globe')}${t('Polski','English')}</button>
          <small data-cc="note"></small>
        </div>
      </div>`;
    container.replaceChildren(root);
    const describe=(el,text)=>{
      el.title=text;
      el.setAttribute('aria-label',text);
    };
    const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on));
    const radio=window.DKRadio;
    const play=find('play'), mute=find('mute'), volume=find('volume');
    describe(find('open'),t('Open Skyline FM','Otwórz Skyline FM'));
    describe(find('prev'),t('Previous track','Poprzedni utwór'));
    describe(find('next'),t('Next track','Następny utwór'));
    function syncSound(){
      const state=radio?.state;
      if(!state){root.querySelector('.dkcc-player').hidden=true;return;}
      const {playing,title,volume:value}=state;
      if(value) rememberedVolume=value;
      if(find('track').textContent!==title) find('track').textContent=title;
      if(play.dataset.active!==String(playing)){
        play.dataset.active=String(playing);
        play.innerHTML=icon(playing?'pause':'play');
        describe(play,playing?t('Pause','Pauza'):t('Play','Odtwórz'));
      }
      if(mute.dataset.active!==String(!!value)){
        mute.dataset.active=String(!!value);
        mute.innerHTML=icon(value?'volume':'silent');
        describe(mute,value?t('Mute','Wycisz'):t('Unmute','Włącz dźwięk'));
      }
      volume.value=value;
      volume.style.setProperty('--level',value+'%');
      volume.setAttribute('aria-valuetext',value+'%');
      find('level').textContent=value+'%';
    }
    on(document,'dk-radio-change',syncSound);
    on(find('open'),'click',()=>window.DKOS.open('fm'));
    on(play,'click',()=>{
      const state=radio.state;
      if(state.mounted) radio.toggle();
      else {
        window.DKOS.open('fm');
        radio.playTrack(state.index);
      }
    });
    for (const [name,n] of [['prev',-1],['next',1]]) on(find(name),'click',()=>{
      const count=radio.tracks.length;
      radio.selectTrack((radio.state.index+n+count)%count);
    });
    on(volume,'input',()=>radio.setVolume(Number(volume.value)));
    on(mute,'click',()=>radio.setVolume(radio.state.volume?0:rememberedVolume));
    const theme=()=>window.DKOS.theme||{accent:colors[0][0],wallpaper:'city'};
    function syncTheme(){
      const {accent,wallpaper}=theme();
      const photo=find('flight');
      const src=window.DKOS.photo;
      photo.hidden=!src;
      photo.querySelector('span').style.background=src?'center / cover url("'+src+'")':'';
      colors.forEach(([c],i)=>pressed(find('sw'+i),c===accent.toLowerCase()));
      papers.forEach(([id])=>pressed(find(id),id===wallpaper));
      find('hint').hidden=wallpaper==='city';
    }
    function setTheme(delta){
      window.DKOS.setTheme({...theme(),...delta});
      syncTheme();
      document.dispatchEvent(new Event('dk-theme-change'));
    }
    colors.forEach(([accent],i)=>on(find('sw'+i),'click',()=>setTheme({accent})));
    papers.forEach(([wallpaper])=>on(find(wallpaper),'click',()=>setTheme({wallpaper})));
    on(find('show-city'),'click',()=>{
      setTheme({wallpaper:'city'});
      find('city').focus({preventScroll:true});
    });
    const links=['sky-hour','sky-wx','sky-winter','effects','lang'];
    function syncLinks(){
      for(const id of links){
        const source=$(id), target=find(id);
        target.disabled=!source||source.disabled;
        if(!source)continue;
        if(id==='sky-hour'||id==='sky-wx'){
          const value=source.textContent.trim();
          target.querySelector('b').textContent=(source.title.includes('AUTO /')?'AUTO · ':'')+value;
          target.title=source.title;
        }else if(id!=='lang'){
          pressed(target,source.getAttribute('aria-pressed')==='true');
          target.title=source.title;
        }
      }
      find('note').textContent=$('effects')?.disabled ?
        t('Reduced motion is enabled on your device.','System ogranicza ruch.') :
        t('Effects and language changes reload the page.','Zmiana efektów lub języka odświeży stronę.');
    }
    const observer=new MutationObserver(syncLinks);
    for(const id of links){
      if($(id)) observer.observe($(id),{childList:true,attributes:true,attributeFilter:['aria-pressed','title','disabled']});
      on(find(id),'click',()=>{$(id)?.click();syncLinks();});
    }
    on(document,'dk-theme-change',syncTheme);
    on(window,'storage',e=>{if(e.key==='nf_wallpaper_v1')syncTheme();});
    syncSound(); syncTheme(); syncLinks();
    return ()=>{ctl.abort();observer.disconnect();root.remove();};
  }
  let release=null;
  window.DKControls={
    mount(container){release?.();release=panel(container);},
    unmount(){release?.();release=null;}
  };
})();
