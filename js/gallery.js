// Public portfolio entries. Arcade and Projects share the same catalogue.
(() => {
  'use strict';
  const t=(en,pl)=>DK.pl?pl:en;
  const labels={all:t('All','Wszystkie'),ai:'AI',arcade:'Arcade',security:t('Security','Cyber')};
  const items=[
    ['ghost','GHOST','ai','ghost/',['PyTorch','INT8','JS'],
      'Run my language model locally and see how it picks the next character.',
      'Uruchom mój model językowy i zobacz, jak wybiera kolejny znak.'],
    ['flight','Night Flight','arcade','night-flight/',['WebGL 2','GLSL','Web Audio'],
      'Pilot a plane over the city, land on a rooftop and explore the streets on foot.',
      'Przeleć nad miastem, wyląduj na dachu i rusz pieszo w neonowe ulice.'],
    ['lab','AI Engineering Lab','ai','engineering/',['GHOST','Transformer'],
      'Follow your text through four layers and compare predictions.',
      'Prześledź tekst przez cztery warstwy modelu i porównaj predykcje.'],
    ['arena','Prompt Injection Arena','security','prompt-injection-arena/',['AI',t('Simulation','Symulacja')],
      'Test eight simulated guards and see why they accept or reject a prompt.',
      'Sprawdź, jak ośmiu wirtualnych strażników ocenia Twoje polecenia.'],
    ['playground','AI Playground','ai','playground/',['Q-learning','Canvas','JavaScript'],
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
    ['neural','Neural Net Playground','ai','https://darkoes.github.io/neural-net-playground/',['Adam','JavaScript'],
      'Draw a dataset and train a neural network to separate the points.',
      'Narysuj zbiór punktów i naucz sieć neuronową je rozdzielać.'],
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
      'Leave the skyline behind and fly to a moon drawn with text.',
      'Zostaw wieżowce za sobą i poleć na Księżyc złożony ze znaków.'],
    ['logs',t('Engineering logs','Dziennik inżyniera'),'notes','logs/',['GHOST','WebGL'],
      'Read how I built the city and tested the limits of GHOST’s memory.',
      'Przeczytaj, jak zbudowałem miasto i zbadałem granice pamięci GHOST.']
  ];
  const clean=s=>s.toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const el=(tag,cls,label)=>{
    const node=document.createElement(tag);node.className=cls;
    if(label!=null)node.textContent=label;
    return node;
  };
  window.DKGallery=(root,key,launch)=>{
    const arcade=key==='arcade';
    const catalog=items.filter(row=>!arcade||row[2]==='arcade');
    const bar=el('div','pg-tools'), filters=el('div','pg-filters'), field=el('div','pg-field');
    const input=el('input','pg-search'), count=el('span','pg-count'), grid=el('div','pg-grid');
    const cards=[];
    const categoryButtons=new Map();
    const options=arcade?{all:t('All','Wszystko'),mission:t('Missions','Misje'),game:t('Games','Gry')}:labels;
    input.type='search';input.autocomplete='off';
    input.placeholder=arcade?t('Search Arcade','Szukaj w Arcade'):t('Search projects or tech','Projekt lub technologia');
    input.setAttribute('aria-label',input.placeholder);
    filters.setAttribute('role','group');filters.setAttribute('aria-label',t('Categories','Kategorie'));
    count.setAttribute('role','status');
    field.append(input,count);bar.append(filters,field);
    const empty=el('div','pg-empty',t('No matching projects.','Brak pasujących projektów.'));
    const reset=el('button','',t('Reset filters','Wyczyść filtry'));reset.type='button';
    empty.append(reset);
    root.append(bar,grid,empty);
    let category='all';
    for(const [id,title,group,href,tags,en,pl] of catalog){
      const external=href.startsWith('https:');
      const card=el('a','pg-card'), art=el('div','pg-art'), copy=el('div','pg-copy');
      const heading=el('strong','pg-title',title), tech=el('div','pg-tags');
      const kind=arcade?(href.includes('?story=')?'mission':'game'):group;
      card.href=href;card.dataset.project=id;
      const arrow=el('span','pg-arrow',external?'↗':'→');arrow.setAttribute('aria-hidden','true');
      if(external){
        card.target='_blank';card.rel='noopener';
        card.title=t('Open in a new tab','Otwórz w nowej karcie');
        heading.append(el('span','pg-sr',' · '+card.title));
      }else card.onclick=e=>{
        if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
        e.preventDefault();launch(id,card);
      };
      art.setAttribute('aria-hidden','true');art.append(window.DKProjectArt(id));
      for(const tag of tags)tech.append(el('span','',tag));
      heading.append(arrow);
      copy.append(heading,el('p','pg-description',t(en,pl)),tech);
      if(arcade&&id==='flight'){
        copy.prepend(el('span','pg-feature',t('Free flight  /  Neon Rush','Swobodny lot  /  Neon Rush')));
      }
      card.append(art,copy);grid.append(card);
      const aliases=tags.includes('JS')||tags.includes('JavaScript')?'JavaScript JS':'';
      cards.push({card,kind,words:clean([id,title,group,options[kind],...tags,aliases,en,pl].join(' '))});
    }
    function render(){
      const words=clean(input.value).split(/\s+/);
      let shown=0;
      for(const row of cards){
        row.card.hidden=(category!=='all'&&row.kind!==category)||!words.every(w=>row.words.includes(w));
        if(!row.card.hidden)shown++;
      }
      count.textContent=shown+' / '+cards.length;
      empty.hidden=shown!==0;
      grid.hidden=!shown;
      root.scrollTop=0;
    }
    function select(next){
      category=categoryButtons.has(next)?next:'all';
      for(const [cat,b] of categoryButtons)b.setAttribute('aria-pressed',String(cat===category));
      render();
    }
    for(const [cat,label] of Object.entries(options)){
      const b=el('button','',label);b.type='button';b.dataset.cat=cat;
      b.onclick=()=>select(cat);categoryButtons.set(cat,b);filters.append(b);
    }
    const show=cat=>{input.value='';select(cat);};
    reset.onclick=()=>{show('all');input.focus();};
    input.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&input.value&&!e.isComposing){
        e.preventDefault();input.value='';render();
      }
    });
    input.oninput=render;select('all');
    return show;
  };
})();
