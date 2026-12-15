(() => {
  'use strict';
  const {c,t,run,hint,make,button,rand,rect,gradient,clamp}=FX;
  const eras=[
    [1898,t('Steam over the docks. The first train crosses the canal.','Para nad dokami. Pierwszy pociąg przekracza kanał.'),'#17131d','#b75d38','#ffc874','#a85f44','#6e4140'],
    [1986,t('A radio mast goes up. The tram still costs a single coin.','Wyrasta maszt radiowy. Bilet na tramwaj wciąż kosztuje jedną monetę.'),'#160f34','#bf3576','#ffce8b','#e76598','#633966'],
    [2026,t('The night shift begins. An air taxi follows the river.','Początek nocnej zmiany. Taksówka powietrzna leci wzdłuż rzeki.'),'#030d25','#176388','#fcee0a','#53ebff','#244e74'],
    [2088,t('A magnetic railway climbs above the clouds.','Magnetyczna kolej wznosi się ponad chmury.'),'#150935','#642eac','#6ef5ff','#fe82d9','#573e9e'],
    [2400,t('The last train is now a garden. The old clock still works.','Ostatni pociąg zamieniono w ogród. Stary zegar wciąż chodzi.'),'#05172a','#097777','#fbe59f','#75ffab','#295967']
  ];
  let era=2;
  button('←',()=>pick(era-1),t('Previous era','Poprzednia epoka'));
  const year=make('strong',''), bar=make('input','');
  bar.type='range';bar.min=0;bar.max=eras.length-1;bar.step=1;
  bar.setAttribute('aria-label',t('Year','Rok'));
  bar.oninput=()=>{pick(+bar.value);FX.draw();};
  button('→',()=>pick(era+1),t('Next era','Następna epoka'));
  function pick(index){
    era=(index+eras.length)%eras.length;bar.value=era;
    year.textContent=eras[era][0];bar.setAttribute('aria-valuetext',year.textContent);
    hint(eras[era][1]);
  }
  pick(era);
  let anchor=0;
  run({
    description:t('An ASCII city through five eras. Swipe or use arrows.','Miasto ASCII w pięciu epokach. Przesuń palcem lub użyj strzałek.'),
    fps:12,
    tap(x){anchor=x;},
    move(x,y,time,pressed){
      if(pressed&&Math.abs(x-anchor)>.14){pick(era+(x<anchor?1:-1));anchor=x;}
    },
    key(k){if(k==='ArrowLeft')pick(era-1);else if(['ArrowRight',' ','Enter'].includes(k))pick(era+1);else return false;return true;},
    draw(w,h,time){
      const [, ,dark,horizon,sun,accent,far]=eras[era];
      const unit=clamp(Math.min(w/104,h/61),5,12);
      const cols=clamp(Math.floor(w/unit),48,206),rows=clamp(Math.floor(h/(unit*1.72)),25,100);
      const cw=w/cols,ch=h/rows,size=Math.min(cw/.602,ch);
      const sea=Math.floor(rows*.8),mid=Math.floor(cols*.47);
      rect(0,0,w,h,gradient(0,sea*ch,dark,dark,horizon));
      rect(0,sea*ch,w,h-sea*ch,gradient(sea*ch,h-sea*ch,far,dark));
      const cells=Array.from({length:rows},()=>Array(cols).fill(' '));
      const ink=Array.from({length:rows},()=>Array(cols).fill(0));
      function print(x,y,s,color) {
        if(y<0||y>=rows)return;
        for(let i=0;i<s.length;i++)if(x+i>=0&&x+i<cols){cells[y][x+i]=s[i];ink[y][x+i]=color;}
      }
      const sky=sea*.34,rx=Math.min(cols*.15,rows*.32*ch/cw);
      for(let y=0;y<sea;y++) for(let x=0;x<cols;x++){
        const d=Math.hypot(x-cols*.73,(y-sky)*ch/cw);
        const seed=x+cols*y;
        if(d<rx)print(x,y,d>rx-1?'*':era===1&&y>sky&&y%2?'-':y>sky?'=':'#',sun);
        else if(rand(seed)<.025)print(x,y,rand(seed+Math.floor(time/2))<.2?'+':'.','#acc9e6');
      }
      // A low silhouette and two painted facades of increasingly close buildings.
      for(let l=0;l<3;l++) {
        let x=-1;
        for(let i=0;x<cols;i++){
          const seed=i+56*l+817*era,b=4+Math.floor(rand(seed)*6);
          const height=[.33,.47,.63,.79,.48][era]*(.26+rand(seed+22)*.81)*(1-l*.19);
          const top=sea-Math.max(3,Math.floor(height*sea));
          const edge=l===2?accent:l===1?far:'#27374c';
          const wall=l===2?'#071322':l===1?'#111a30':'#202641';
          const cap=x+Math.floor(b/2);
          if(era===0){
            print(cap,top-3,'[]',edge);print(cap,top-2,'[]',edge);
            if(i%2===0)for(let k=0;k<4;k++)print(cap-Math.floor(Math.sin(time+k)*1.5)-k,top-4-k,'.oO'[k%3],sun);
          }else if(era===4){
            for(let k=0;k<4;k++){
              const half=1+Math.floor(Math.sin(k*.8)*2);
              print(cap-half,top-4+k,'*'.repeat(half*2+1),k%2?accent:'#37b58d');
            }
          }else if(i%2===0){
            for(let j=1;j<=4;j++)print(cap,top-j,j===4?'+':'|',j===4?sun:edge);
          }
          print(x,top-1,'/'+(era===3?'^':'_').repeat(b-2)+'\\',edge);
          for(let y=top;y<sea;y++){
            print(x,y,'#'.repeat(b),wall);
            for(let col=0;col<b;col++){
              const led=rand(seed*91+col*13+y+Math.floor(time*.25));
              if(!col||col===b-1) print(x+col,y,'|',edge);
              else if(era===4&&rand(seed+col)>.65&&y-top<6)print(x+col,y,y%2?'v':':',accent);
              else if((y-top)%2===0&&col%2)print(x+col,y,['o','+','=',':','.'][era],led>.69?sun:edge);
            }
          }
          x+=b+(i%3===0?1:0);
        }
      }
      const top=Math.max(2,Math.floor(sea*.23));
      for(let y=top+5;y<sea;y++)print(mid-3,y,'|:| |:|',accent);
      ['   ^   ','  /|\\  ',' /___\\ ',' |/ \\| ',' |\\_/| ','[=====]'].forEach((s,i)=>print(mid-3,top+i,s,sun));
      print(mid,top+3,['/','|','\\','-'][Math.floor(time)%4],sun);
      if(era===4)print(mid-3,top+8,'\\v**v/',accent);
      const road=sea-3;
      for(let x=0;x<cols;x++) {
        print(x,road,'=',sun);print(x,road+1,x%8<4?'\\':'/',accent);
        print(x,road+2,x%8===0?'#':' ',accent);
      }
      const train=['[o]--[o]--[##]>','[=|=|=|=|=]','<___:___>','<=============]','[v*|*v|**]'][era];
      const tx=era===4?mid-5:Math.floor((time*(era+1)*3+cols*.3)%(cols+train.length))-train.length;
      print(tx,road-1,train,'#fff6dc');
      if(!era)print(tx+12,road-2,'uu',sun);
      const flying=['.==(____)==.','--+--','<--[=]>','<*>)-----','v  V   v'][era];
      print(cols-Math.floor((time*(era+2)*1.9+cols*.73)%(cols+12)),Math.max(1,top-1),flying,accent);
      for(let y=sea;y<rows;y++)for(let x=0;x<cols;x++){
        const ax=clamp(x+Math.round(Math.sin(time*1.7+x*.07+y*12)*2),0,cols-1);
        const source=Math.max(0,sea-1-(y-sea)*2);
        if(rand(x*y+Math.floor(time*2))>.31)print(x,y,y%3?'~':'-',ink[source][ax]||far);
      }
      c.textBaseline='middle';c.textAlign='left';c.font='bold '+size+'px "Courier New",monospace';
      // Group adjacent cells by color to avoid a separate draw call per character.
      for(let y=0;y<rows;y++){
        c.globalAlpha=y>=sea?.68-(y-sea)/(rows-sea)*.47:1;
        for(let x=0;x<cols;){
          let stop=x+1;
          while(stop<cols&&ink[y][x]===ink[y][stop])stop++;
          if(ink[y][x]){
            c.fillStyle=ink[y][x];
            c.fillText(cells[y].slice(x,stop).join(''),x*cw,(y+.5)*ch);
          }
          x=stop;
        }
      }
    }
  });
})();
