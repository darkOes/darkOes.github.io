/* The same functions are exercised in the browser and in Node. */
(function(root) {
  'use strict';
  function rng(seed) {
    let n=seed>>>0;
    return () => { n=(Math.imul(n,1664525)+1013904223)>>>0; return (n+.5)/4294967296; };
  }
  function fromHash(hash) {
    const params=new URLSearchParams(hash.replace(/^#/,''));
    if(!params.has('prompt'))return null;
    const read=(key,fallback,min,max,steps=1)=>{
      const raw=params.get(key),v=Number(raw);
      if(!raw?.trim()||!Number.isFinite(v))return fallback;
      return Math.round(Math.max(min,Math.min(max,v))*steps)/steps;
    };
    return {
      prompt:params.get('prompt').replace(/\r\n?/g,'\n').slice(-128),
      seed:read('seed',203,0,4294967295),
      settings:[{temperature:read('temperature',.6,.1,2,20),k:read('k',8,1,75)},
        {temperature:read('temperatureB',1.2,.1,2,20),k:read('kB',45,1,75)}]
    };
  }
  function tokenize(text, model) {
    const ids=[], cells=[];
    for (const raw of text) {
      const ch=model.clean(raw), id=model.stoi.get(ch);
      cells.push({raw,ch,id:id??-1,pos:ids.length});
      if (id!==undefined) ids.push(id);
    }
    return {ids,cells};
  }
  function engine(Ghost, meta, buffer) {
    const {n_layer:L,block_size:B}=meta.config;
    const full=Ghost.build(meta,buffer);
    const error=full.selfTest();
    if (!(error<.01)) throw new Error('GHOST self-test failed');
    // Logit lens. Run unchanged GHOST at each depth, retaining its final
    // normalization and tied output matrix. Keep separate KV caches so
    // appending a character only requires one more step at each depth.
    const probes=Array.from({length:L},(_,depth)=>Ghost.build({
      ...meta, config:{...meta.config,n_layer:depth},
      tensors:meta.tensors.filter(t=>!t.name.startsWith('blocks.') || +t.name.split('.')[1]<depth)
    },buffer));
    probes.push(full);
    const bytes=new Int8Array(buffer);
    const table=name=>meta.tensors.find(t=>t.name===name);
    const word=table('wte.weight'), position=table('wpe.weight');
    function embedding(id,pos) {
      const w=meta.config.n_embd;
      return Float32Array.from({length:w},(_,i)=>
        Math.fround(bytes[word.offset+id*w+i]*word.scale)+
        Math.fround(bytes[position.offset+pos*w+i]*position.scale));
    }
    let history=[], last=[], previous=null;
    function trace(ids) {
      if (ids.length>B) throw new RangeError('Context too long');
      if (history.length>ids.length || history.some((id,i)=>id!==ids[i])) {
        for(const m of probes) m.reset();
        history=[]; last=[]; previous=null;
      }
      for(let i=history.length;i<ids.length;i++) {
        if(i===ids.length-1)previous=i?full.probs(last[L],1,0):null;
        last=probes.map(m=>m.step(ids[i]));
        history.push(ids[i]);
      }
      return last.map((lg,i)=>({
        probs:full.probs(lg,1,0),
        attention:i?full.attention(i-1).slice():null
      }));
    }
    function inspect(text,pos,settings) {
      const {cells,ids}=tokenize(text,full);
      const n=pos==null?ids.length:Math.min(ids.length,Math.max(1,pos));
      const prefix=ids.slice(0,n);
      const states=trace(prefix);
      const compare=n?settings.map(({temperature,k})=>full.probs(last[L],temperature,k)):[];
      return {cells,ids,prefix,states,compare,previous,embedding:n?embedding(prefix[n-1],n-1):null};
    }
    // Generation never changes the inspected prefix or attention buffers.
    let sampler;
    function generate(ids,settings,seed,count) {
      // The public sampler rebuilds its KV cache from the last half at capacity.
      if (!ids.length || ids.length>B || !Number.isInteger(count) || count<1 || count>B) throw new RangeError('Invalid sample');
      sampler??=Ghost.build(meta,buffer);
      return settings.map(({temperature,k})=>{
        const random=rng(seed);
        sampler.reset();
        let logits, output='';
        for(const id of ids) logits=sampler.step(id);
        for(let i=0;i<count;i++) {
          const id=sampler.pick(sampler.probs(logits,temperature,k),random);
          output+=sampler.vocab[id];
          if (i<count-1) logits=sampler.step(id);
        }
        return output;
      });
    }
    return {inspect,generate,error,vocab:full.vocab};
  }
  // An independent one-character softmax model. Each row learns the
  // conditional distribution of the next character by cross-entropy SGD.
  function trainer(text,vocab) {
    const V=vocab.length, stoi=new Map(vocab.map((ch,id)=>[ch,id]));
    const ids=Array.from(text).map(ch=>stoi.get(ch)).filter(id=>id!==undefined);
    if(ids.length<20) return null;
    const split=Math.floor(.8*ids.length), weights=new Float64Array(V*V);
    const p=new Float64Array(V), random=rng(203);
    const order=Array.from({length:split-1},(_,i)=>i);
    function predict(id) {
      const index=id*V;
      let max=-Infinity,sum=0;
      for(let i=0;i<V;i++) max=Math.max(max,weights[index+i]);
      for(let i=0;i<V;i++){p[i]=Math.exp(weights[index+i]-max);sum+=p[i];}
      for(let i=0;i<V;i++)p[i]/=sum;
      return p;
    }
    function loss(from,end) {
      let total=0;
      for(let i=from;i<end-1;i++)total-=Math.log(Math.max(1e-30,predict(ids[i])[ids[i+1]]));
      return total/(end-from-1);
    }
    let step=0;
    function metrics(){return {step,train:loss(0,split),val:loss(split,ids.length)};}
    function epoch(lr){
      for(let i=order.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1));
        [order[i],order[j]]=[order[j],order[i]];
      }
      for(const q of order){
        const id=ids[q],next=ids[q+1];
        predict(id);
        for(let j=0;j<V;j++) weights[id*V+j]+=lr*((j===next?1:0)-p[j]);
      }
      step++;
      return metrics();
    }
    return {epoch,metrics,trainCount:split,valCount:ids.length-split};
  }
  const api={engine,trainer,tokenize,fromHash};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.Engineering=api;
})(typeof self!=='undefined'?self:this);
