// Original miniature posters for the OS gallery. All drawings share a safe
// central 220 × 120 area. Motion is optional, all static frames are complete.
(() => {
  'use strict';
  let serial = 0;
  const dark='#070d1d', snow='#ecfbff', cyan='#58f4ff', pink='#ff5189', gold='#ffdb75', mint='#68ffd6';
  const point=(x,y)=>Math.round(x*10)/10+' '+Math.round(y*10)/10;
  const path=(d,fill='none',stroke='none',w=1,opacity=1)=>
    '<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" opacity="'+opacity+'"/>';
  const line=(d,stroke,w=1,opacity=1)=>path(d,'none',stroke,w,opacity);
  const box=(x,y,w,h,fill,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
  const dot=(x,y,r,fill,stroke='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
  const text=(x,y,label,size,ink,extra='')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Consolas,monospace" font-size="'+size+'" font-weight="700" fill="'+ink+'" '+extra+'>'+label+'</text>';
  const star=(x,y,r,col)=>path('M'+point(x,y-r)+'l'+point(r*.22,r*.78)+pointWithSpace(r*.58,r*.22)+
    pointWithSpace(-r*.58,r*.22)+pointWithSpace(-r*.22,r*.78)+pointWithSpace(-r*.22,-r*.78)+
    pointWithSpace(-r*.58,-r*.22)+pointWithSpace(r*.58,-r*.22)+'Z',col);
  const pointWithSpace=(x,y)=>' '+point(x,y);
  const layer=(name,body)=>'<g class="pa-motion pa-'+name+'">'+body+'</g>';
  function draw(id) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 320 120');
    svg.setAttribute('preserveAspectRatio','xMidYMid slice');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('focusable','false');
    svg.setAttribute('stroke-linejoin','round');
    svg.setAttribute('stroke-linecap','round');
    const prefix='dkpa-'+(++serial)+'-';
    let defs='',art='',count=0,seed=203;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function gradient(a,b,radial=false){
      const key=prefix+count++, kind=radial?'radialGradient':'linearGradient';
      defs+='<'+kind+' id="'+key+'"'+(radial?'':' x1="0" y1="0" x2="0" y2="1"')+'>'+
        '<stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'" stop-opacity="'+(radial?0:1)+'"/></'+kind+'>';
      return 'url(#'+key+')';
    }
    const halo=(x,y,r,color,opacity=.55)=>'<g opacity="'+opacity+'">'+dot(x,y,r,gradient(color,color,true))+'</g>';
    function night(horizon,glow,stars=true) {
      art+=box(0,0,320,120,gradient('#06091b',horizon))+halo(161,90,145,glow,.34);
      let dots='';
      if(stars)for(let i=0;i<74;i++) dots+='M'+point(random()*320,random()*100)+'h'+(i%5?'.6':'1.4');
      else{
        for(let x=0;x<=320;x+=16)dots+='M'+x+' 0v120';
        for(let y=4;y<120;y+=16)dots+='M0 '+y+'h320';
      }
      art+=line(dots,stars?'#c3d6fd':glow,stars?1:.6,stars?.63:.22);
    }
    function city(colors,low=0,bleed=0){
      for(let layer=0;layer<2;layer++){
        let shape='',windows=['','',''];
        for(let x=-bleed;x<320+bleed;){
          const w=7+Math.floor(random()*18);
          const y=Math.min(117,Math.round(89+low+layer*11-random()*22+18*(1-Math.abs(x-160)/160)));
          shape+='M'+x+' 121V'+y+'h'+w+'V121Z';
          if(random()>.54)shape+='M'+(x+3)+' '+y+'v-8h1v8Z';
          for(let row=y+4;row<120;row+=5)for(let u=x+2;u<x+w-3;u+=5){
            if(random()>.57)windows[(u+row)%3]+='M'+u+' '+row+'h2';
          }
          x+=w+1;
        }
        if(bleed) art+='<g class="pa-motion pa-'+(layer?'near':'far')+'">';
        art+=path(shape,layer?'#050919':'#16172f');
        windows.forEach((s,i)=>{if(s)art+=line(s,colors[i],1,layer?.76:.5);});
        if(bleed)art+='</g>';
      }
    }
    function burst(x,y,r,ink){
      let sparks='',tips='';
      for(let i=0;i<22;i++){
        const a=i*Math.PI/11, sn=Math.sin(a), cs=Math.cos(a), len=r*(.72+random()*.27);
        const p=f=>point(x+sn*len*f,y+cs*len*f+f*f*4);
        sparks+='M'+p(.18)+'Q'+p(.58)+' '+p(.8);
        tips+='M'+p(.95)+'l'+point(sn*1.6,cs*1.6);
      }
      art+=halo(x,y,r*1.13,ink,.43)+line(sparks,ink,1.3)+line(tips,snow,1.4)+star(x,y,5,snow);
    }
    switch(id){
      case 'lab':{
        night('#071c28','#1e9dcb',false);
        art+=line('M0 13H46L62 21 80 46 99 61 125 82H159L207 88 224 96 320 98',cyan,1.4,.74)+
          line('M0 23H32L63 43 86 37 128 69H178L215 71 244 60 275 67 320 42',pink,1.5,.9)+
          halo(160,68,71,'#19d8eb')+
          path('M147 19H173V44L198 85Q205 98 188 99H132Q115 98 122 85L147 44Z','#0a1a34',cyan,2.4)+
          path('M141 63Q151 57 162 62T179 63L194 88Q197 94 189 94H131Q123 94 126 88Z',gradient('#70ffde','#216fc0'))+
          line('M140 18H180M150 25H170M146 48H155M141 55H148',snow,2.5)+
          line('M132 83L138 73M132 90H159',snow,2,.8)+
          text(160,84,'AI',18,'#032037');
        for(const [x,y,c] of [[160,50,mint],[165,33,pink],[151,10,cyan],[170,5,gold],[94,51,pink],[228,34,mint]])
          art+=box(x,y,5,5,c);
        art+=star(201,42,6,gold)+star(117,24,4,cyan);
        break;
      }
      case 'flight':{
        night('#55235d','#c34193');
        art+=halo(192,45,79,'#ffb472')+dot(192,45,35,gradient('#fff4bb','#ff7583'))+
          line('M152 48H230M155 56H227M159 64H226M165 72H219','#802b64',2,.74)+
          star(79,24,4,snow)+star(252,37,5,gold);
        city([cyan,pink,gold],-12,80);
        // The wing lights, cockpit, engines and contrails bank together.
        const airframe='M227 53Q209 43 179 44L137 14H122L141 45 116 47 101 34H89L98 53 89 72H101L116 59 141 61 122 92H137L179 62Q209 63 227 53Z';
        const wake=layer('wake',line('M-80 46H102M-80 60H102',pink,3)+line('M-80 53H115',cyan,1.8)+
          line('M62 46H102M62 60H102',snow,1.1));
        art+=layer('plane','<g transform="rotate(-14 160 53)">'+wake+halo(124,53,43,'#19ceff',.46)+
          path(airframe,dark,dark,5)+path(airframe,gradient('#e1ffff','#5aa3fc'),cyan,1.7)+
          path('M141 45 122 14 164 44ZM141 61 122 92 162 62Z','#2852a7')+
          path('M98 53 114 48 178 47 200 50 219 53 200 56 178 59 114 58Z',snow)+
          path('M177 53 185 48Q201 48 209 53 201 58 185 58Z','#07204b')+
          line('M189 49 186 53 189 57M197 50 202 52',cyan,1.4)+
          line('M123 15H136M123 91H136',pink,2.4)+
          path('M103 53 131 51 142 53 131 55Z','#3563d5')+
          line('M99 46H112M99 60H112',dark,4.4)+line('M96 46H106M96 60H106',pink,2.5)+'</g>');
        let front='';
        for(let n=0;n<11;n++){
          const x=n*45-43, y=n%3===0?94:104, color=n%2?pink:cyan;
          front+=box(x,y,36,32,'#050818')+line('M'+x+' '+y+'h36',color,1.5,.82)+
            line('M'+(x+6)+' '+(y+6)+'h8m7 0h8m-23 6h8m7 0h8',color,1,.6);
        }
        art+=layer('roof',front);
        break;
      }
      case 'newyear':{
        night('#271044','#a72f7a');
        burst(91,44,32,pink);burst(232,31,31,cyan);burst(217,70,23,gold);burst(38,28,21,gold);
        art+=halo(160,56,70,pink)+dot(160,55,43,'#0e1229',pink,2)+dot(160,55,39,'none','#85477b',1);
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6, p=r=>point(160+r*Math.sin(a),55-r*Math.cos(a));
          art+=line('M'+p(i%3?32:29)+'L'+p(35),i%3?'#98acdf':gold,2.6);
        }
        art+=line('M157 30 160 55 160 21',snow,2.7)+line('M160 55 145 33',pink,1.8)+dot(160,55,4,gold)+
          text(160,78,'00:00',12,gold);
        city([gold,pink,cyan],9);
        break;
      }
      case '0203':{
        night('#291524','#e96736');
        art+=halo(160,61,82,'#e7651e')+dot(160,61,49,'#170f19','#e36a1c',3)+
          dot(160,61,44,'none',gold,1)+line('M0 64H320M160 0V120','#fe952e',.8,.4);
        for(const s of [-1,1]){
          const x=160+s*82;
          art+=path('M'+(x-12)+' 120l7-63h10l7 63Z','#130e21','#774031',2)+
            line('M'+x+' 60V16m-11 20h22m-19-9h16m-23 19h30','#ef8a49',1.8)+dot(x,15,2.3,gold);
        }
        art+=box(98,39,124,44,'#130d15',3);
        for(const [i,digit] of [63,91,63,79].entries()){
          const x=[106,129,171,194][i];
          for(let k=0;k<7;k++){
            const st=['M2 0H15','M17 2V13','M17 17V28','M15 30H2','M0 28V17','M0 13V2','M2 15H15'][k];
            art+='<g transform="translate('+x+' 46)">'+line(st,digit&(1<<k)?'#ffb85b':'#472218',3.3)+'</g>';
          }
        }
        art+=box(157,52,5,5,gold)+box(157,66,5,5,gold);
        city(['#b84d2e',gold,'#fc6842'],12);
        break;
      }
      case 'silent':{
        night('#08294b','#47e7fa');
        art+=halo(155,59,93,'#5d85ee')+dot(157,57,43,gradient('#fcfcfc','#8ae7fa'))+
          path('M0 63 48 32 118 92 144 72 188 88 262 34 320 65V121H0Z','#3c598e')+
          path('M0 87 45 67 72 81 110 58 186 98 232 59 253 77 320 46V121H0Z','#162b54')+
          path('M0 91Q78 116 156 92T320 93V121H0Z','#94d5e7');
        for(const x of [10,23,61,87,104,197,225,249,278,305]){
          const h=21+random()*30;
          art+=path('M'+x+' '+(102-h)+'l-12 '+h+'h24Z','#061637');
        }
        art+=path('M159 28 142 54H150L131 75H142L122 97H197L177 75H188L169 54H176Z','#05304a',mint,1.7)+
          line('M144 51Q159 59 172 49M137 69Q155 82 182 67M129 91Q154 103 188 87',snow,2)+
          star(159,26,12,gold)+star(159,26,6,snow);
        for(const [x,y]of [[159,46],[150,62],[169,65],[145,82],[160,89],[175,80]])art+=dot(x,y,2.3,gold);
        for(let i=0;i<35;i++)art+=dot(Math.round(random()*320),Math.round(119*random()),i%4?.9:1.55,snow);
        break;
      }
      case 'ghost':{
        night('#251440','#9c56ff',false);
        const word=document.documentElement?.lang==='pl'?'Witaj!':'Hello!';
        const typing=[...word].map((letter,i)=>'<g class="pa-motion pa-key pa-key'+i+'">'+text(141+10*i,104,letter,16,snow)+'</g>').join('');
        art+=halo(159,53,79,'#8268ff')+
          line('M76 45h28m-21 7h15m-38 21h49M216 48h41m-41 27h31m-21 8h13','#6dbacc',2,.68)+
          text(82,34,'>_',15,cyan)+text(239,65,'0101',12,pink)+
          layer('float','<g transform="translate(0 -14)">'+
          path('M128 94V42H135V32H145V25H172V32H184V42H192V94H179V87H171V81H163V91H153V83H143V94Z',gradient('#fdedff','#a37dff'),'#e5e3ff',2.2)+
          path('M134 77H141V66H148V74H154V86H153V83H143V94H128V82H134Z','#7762ce')+
          layer('eyes',box(142,46,9,16,'#111235')+box(168,46,9,16,'#111235')+box(144,48,4,6,cyan)+box(170,48,4,6,cyan))+
          box(134,65,10,4,pink)+box(176,65,10,4,pink)+line('M154 64V68H164V64','#22234b',2.6)+'</g>')+
          star(111,38,7,gold)+star(213,24,6,mint)+star(207,72,5,snow)+
          box(101,85,118,28,'#774dae',5)+box(102,86,116,26,'#0e1228',4)+
          line('M114 94 120 99 114 104',mint,2.1)+typing+layer('caret',box(198,92,3,14,mint));
        break;
      }
      case 'moon':{
        night('#101936','#3654ad');
        const mid=prefix+'disc';
        defs+='<clipPath id="'+mid+'"><circle cx="160" cy="59" r="44"/></clipPath>';
        art+=halo(160,59,80,'#ebc780')+dot(160,59,45,'#473952',gold,1.4)+
          '<g clip-path="url(#'+mid+')">';
        for(let y=12;y<112;y+=7){
          let row='';
          for(let x=112;x<=208;x+=5){
            const crater=Math.hypot(x-146,y-42)<11||Math.hypot(x-175,y-65)<15||Math.hypot(x-144,y-82)<7;
            const rank=Math.min(9,Math.max(0,Math.floor(8-(x-135)*.066-(crater?3.8:0)+random()*2)));
            row+='.:+=ox%#@@'[rank];
          }
          art+=text(160,y,row,8,'#ffe7a7','textLength="102" lengthAdjust="spacingAndGlyphs"');
        }
        art+='</g>'+line('M120 59Q57 88 84 94C126 104 272 36 231 31Q218 30 200 36',cyan,1.25)+
          dot(218,53,4,snow)+star(93,39,6,gold)+star(230,85,5,snow);
        break;
      }
      case 'playground':{
        night('#102332','#176387',false);
        const road='M-10 89C26 89 73 97 99 62S152 21 178 56 223 97 252 63 289 23 330 34';
        art+=line(road,'#408693',37)+line(road,'#131f32',33)+
          '<g stroke-dasharray="7 7">'+line(road,'#9cc7d1',1.8)+'</g>'+
          line('M108 90 114 87M116 95 120 90M129 91 134 99M146 87 152 94','#46ad87',2)+
          path('M159 31 228 15 199 71Z','#226456','none',1,.53)+
          line('M163 34 228 15M165 39 220 50M165 37 215 31',mint,1.3)+
          '<g transform="translate(152 36) rotate(22)">'+
          box(-19,-11,38,22,gold,6)+box(-9,-9,20,18,'#0a1a31',4)+
          box(-6,-8,11,16,'#e57538',2)+box(15,-9,4,5,snow)+box(15,4,4,5,snow)+
          line('M-16 -5h-15m10 5h-22m27 5h-18',pink,1.75)+'</g>'+
          line('M74 24 83 21 79 31M81 22 70 34',mint,2.5);
        for(const [x,y] of [[169,92],[191,104],[206,98],[231,31],[247,18]])
          art+=path('M'+x+' '+y+'l14-6-6 13-1-6Z',mint);
        for(const [x,y,col]of [[101,61,pink],[229,82,cyan]])art+=dot(x,y,7,dark,col,2)+dot(x,y,2,col);
        break;
      }
      case 'arena':{
        night('#19122d','#7432ac',false);
        const shield='M160 13 193 28V55Q193 84 160 103 127 84 127 55V28Z';
        art+=halo(84,39,88,'#f52866',.45)+halo(234,71,101,'#11c1cb',.44)+
          line('M0 22H37L55 40H135M0 33H32L54 55H86',pink,1,.48)+
          line('M0 95H45L62 78H138M187 58H266L292 32H320M215 79H259L281 101H320',mint,1.3,.55)+
          path('M58 25H96V50H83L74 57V50H58Z','#331331',pink,2)+
          line('M72 32 82 43M82 32 72 43',pink,2.6)+
          path('M58 65H96V90H80L71 97V90H58Z','#0c233b',mint,2)+
          dot(69,78,2,mint)+dot(77,78,2,mint)+dot(85,78,2,mint)+
          line('M97 39H132',pink,1.5)+line('M96 78H146M177 58H227',mint,1.5)+
          layer('halt',path('M110 33 116 39 110 45 104 39Z',pink)+dot(110,39,1.8,snow))+
          layer('pass',dot(111,78,5,mint)+dot(111,78,2,snow))+
          layer('guard',path(shield,'#0c1934',dark,7)+path(shield,gradient('#205876','#151b43'),cyan,2.4)+
            path('M160 20 186 32V55Q186 79 160 95Z','#0c1d32')+
            path('M163 32 144 61H158L154 81 177 49H163Z',gold,dark,1.4))+
          layer('answer',dot(207,58,5,cyan)+dot(207,58,2,snow))+
          path('M222 40H262V72H253V81L242 72H222Z','#0a2931',mint,2)+
          layer('ok',line('M232 56 239 63 252 49',mint,3.4))+
          line('M120 32V46',pink,2.6);
        break;
      }
      case 'ice':{
        night('#092541','#185ff2');
        art+=halo(160,63,100,'#3ac0fa')+
          path('M0 120 72 43 107 84 127 31 160 120Z','#132b58')+
          path('M320 120 254 26 233 79 202 38 160 120Z','#183572')+
          path('M72 43 107 84 81 72 57 112Z','#55bcdc')+
          path('M254 26 233 79 262 66 284 99Z','#2f7bbc')+
          path('M160 9 205 35 196 87 160 111 124 87 115 35Z',gradient('#70f6fc','#17378b'),cyan,2)+
          path('M160 9 144 36 115 35ZM205 35L177 36 160 9Z',snow)+
          path('M115 35 144 36 160 111 124 87Z','#1f72ce')+
          path('M205 35 177 36 160 111 196 87Z','#623dbd')+
          path('M124 87 143 79 160 111 177 79 196 87 160 111Z','#77d8ff')+
          line('M145 58V46A15 15 0 0 1 175 46V58',dark,8)+
          line('M145 58V46A15 15 0 0 1 175 46V58',snow,4)+
          box(132,53,56,28,dark,5);
        for(let i=0;i<5;i++)art+=dot(140+i*10,67,2.7,i===4?gold:cyan);
        art+=star(104,35,7,snow)+star(214,79,6,cyan)+star(226,41,4,snow);
        break;
      }
      case 'scanner':{
        night('#062732','#128675',false);
        art+=halo(180,52,95,'#2baea0')+
          box(51,37,219,43,'#07131d',6)+box(51,37,219,8,'#315670',3)+
          dot(60,41,1.5,pink)+dot(66,41,1.5,gold)+dot(72,41,1.5,mint)+
          text(105,67,'https://',15,mint)+text(241,67,'/id',14,'#738eae')+
          line('M104 27H85V33M260 28H275V39M82 89V96H109M263 95H277V86',mint,2)+
          line('M202 77 226 102',dark,16)+line('M202 77 226 102',mint,10)+
          dot(178,53,36,'#071c27',dark,7)+dot(178,53,35,'#0b2f36',mint,3)+
          path('M178 30 157 68H199Z',gold)+line('M178 42V53',dark,4)+dot(178,61,2.3,dark)+
          line('M133 73H208',mint,1.5)+line('M154 39Q161 28 172 27',snow,2,.75);
        break;
      }
      case 'neural':{
        night('#141533','#4c37ab',false);
        const layers=[[81,3,mint],[133,5,cyan],[187,4,'#c38bff'],[239,2,pink]];
        const active=[1,3,1,0];
        const node=(l,i)=>[layers[l][0],60+(i-(layers[l][1]-1)*.5)*22];
        let wire='',hot='';
        layers.forEach(([,n],l)=>{
          for(let i=0;i<n;i++)if(l>0)for(let k=0;k<layers[l-1][1];k++){
            const edge='M'+point(...node(l-1,k))+'L'+point(...node(l,i));
            if(k===active[l-1]&&i===active[l])hot+=edge;else wire+=edge;
          }
        });
        art+=line(wire,'#7793d9',1,.53)+line(hot,gold,7,.2)+line(hot,gold,2.35);
        layers.forEach(([,n,c],l)=>{
          for(let i=0;i<n;i++){
            const [x,y]=node(l,i), lit=i===active[l], color=lit?gold:c;
            if(lit)art+=halo(x,y,21,gold,.4);
            art+=dot(x,y,lit?8:6,dark,color,1.8)+dot(x,y,lit?4.7:2.6,color);
          }
        });
        break;
      }
      case 'breach':{
        night('#12252a','#5f6c19',false);
        const code=['7A','1C','FF','55','E9','BD','55','E9','1C','7A','BD','FF','BD','7A','E9','1C','FF','55','E9','55','BD','FF','7A','1C'];
        const chosen=[1,13,16,22,20],frame='M88 8H67V30M67 90V112H88M231 112H253V90M253 30V8H231';
        art+=line(frame,gold,2)+box(74,11,172,98,'#0b171b')+
          line('M117 25V72H203V96H146',gold,3);
        for(let k=0;k<24;k++){
          const x=88.5+(k%6)*28.6,y=24+Math.floor(k/6)*24;
          const sel=chosen.includes(k);
          art+=box(x-11.5,y-9,23,18,sel?(k===20?cyan:gold):'#12272c',2)+
            text(x,y+4,code[k],12,sel?dark:'#7ec9c5');
        }
        break;
      }
      case 'logs':{
        night('#16132a','#7f4646');
        art+=halo(161,60,92,'#ffb14d',.29)+
          path('M80 28Q120 17 160 36Q200 17 240 28V102Q200 90 160 108Q120 90 80 102Z','#33283e',gold,2)+
          path('M88 18Q128 12 160 29V101Q128 84 88 90Z',gradient('#fff3cb','#edba77'))+
          path('M232 18Q192 12 160 29V101Q192 84 232 90Z',gradient('#fffbd4','#d99352'))+
          line('M160 29V100','#b27b51',2)+
          path('M201 17H214V46L208 40 201 46Z','#ce3566')+
          line('M100 32Q126 29 147 40M100 42Q126 39 147 50M100 52Q126 49 136 55M100 77Q116 76 129 78','#805743',2.2)+
          line('M174 43 181 34 188 39M175 57Q188 50 217 50M173 69L181 75 188 63 199 69 207 59 218 63','#995140',2.3)+
          path('M115 81 158 42 167 51 124 90 110 95Z','#152b46')+
          line('M122 82 159 48',mint,3.3)+path('M124 90 110 95 115 81Z','#317c9e')+
          star(62,52,6,gold)+star(255,73,4,cyan);
        break;
      }
      default:night('#111831','#284971',false);art+=text(160,68,'0+2=1',24,cyan);
    }
    svg.innerHTML='<defs>'+defs+'</defs>'+art;
    return svg;
  }
  window.DKProjectArt=draw;
})();
