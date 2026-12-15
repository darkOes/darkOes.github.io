// Signal Relay · deterministic optics and board generation. No DOM dependencies.
(function(root) {
  'use strict';
  const dx=[0,1,0,-1],dy=[-1,0,1,0];
  const coordinate=(x,y)=>String.fromCharCode(65+x)+(y+1);
  function random(key) {
    let n=2166136261;
    for(const c of key)n=Math.imul(n^c.charCodeAt(0),16777619);
    return limit=>{
      n=(Math.imul(n,1664525)+1013904223)>>>0;
      return Math.floor((n/4294967296)*limit);
    };
  }
  function shuffle(items,pick) {
    for(let i=items.length-1;i>0;i--){
      const j=pick(i+1);
      [items[i],items[j]]=[items[j],items[i]];
    }
    return items;
  }
  // Directions run clockwise from north. A slash exchanges N/E and S/W.
  // A backslash exchanges N/W and S/E. Every cell transition is a replay frame.
  function trace(board,mask) {
    const {size,start,end,lamps,cells}=board;
    let x=-1,y=start,d=1,lit=0;
    const visited=new Set(), frames=[{x,y,d,lit,kind:'source'}];
    for(;;) {
      x+=dx[d];y+=dy[d];
      const f={x,y,d,lit,kind:'pass'};
      frames.push(f);
      if(x<0||y<0||x>=size||y>=size) {
        f.kind=x===size&&y===end?(lit===lamps.length?'arrived':'dark'):'edge';
        break;
      }
      const code=4*(y*size+x)+d;
      if(visited.has(code)){f.kind='loop';break;}
      visited.add(code);
      const cell=cells[y*size+x];
      if(cell.wall){f.kind='wall';break;}
      if(cell.number) {
        if(cell.number!==lit+1){f.kind='order';f.number=cell.number;break;}
        f.kind='lamp';f.lit=++lit;
      }
      if(cell.mirror!==undefined) {
        f.kind='mirror';f.mirror=cell.mirror;
        d^=(mask>>f.mirror)&1?3:1;
        f.d=d;
      }
    }
    return frames;
  }
  const won=frames=>frames.at(-1).kind==='arrived';
  function run(board,mask) {
    const frames=trace(board,mask);
    let at=-1;
    // Keep ALL winning arrangements compatible with turns taken so far.
    // The first empty intersection pinpoints the earliest irreversible turn,
    // even on boards with multiple solutions or unused mirrors.
    if(!won(frames)){
      let choices=board.solutions;
      for(let i=0;i<frames.length;i++) {
        const turn=frames[i].mirror;
        if(turn===undefined)continue;
        choices=choices.filter(candidate=>!((candidate^mask)&(1<<turn)));
        if(!choices.length){at=i;break;}
      }
    }
    return {mask,frames,at,success:won(frames)};
  }
  // [width, corner cells, numbered cells, extra mirrors, obstacles, crossed mirrors]
  const chapters=[
    [5,[[2,3],[2,1]],[[2,2]],0,3,[0]],
    [5,[[1,1],[1,3],[3,3],[3,0]],[[1,2],[3,2]],1,3,[0,2]],
    [6,[[4,4],[4,2],[1,2],[1,0]],[[2,4],[4,3],[1,1]],3,4,[0,1,3]],
    [6,[[4,1],[4,4],[1,4],[1,2],[5,2],[5,5]],[[2,1],[3,4],[2,2],[5,4]],3,3,[1,2,3,5]],
    [6,[[2,3],[2,0],[0,0],[0,5],[4,5],[4,1],[5,1],[5,4]],[[2,2],[0,1],[3,5],[4,3]],3,3,[0,2,3,5,7]]
  ];
  function daily(pick) {
    const n=6,coordinates=[0,1,2,3,4,5];
    const turns=[],lamps=[];
    let y=pick(n);
    const columns=shuffle(coordinates.slice(),pick).slice(0,4).sort((a,b)=>a-b);
    for(const x of columns) {
      const destinations=coordinates.filter(j=>Math.abs(j-y)>=2);
      const to=destinations[pick(destinations.length)];
      turns.push([x,y],[x,to]);
      lamps.push([x,Math.min(y,to)+1+pick(Math.abs(y-to)-1)]);
      y=to;
    }
    return [n,turns,lamps,3,3,shuffle(turns.map((_,i)=>i),pick).slice(0,4+pick(3))];
  }
  function board(key) {
    const pick=random('relay-1/'+key);
    const [size,path,lamps,spare,walls,errors]=Number.isInteger(key)?chapters[key]:daily(pick);
    const start=path[0][1], end=path.at(-1)[1];
    const cells=Array.from({length:size*size},(_,i)=>({x:i%size,y:Math.floor(i/size)}));
    const at=(x,y)=>cells[y*size+x];
    const points=[[-1,start],...path,[size,end]], route=new Set();
    const dir=([a,b],[x,y])=>x>a?1:x<a?3:y>b?2:0;
    for(let i=1;i<points.length;i++){
      let [x,y]=points[i-1];
      const [u,v]=points[i], d=dir(points[i-1],points[i]);
      while(x!==u||y!==v) {
        x+=dx[d];y+=dy[d];
        if(x<size)route.add(at(x,y));
      }
      if(i<points.length-1) {
        const slash=(d^dir(points[i],points[i+1]))===3;
        at(u,v).bit=Number(slash!==errors.includes(i-1));
      }
    }
    lamps.forEach(([x,y],i)=>{at(x,y).number=i+1;});
    const free=shuffle(cells.filter(c=>!route.has(c)),pick);
    for(const c of free.splice(0,spare))c.bit=pick(2);
    for(const c of free.slice(0,walls))c.wall=true;
    const mirrors=cells.filter(c=>c.bit!==undefined);
    let initial=0;
    mirrors.forEach((c,i)=>{c.mirror=i;initial|=c.bit<<i;});
    const result={key,size,start,end,lamps,cells,mirrors,initial,solutions:[]};
    for(let m=0;m<2**mirrors.length;m++)if(won(trace(result,m)))result.solutions.push(m);
    if(!result.solutions.length)throw Error('Missing relay route');
    return result;
  }
  const api={board,run,coordinate,count:chapters.length};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.Relay=api;
})(typeof self!=='undefined'?self:this);
