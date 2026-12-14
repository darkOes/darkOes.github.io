// BOOT OS • Night Flight's Skyline FM. The score and voice envelopes below
// match night-flight/index.html. Only the transport and the display differ.
(() => {
  'use strict';
  // Chord roots are MIDI notes. Phrase digits select chord tones, dots leave space.
  const minor = [0,3,7,10], major = [0,4,7,11], ninth = [0,3,7,14], add9 = [0,4,7,14];
  const songs = [
    { title:'Sodium Lines', bpm:106, bass:'sawtooth', lead:'triangle',
      harmony:[[40,ninth],[36,major],[43,add9],[38,add9],[40,minor],[45,ninth],[36,major],[38,add9]],
      low:'0.0.4.0.0..24.0.', arp:'0.1.3.2.4.3.2.1.', kick:[0,4,8,12],
      hook:['2..3..4...2.1...','3.....2.1..2....','1...2..3..2...4.','3..2..1.0.......'] },
    { title:'Harbor Glass', bpm:84, bass:'triangle', lead:'sine',
      harmony:[[43,ninth],[41,add9],[39,major],[36,ninth],[43,minor],[46,major],[36,minor],[41,add9]],
      low:'0.....2.4..0....', arp:'3...2..1..2...0.', kick:[0,7,10],
      hook:['3.....2..1....2.','0..2....3.......','4...3..1..2.....','2.......1..0....'] },
    { title:'Relay Override', bpm:128, bass:'square', lead:'sawtooth',
      harmony:[[37,minor],[37,ninth],[45,major],[42,minor],[37,ninth],[40,add9],[35,add9],[44,minor]],
      low:'0.404.200.404.20', arp:'.201.302.412.321', kick:[0,4,8,12,14],
      hook:['0..1.2..3.2..4..','2.3..4..1..2.0..','3...2.1..2..3.4.','4.3..2..1..2....'] }
  ];
  const steps = 32 * 16;
  const unit = index => 15 / songs[index].bpm;
  const duration = index => steps * unit(index);
  const rotate = index => (index + songs.length) % songs.length;
  const clock = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  const hz = key => 440 * 2 ** ((key - 69) / 12);

  function synth(ac, volume) {
    const master = ac.createGain(), analyser = ac.createAnalyser();
    analyser.fftSize = 1024;
    analyser.minDecibels = -88;
    analyser.maxDecibels = -24;
    analyser.smoothingTimeConstant = .76;
    master.gain.value = volume * .5;
    master.connect(analyser);
    analyser.connect(ac.destination);
    const hiss = ac.createBuffer(1, Math.round(ac.sampleRate * .32), ac.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i=0; i<data.length; i++) data[i] = Math.random() * 2 - 1;
    let bus = null;
    // Each source has a fixed lifespan. Retiring a bus also cancels all queued notes.
    function voice(at, wave, freq, gain, length, cutoff, lane, attack=.006, endHz=0) {
      const out = bus, noiseHit = wave === 'noise';
      const src = noiseHit ? ac.createBufferSource() : ac.createOscillator();
      const env = ac.createGain();
      if (noiseHit) src.buffer = hiss;
      else {
        src.type = wave; src.frequency.setValueAtTime(freq, at);
        if (endHz) src.frequency.exponentialRampToValueAtTime(endHz, at + .095);
      }
      if (cutoff) {
        const filter = ac.createBiquadFilter();
        filter.type = noiseHit ? 'highpass' : 'lowpass';
        filter.frequency.value = cutoff; filter.Q.value = .7;
        src.connect(filter); filter.connect(env);
      } else src.connect(env);
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(gain, at + attack);
      if (attack > .06) env.gain.linearRampToValueAtTime(gain * .78, at + length * .82);
      env.gain.exponentialRampToValueAtTime(.0001, at + length);
      env.connect(lane === undefined ? out.mix : out.lanes[lane]);
      out.active.add(src);
      src.onended = () => {
        out.active.delete(src); src.disconnect(); env.disconnect();
        if (out !== bus && !out.active.size) out.mix.disconnect();
      };
      src.start(at); src.stop(at + length + .006);
    }
    function playStep(song, pos, at, unit) {
      const i = pos % 16, bar = Math.floor(pos / 16);
      const [root, chord] = song.harmony[bar % 8];
      const air = song === songs[1], drive = song === songs[2];
      const quiet = bar >= 16 && bar < 20;
      const hook = bar >= 8 && !quiet || bar % 8 >= 6;
      const phrase = [...chord, 12];
      // Four-note bed, with small alternating detunes and a softer middle eight.
      if (!i) chord.forEach((offset, n) => {
        const pitch = hz(root + 12 + offset + (n % 2 ? .045 : -.045));
        voice(at, air ? 'triangle' : 'sawtooth', pitch, air ? .068 : .05, unit * 17, quiet ? 790 : 1320, n % 2, .14);
      });
      if (!quiet) {
        if (song.kick.includes(i)) voice(at, 'sine', 155, .39, .30, 0, undefined, .003, 47);
        if (i === 4 || i === 12) {
          voice(at, 'noise', 0, air ? .09 : .145, .19, 1700);
          voice(at, 'triangle', 190, .11, .13, 0, undefined, .002, 115);
        }
        if (i % 4 === 2 || (drive && i % 2 === 1) || (bar % 4 === 3 && i > 12))
          voice(at, 'noise', 0, i % 2 ? .043 : .076, i === 14 ? .13 : .055, 6350, Math.floor(i / 4) % 2, .002);
        const bass = song.low[i];
        if (bass !== '.') {
          const key = root + phrase[+bass];
          voice(at, song.bass, hz(key), drive ? .13 : .19, unit * (air ? 3.8 : 1.8), drive ? 430 : 560);
          voice(at, 'sine', hz(key), .092, unit * 1.84, 0);
        }
      }
      const arp = song.arp[i];
      if (arp !== '.' && (!hook || i % 4 === 2 || bar >= 24)) {
        const key = root + 24 + phrase[+arp] + (quiet ? 12 : 0);
        voice(at, air ? 'sine' : 'triangle', hz(key), .074, unit * 2.45, 0, (i >> 1) % 2);
      }
      const note = song.hook[bar % 4][i];
      if (note !== '.' && hook) {
        const key = root + 24 + phrase[+note], side = bar % 2;
        voice(at, song.lead, hz(key), drive ? .090 : .124, unit * (air ? 4.7 : 3.6), 2200, side, .018);
        voice(at + 3 * unit, 'sine', hz(key - .035), .036, unit * 2.7, 0, 1 - side);
      }
    }

    function retire() {
      if (!bus) return;
      const out = bus;
      bus = null;
      out.mix.gain.setTargetAtTime(0, ac.currentTime, .005);
      for (const voice of out.active) voice.stop(ac.currentTime + .025);
      if (!out.active.size) out.mix.disconnect();
    }
    function open() {
      retire();
      const mix = ac.createGain();
      mix.connect(master);
      const lanes = [-.34,.34].map(pan => {
        if (!ac.createStereoPanner) return mix;
        const p = ac.createStereoPanner();
        p.pan.value = pan; p.connect(mix); return p;
      });
      bus = {mix, lanes, active:new Set()};
    }
    return {
      ac, analyser, open, retire, playStep,
      setVolume(v) { master.gain.setTargetAtTime(v * .5, ac.currentTime, .018); },
      close() {
        retire();
        master.disconnect(); analyser.disconnect();
        if (ac.state !== 'closed') ac.close().catch(() => {});
      }
    };
  }

  // Cache a different city panorama for each track. Only the analyser needs
  // a per-frame redraw. Geometry is in CSS pixels, rasterized at native scale.
  function panorama(canvas, width, height, index) {
    const c = canvas.getContext('2d');
    if (!c || !width || !height) return;
    c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    const [sky, air, sun, glow] = [
      ['#29174e','#c04a89','#ffe997','#ff655b'],
      ['#0f2854','#197c9d','#efffff','#5ce8e7'],
      ['#36145c','#9943c7','#ffd4fa','#ff3683']
    ][index];
    let seed = 49 + index * 36;
    const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
    const rect = (x,y,w,h,fill) => { c.fillStyle = fill; c.fillRect(x,y,w,h); };
    const stroke = (x,y,a,b,color,size=1) => {
      c.strokeStyle = color; c.lineWidth = size;
      c.beginPath(); c.moveTo(x,y); c.lineTo(a,b); c.stroke();
    };
    const gradient = (top,bottom,colors) => {
      const g = c.createLinearGradient(0,top,0,bottom);
      colors.forEach(([p,color]) => g.addColorStop(p,color));
      return g;
    };
    const horizon = height*.69, x = width*.70, y = height*.445;
    const r = Math.min(height*.30, width*.133);
    rect(0,0,width,height,gradient(0,horizon,[[0,'#070e22'],[.47,sky],[.96,air],[1,glow]]));
    for (let i=0; i<width*.41; i++) {
      const k=random()*.9+.35;
      rect(random()*width,random()*horizon,k,k,'#d7e9ff93');
    }
    const halo = c.createRadialGradient(x,y,0,x,y,r*2.7);
    halo.addColorStop(0,glow); halo.addColorStop(.42,glow+'60'); halo.addColorStop(1,glow+'00');
    rect(0,0,width,horizon,halo);
    c.save();
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.clip();
    const disk = gradient(y-r,y+r,[[0,sun],[1,glow]]);
    rect(x-r,y-r,2*r,.85*r,disk);
    for (let i=0; i<9; i++) rect(x-r,y-r*.15+i*r*.13,2*r,r*(.125-i*.009),disk);
    c.restore();
    for (let i=0; i<18; i++) {
      const w = random()*width*.32 + 15;
      rect(random()*width-w*.4, height*(.24+random()*.32),w,.45+random()*1.1,air+'61');
    }
    for (let layer=0; layer<3; layer++) {
      let left = -4;
      while (left<width) {
        const w = 5+random()*(11+layer*6);
        const edge = Math.min(1,Math.abs(left+w*.5-x)/(r*1.6));
        const top = horizon - height*(.04+random()*.33*(.3+edge*.9)+layer*.025);
        const wall = [sky+'93','#141836','#090f20'][layer];
        rect(left,top,w,horizon-top+1,wall);
        if (random()>.55) {
          rect(left+w*.3,top-5,w*.42,5,wall);
          stroke(left+w*.5,top,left+w*.5,top-13,wall);
          rect(left+w*.5-1,top-14,2,2,glow);
        }
        if (layer>0) {
          for (let px=left+2; px<left+w-2; px+=3.8) {
            for (let py=top+3; py<horizon-1; py+=4) if(random()>.65)
              rect(px,py,1.9,1.35,random()>.4?sun+'9f':'#65eeffa3');
          }
          if (random()>.76) rect(left,top,1,horizon-top,glow);
        }
        left+=w+random()*2;
      }
    }
    if (index===2) {
      for (const tx of [width*.48,width*.89]) {
        const base=horizon, top=height*.19;
        for (const d of [-1,1]) {
          stroke(tx,top,tx+d*11,base,'#090d1e',2);
          for (let j=1; j<=6; j++) {
            const h=top+(base-top)*j/7;
            stroke(tx-d*(j-1)*1.5,h-(base-top)/7,tx+d*j*1.5,h,'#101026',1.5);
          }
        }
        rect(tx-1.6,top-2,3,3,sun);
      }
    }
    rect(0,horizon,width,height-horizon,gradient(horizon,height,[[0,sky],[.9,'#060915']]));
    if (index===1) {
      for (let i=0; i<420; i++) {
        const k=random();
        rect(x+(random()-.5)*r*(.7+2.6*k),horizon+(height-horizon)*k,random()*9,.7,random()>.4?sun+'60':air);
      }
    } else {
      for (let i=-16; i<17; i++) stroke(x,horizon,x+width*i*.115,height,air+'a9');
      for (let i=1; i<=8; i++) rect(0,horizon+(height-horizon)*(i/8)**2,width,.85,air+'b2');
    }
    const shade=c.createLinearGradient(0,0,width,0);
    shade.addColorStop(0,'#050a1ad9'); shade.addColorStop(.56,'#0609184a'); shade.addColorStop(1,'#0609180a');
    rect(0,0,width,height,shade);
    rect(0,0,width,height,gradient(0,height,[[0,'#04091670'],[.5,'#03081200'],[1,'#050a17cf']]));
  }
  const shapes = {
    play:'<path fill="currentColor" stroke="none" d="M5 3v18l16-9z"/>',
    pause:'<path fill="currentColor" stroke="none" d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
    prev:'<path d="M5 5v14"/><path fill="currentColor" stroke="none" d="M19 4v16L7 12z"/>',
    next:'<path d="M19 5v14"/><path fill="currentColor" stroke="none" d="M5 4v16l12-8z"/>',
    speaker:'<path d="M4 9h3l5-4v14l-5-4H4zM16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>',
    mute:'<path d="M4 9h3l5-4v14l-5-4H4zM16 10l5 5m0-5l-5 5"/>',
    station:'<circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4m8.4 0a6 6 0 0 0 0-8.4M5 5a10 10 0 0 0 0 14m14 0a10 10 0 0 0 0-14"/>'
  };
  const icon = key => '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[key]+'</svg>';

  function player(node) {
    const t = (en,pl) => window.DK?.pl ? pl : en;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const lowMotion = () => window.DK?.RM || reduce.matches;
    const controller = new AbortController();
    const on = (el,key,fn) => el.addEventListener(key,fn,{signal:controller.signal});
    const root = document.createElement('div');
    root.className = 'dkfm';
    root.lang = t('en','pl');
    root.setAttribute('role','region');
    root.setAttribute('aria-label','Skyline FM');
    root.innerHTML = `
      <div class="dkfm-cover">
        <canvas aria-hidden="true"></canvas>
        <div class="dkfm-top"><span>${icon('station')} SKYLINE FM</span><strong data-fm="state"></strong></div>
        <div class="dkfm-caption" aria-live="polite">
          <h3 data-fm="title"></h3>
          <span>Night Flight <i>·</i> <span data-fm="bpm"></span></span>
        </div>
      </div>
      <div class="dkfm-main">
        <div class="dkfm-progress">
          <span data-fm="elapsed">0:00</span>
          <input type="range" min="0" value="0" step="0.1" data-fm="seek" aria-label="${t('Track position','Pozycja w utworze')}">
          <span data-fm="length"></span>
        </div>
        <div class="dkfm-deck">
          <div class="dkfm-buttons">
            <button type="button" data-fm="prev">${icon('prev')}</button>
            <button type="button" data-fm="play" class="dkfm-play"></button>
            <button type="button" data-fm="next">${icon('next')}</button>
          </div>
          <div class="dkfm-volume">
            <button type="button" data-fm="mute"></button>
            <input type="range" min="0" max="100" step="1" value="65" data-fm="volume" aria-label="${t('Volume','Głośność')}">
          </div>
        </div>
        <div data-fm="error" class="dkfm-error" role="alert" hidden></div>
        <div class="dkfm-songs" role="group" aria-label="${t('Track list','Lista utworów')}">
          ${songs.map((song,i) => `<button type="button" data-track="${i}"><span class="dkfm-id">0${i+1}</span><b>${song.title}</b><span class="dkfm-tempo">${song.bpm} BPM</span><span>${clock(duration(i))}</span></button>`).join('')}
        </div>
      </div>`;
    node.replaceChildren(root);
    const get = name => root.querySelector('[data-fm="'+name+'"]');
    const play = get('play'), mute = get('mute'), volume = get('volume'), seek = get('seek');
    const tracks = [...root.querySelectorAll('[data-track]')];
    const canvas = root.querySelector('canvas'), back = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const levels = new Uint8Array(512);
    let channel=selection, offset=0, gain=volumeSetting, audible=gain||65, engine=null, playing=false;
    let pending=false, resumeSeek=false, ticket=0, origin=0, cursor=null;
    let timer=0, raf=0, lastFrame=-100, shown=-1, disposed=false;
    let accent='#61f8e6', visible=true;

    function paint(active) {
      if (!visible || !ctx || !back.width || !back.height) return;
      ctx.drawImage(back,0,0);
      if (!active || lowMotion() || !engine || !gain) return;
      engine.analyser.getByteFrequencyData(levels);
      const w=canvas.width, h=canvas.height, count=37, gap=w*.31/count;
      ctx.fillStyle=accent;
      for (let i=0; i<count; i++) {
        const bin = Math.floor(Math.pow(300,i/count));
        const height = Math.max(1,(levels[bin]/255)**1.5*h*.175);
        ctx.fillRect(w*.64+i*gap,h*.9-height,gap*.64,height);
      }
    }
    function cover() {
      if (disposed || !ctx) return;
      const w=canvas.clientWidth, h=canvas.clientHeight;
      visible=!!(w && h);
      if (!visible) {cancelAnimationFrame(raf);return;}
      const dpr=Math.min(window.devicePixelRatio || 1,2);
      canvas.width=back.width=Math.round(w*dpr);
      canvas.height=back.height=Math.round(h*dpr);
      accent=getComputedStyle(root).getPropertyValue('--os-accent').trim() || '#61f8e6';
      panorama(back,w,h,channel);
      visualMode();
    }
    function animate(now) {
      if (!playing || pending || lowMotion()) return;
      if (now-lastFrame>=33) {paint(true);lastFrame=now;}
      raf=requestAnimationFrame(animate);
    }
    function visualMode() {
      cancelAnimationFrame(raf);
      paint(playing && !pending);
      if (visible && playing && !pending && !lowMotion()) raf=requestAnimationFrame(animate);
    }
    function label(btn,value) {
      btn.title=value;
      btn.setAttribute('aria-label',value);
    }
    function progress(seconds) {
      const current=Math.max(0,Math.min(seconds,duration(channel)));
      seek.value=current;
      seek.style.setProperty('--pct',(100*current/duration(channel))+'%');
      if (shown!==Math.floor(current)) {
        shown=Math.floor(current);
        get('elapsed').textContent=clock(current);
        seek.setAttribute('aria-valuetext',clock(current)+' / '+clock(duration(channel)));
      }
    }
    function transport() {
      root.classList.toggle('is-playing', playing && !pending);
      get('state').textContent=pending?t('TUNING','STROJENIE'):playing?t('ON AIR','NA ŻYWO'):offset>0?t('PAUSED','PAUZA'):t('READY','GOTOWE');
      play.innerHTML=icon(playing?'pause':'play');
      label(play,playing?t('Pause','Pauza'):t('Play','Odtwórz'));
      tracks.forEach((b,i)=>{
        const current=i===channel;
        if(current) b.setAttribute('aria-current','true');
        else b.removeAttribute('aria-current');
        label(b,(current&&playing?t('Pause ','Wstrzymaj '):t('Play ','Odtwórz '))+songs[i].title);
      });
      visualMode();
      if (!disposed) publish();
    }
    function track() {
      get('title').textContent=songs[channel].title;
      get('bpm').textContent=songs[channel].bpm+' BPM';
      get('length').textContent=clock(duration(channel));
      seek.max=duration(channel).toFixed(1);
      shown=-1; progress(offset);
      cover(); transport();
    }
    function level(value) {
      gain=value;
      if (gain) audible=gain;
      volume.value=gain;
      volume.setAttribute('aria-valuetext',gain+'%');
      volume.title=gain+'%';
      volume.style.setProperty('--pct',gain+'%');
      label(mute,gain?t('Mute','Wycisz'):t('Unmute','Włącz dźwięk'));
      mute.innerHTML=icon(gain?'speaker':'mute');
      engine?.setVolume(gain/100);
      volumeSetting=gain;
      publish();
    }
    function position() {
      return !playing || pending ? offset : Math.min(duration(channel),Math.max(0,engine.ac.currentTime-origin));
    }
    function halt() {
      offset=position();
      ticket++;
      pending=playing=false;
      clearInterval(timer);
      engine?.retire();
      progress(offset); transport();
    }
    // AudioContext time is authoritative. Schedule through the next track boundary
    // without waiting for a visual frame or accumulating late notes after a stall.
    function schedule() {
      const now=engine.ac.currentTime;
      while (now >= origin+duration(channel)) {
        origin+=duration(channel); channel=rotate(channel+1); offset=0;
        track();
      }
      if (!cursor || now-cursor.at>.22) {
        const index=Math.max(0,Math.ceil((now-origin)/unit(channel)-1e-6));
        cursor={channel, index, at:origin+index*unit(channel)};
      }
      while (cursor.at < now+.18) {
        if (cursor.index===steps) {cursor.index=0;cursor.channel=rotate(cursor.channel+1);}
        const dt=unit(cursor.channel);
        if (cursor.at>=now-.01) engine.playStep(songs[cursor.channel],cursor.index,cursor.at,dt);
        cursor.index++;
        cursor.at+=dt;
      }
      progress(position());
    }
    async function run() {
      if (disposed || playing) return;
      if (offset >= duration(channel)-.05) offset=0;
      const id=++ticket;
      playing=pending=true;
      get('error').hidden=true;
      transport();
      try {
        if (!engine) {
          const AC=window.AudioContext||window.webkitAudioContext;
          if (!AC) throw new Error('Web Audio');
          engine=synth(new AC(),gain/100);
        }
        if (engine.ac.state!=='running') await engine.ac.resume();
        if (id!==ticket || disposed) return;
        engine.open();
        origin=engine.ac.currentTime+.035-offset;
        cursor=null; pending=false;
        schedule();
        timer=setInterval(schedule,35);
        transport();
      } catch {
        if (id!==ticket || disposed) return;
        stop();
        const error=get('error');
        error.textContent=t('Audio unavailable. Try playing again.','Brak dźwięku. Spróbuj włączyć utwór ponownie.');
        error.hidden=false;
      }
    }
    function change(next,autoplay) {
      resumeSeek=false;
      halt(); channel=rotate(next); offset=0;
      track();
      if (autoplay) run();
    }
    function toggle() {resumeSeek=false; if (playing) halt(); else run();}
    function stop() {
      resumeSeek=false;
      halt();
      engine?.close(); engine=null;
    }
    on(play,'click',toggle);
    label(get('prev'),t('Previous track','Poprzedni utwór'));
    label(get('next'),t('Next track','Następny utwór'));
    on(get('prev'),'click',()=>change(channel-1,playing));
    on(get('next'),'click',()=>change(channel+1,playing));
    on(mute,'click',()=>level(gain?0:audible));
    on(volume,'input',()=>level(Number(volume.value)));
    on(seek,'input',()=>{
      const seconds=Number(seek.value);
      if (playing) {resumeSeek=true;halt();}
      offset=Math.min(duration(channel),seconds);
      progress(offset);
    });
    on(seek,'change',()=>{
      if (resumeSeek) {resumeSeek=false;run();}
      else transport();
    });
    tracks.forEach((b,i)=>on(b,'click',()=>i===channel?toggle():change(i,true)));
    on(root,'keydown',e=>{
      if (e.altKey || e.ctrlKey || e.metaKey || e.target.tagName==='INPUT') return;
      if (e.key==='ArrowRight' || e.key==='ArrowLeft') {
        e.preventDefault(); e.stopPropagation();
        change(channel+(e.key==='ArrowRight'?1:-1),playing);
      }
    });
    on(document,'visibilitychange',()=>{if(document.hidden) stop();});
    on(document,'dk-theme-change',()=>{
      accent=getComputedStyle(root).getPropertyValue('--os-accent').trim() || '#61f8e6';
    });
    on(reduce,'change',visualMode);
    const size = window.ResizeObserver ? new ResizeObserver(cover) : null;
    if (size) size.observe(canvas);
    else on(window,'resize',cover);
    track(); level(gain);
    return {
      stop, toggle, level,
      state() {return {mounted:true, playing, pending, index:channel, volume:gain};},
      playTrack(i) {
        if (i===channel) {resumeSeek=false;run();}
        else change(i,true);
      },
      selectTrack(i) {if (i!==channel) change(i,playing);},
      unmount() {
        disposed=true;
        controller.abort();
        size?.disconnect();
        stop();
        root.remove();
      }
    };
  }
  // The desktop and the mini-player share this single transport. Selecting a
  // track or moving a volume slider alone never creates an AudioContext.
  let current=null, selection=0, volumeSetting=65;
  function publish() {document.dispatchEvent(new Event('dk-radio-change'));}
  const valid=i=>Number.isInteger(i) && i>=0 && i<songs.length;
  const playlist=Object.freeze(songs.map(({title,bpm},index)=>Object.freeze({title,bpm,index})));
  window.DKRadio={
    mount(node) {current?.unmount();current=player(node);publish();},
    unmount() {current?.unmount();current=null;selection=0;publish();},
    stop() {current?.stop();},
    get tracks() {return playlist;},
    get state() {
      const state=current?.state() ?? {mounted:false,playing:false,pending:false,index:selection,volume:volumeSetting};
      return {...playlist[state.index],...state};
    },
    playTrack(i) {
      if (!valid(i)) return false;
      if (!current) window.DKOS?.open('fm');
      if (!current) return false;
      current.playTrack(i); return true;
    },
    toggle() {
      if (current) current.toggle();
      else this.playTrack(selection);
    },
    selectTrack(i) {
      if (!valid(i)) return;
      if (current) current.selectTrack(i);
      else {selection=i;publish();}
    },
    setVolume(value) {
      if (!Number.isFinite(value)) return;
      const level=Math.round(Math.max(0,Math.min(100,value)));
      if (current) current.level(level);
      else {volumeSetting=level;publish();}
    }
  };
})();
