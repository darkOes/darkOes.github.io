'use strict';
importScripts('../ghost/ghost.js','core.js?v=3d1');
let engine;
async function read(path,format) {
  const response=await fetch('../ghost/'+path);
  if(!response.ok) throw new Error(path+' '+response.status);
  return response[format]();
}
self.onmessage=async({data})=>{
  const {type,seq,text,pos,settings,ids,seed,count}=data;
  try {
    if(type==='init') {
      const [meta,buffer]=await Promise.all([read('ghost.json','json'),read('ghost.bin','arrayBuffer')]);
      engine=Engineering.engine(Ghost,meta,buffer);
      postMessage({type,config:meta.config,stats:meta.stats,vocab:engine.vocab,error:engine.error});
    } else if(type==='inspect') {
      postMessage({type,seq,...engine.inspect(text,pos,settings)});
    } else if(type==='generate') {
      postMessage({type,seq,samples:engine.generate(ids,settings,seed,count)});
    }
  } catch(error) {
    postMessage({type:'error',seq,message:String(error)});
  }
};
