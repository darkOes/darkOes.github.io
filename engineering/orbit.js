// A perspective view of the four attention maps for the current token.
// Coordinates are rotated about the model, then divided by camera depth.
(function(root) {
  'use strict';
  function camera(yaw,pitch) {
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    return (x,y,z)=>{
      const u=x*cy+z*sy, v=z*cy-x*sy;
      const depth=y*sp+v*cp, scale=12/(12+depth);
      return {x:u*scale,y:(y*cp-v*sp)*scale,depth,scale};
    };
  }
  function geometry(states,yaw,pitch,width,height) {
    const project=camera(yaw,pitch), walls=[];
    const corners=[[-1.28,-1.34],[-1.28,1.34],[1.28,1.34],[1.28,-1.34]];
    for(let i=0;i<4;i++) {
      const weights=states[i+1].attention;
      const cols=Math.ceil(Math.sqrt(weights.length)), rows=Math.ceil(weights.length/cols);
      const at=(y,z)=>project((i-1.5)*2.65,y,z);
      const dots=Array.from(weights,(weight,j)=>{
        const row=Math.floor(j/cols), count=Math.min(cols,weights.length-row*cols);
        const y=(row-(rows-1)/2)*2.28/rows, z=(j%cols-(count-1)/2)*2.38/cols;
        return {...at(y,z),weight,j};
      });
      const lead=dots.reduce((a,b)=>a.weight>=b.weight?a:b);
      walls.push({index:i+1,dots,lead,mid:at(0,0),vertices:corners.map(([y,z])=>at(y,z))});
    }
    const bounds=walls.flatMap(w=>w.vertices);
    const xs=bounds.map(p=>p.x), ys=bounds.map(p=>p.y);
    const left=Math.min(...xs),top=Math.min(...ys), w=Math.max(...xs)-left,h=Math.max(...ys)-top;
    const k=Math.min((width-30)/w,(height-28)/h);
    for(const wall of walls) {
      for(const p of [...wall.vertices,...wall.dots,wall.mid]) {
        p.x=width/2+(p.x-left-w/2)*k;
        p.y=height/2+(p.y-top-h/2)*k;
      }
    }
    return walls;
  }
  function mount(canvas,select,reduce) {
    const ctx=canvas.getContext('2d');
    if(!ctx)return ()=>{};
    const $=id=>document.getElementById(id);
    let yaw=.56,pitch=.36,focus=4,states=null,walls=[],drag,frame,started;
    let width=0,height=0;
    function dot(x,y,r,color) {
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
    function line(a,b,color,size=1) {
      ctx.strokeStyle=color;ctx.lineWidth=size;ctx.beginPath();ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    function draw(progress=1) {
      ctx.clearRect(0,0,width,height);
      if(!walls.length)return;
      const cyan='#50e8ff', yellow='#fcee0a';
      // Transparent surfaces and attenuated links, drawn from back to front.
      const sorted=walls.slice().sort((a,b)=>b.mid.depth-a.mid.depth);
      for(const w of sorted) {
        const {vertices:v,lead,dots,index}=w;
        const hot=index===focus, dim=index>focus;
        if(index>1)for(let k=0;k<4;k++)line(walls[index-2].vertices[k],v[k],'#37587580');
        ctx.beginPath();v.forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();
        const gradient=ctx.createLinearGradient(v[0].x,v[0].y,v[2].x,v[2].y);
        gradient.addColorStop(0,hot?'#ecee173f':'#1690be46');
        gradient.addColorStop(1,'#0e203c4a');
        ctx.fillStyle=gradient;ctx.fill();ctx.lineWidth=hot?1.8:1;
        ctx.strokeStyle=hot?yellow:dim?'#345367':'#4488a1';ctx.stroke();
        for(const item of dots){
          if(item!==lead)line(lead,item,'#5fc9ec26');
          const r=Math.max(1,Math.min(11,width/75)*Math.sqrt(item.weight)*item.scale+1);
          dot(item.x,item.y,r,dim?'#417a92':item===lead?'#ff8baf':cyan);
        }
      }
      for(let j=1;j<4;j++) {
        const a=walls[j-1].lead, b=walls[j].lead;
        line(a,b,j<focus?'#ff719f':'#6d536c',1.8);
        if(focus===j+1&&progress<1){
          const x=a.x+(b.x-a.x)*progress,y=a.y+(b.y-a.y)*progress;
          dot(x,y,9,'#fcee0a44');dot(x,y,3,'#fff');
        }
      }
      for(const w of sorted) {
        const p=w.lead,hot=w.index===focus;
        const radius=Math.min(11,Math.max(5,width/75))*p.scale;
        dot(p.x,p.y,radius+4,hot?'#fff46b48':'#ff699535');
        dot(p.x,p.y,radius,hot?yellow:'#ff83a6');
        dot(p.x,p.y,radius*.42,'#080d1a');
      }
    }
    function rebuild(animate=false){
      cancelAnimationFrame(frame);
      width=canvas.clientWidth;height=canvas.clientHeight;
      if(width<32||height<32)return;
      const ratio=Math.min(2,window.devicePixelRatio||1);
      const px=Math.round(width*ratio),py=Math.round(height*ratio);
      if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py;}
      ctx.setTransform(ratio,0,0,ratio,0,0);
      walls=states?.length===5?geometry(states,yaw,pitch,width,height):[];
      if(!animate||focus<2||reduce()||document.hidden||!walls.length){draw();return;}
      started=performance.now();
      const pulse=now=>{
        const progress=Math.max(0,Math.min(1,(now-started)/850));
        draw(progress);
        if(progress<1&&!reduce())frame=requestAnimationFrame(pulse);
      };
      pulse(started);
    }
    function rotate(dx,dy) {
      yaw=Math.min(1.02,Math.max(-1.02,yaw+dx));
      pitch=Math.min(.85,Math.max(-.85,pitch+dy));
      rebuild();
    }
    $('spinLeft').onclick=()=>rotate(-.18,0);
    $('spinRight').onclick=()=>rotate(.18,0);
    $('centerView').onclick=()=>{yaw=.56;pitch=.36;rebuild();};
    canvas.onkeydown=e=>{
      const delta={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]};
      if(Object.hasOwn(delta,e.key)){e.preventDefault();rotate(...delta[e.key]);}
    };
    canvas.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      canvas.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,id:e.pointerId,distance:0};
    };
    canvas.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      drag.x=e.clientX;drag.y=e.clientY;drag.distance+=Math.hypot(dx,dy);
      rotate(dx/145,-dy/150);
    };
    canvas.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      if(drag.distance<5&&walls.length) {
        const r=canvas.getBoundingClientRect();
        const dist=p=>Math.hypot(p.x+r.left-e.clientX,p.y+r.top-e.clientY);
        const nearest=walls.map(w=>({i:w.index,d:Math.min(dist(w.mid),...w.dots.map(dist))})).sort((a,b)=>a.d-b.d)[0];
        if(nearest.d<Math.max(30,width/9))select(nearest.i);
      }
      drag=null;
    };
    canvas.onlostpointercapture=()=>{drag=null;};
    if('ResizeObserver' in window)new ResizeObserver(()=>rebuild()).observe(canvas);
    else window.addEventListener('resize',()=>rebuild());
    return (data,index)=>{
      const animate=focus!==index&&states===data;
      focus=index;states=data;rebuild(animate);
    };
  }
  const api={camera,geometry,mount};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.EngineeringOrbit=api;
})(typeof self!=='undefined'?self:this);
