// Binary classifiers, shared synthetic examples, deterministic mini-batches.
// The unit of progress is one pass over every example, including drawn points.
(() => {
  'use strict';
  const seed = 203, limit = 512;
  function random(s) {
    let state=s>>>0;
    return () => (state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  }
  function examples(name,s=seed) {
    const r=random(s), noise=()=>.045*(r()+r()-1), points=[];
    for(let i=0;i<80;i++)for(let y=0;y<2;y++){
      const t=(i+r())/80;
      let a,b;
      if(name==='xor'){
        a=(i%2?1:-1)*(.08+r()*1.23);
        b=Math.sign(a)*(y?-1:1)*(.07+r()*.8);
      }else if(name==='moons'){
        const u=Math.PI*t;
        a=(y?1:-1)*(.44+.78*Math.cos(u));
        b=(y?1:-1)*(.26-.83*Math.sin(u));
      }else{
        const angle=t*Math.PI*(name==='spiral'?2.7:2)+Math.PI*y;
        const radius=name==='spiral'?.085+t*.8:y?.61+r()*.28:.06+Math.sqrt(r())*.34;
        a=radius*Math.cos(angle)*1.27;b=radius*Math.sin(angle);
      }
      points.push([a+noise(),b+noise(),y]);
    }
    return points;
  }

  // Two inputs, optional hidden layer, one logit. Both models receive the same
  // initial values for matching shapes. Biases and Adam moments start at zero.
  class Model {
    constructor({width,rate,activation},s=seed){
      this.width=width;this.rate=rate;this.tanh=activation==='tanh';
      const n=width?4*width+1:3;
      this.w=new Float64Array(n);this.g=new Float64Array(n);
      this.m=new Float64Array(n);this.v=new Float64Array(n);
      this.h=new Float64Array(width);this.updates=0;
      const r=random(s),weight=fan=>(r()*2-1)*Math.sqrt(6/fan);
      if(!width){this.w[0]=weight(3);this.w[1]=weight(3);}
      for(let j=0;j<width;j++){
        this.w[j*4]=weight(width+2);this.w[j*4+1]=weight(width+2);
        this.w[j*4+3]=weight(width+1);
      }
    }
    logit(a,b){
      const {width:n,w,h,tanh}=this;
      if(!n)return w[0]*a+w[1]*b+w[2];
      let z=w[4*n];
      for(let j=0;j<n;j++){
        const k=4*j,x=w[k]*a+w[k+1]*b+w[k+2];
        h[j]=tanh?Math.tanh(x):Math.max(0,x);
        z+=w[k+3]*h[j];
      }
      return z;
    }
    gradient([a,b,y]){
      const d=1/(1+Math.exp(-this.logit(a,b)))-y;
      const {width:n,w,h,g}=this;
      if(!n){g[0]+=d*a;g[1]+=d*b;g[2]+=d;return;}
      g[4*n]+=d;
      for(let j=0;j<n;j++){
        const k=4*j,dh=d*w[k+3]*(this.tanh?1-h[j]*h[j]:Number(h[j]>0));
        g[k]+=dh*a;g[k+1]+=dh*b;g[k+2]+=dh;g[k+3]+=d*h[j];
      }
    }
    batch(rows,start,end){
      const {w,g,m,v,rate}=this;
      g.fill(0);
      for(let i=start;i<end;i++)this.gradient(rows[i]);
      const t=++this.updates,cm=1-.9**t,cv=1-.999**t;
      for(let k=0;k<w.length;k++){
        const x=g[k]/(end-start);
        m[k]=.9*m[k]+.1*x;v[k]=.999*v[k]+.001*x*x;
        w[k]-=rate*(m[k]/cm)/(Math.sqrt(v[k]/cv)+1e-8);
      }
    }
    metrics(rows){
      let errors=0,loss=0;
      for(const [a,b,y] of rows){
        const z=this.logit(a,b);
        errors+=Number((z>=0)!==!!y);
        loss+=Math.max(z,0)-y*z+Math.log1p(Math.exp(-Math.abs(z)));
      }
      return {errors,loss:rows.length?loss/rows.length:null};
    }
  }
  class Pair {
    constructor(points,options,s=seed){
      this.points=points;this.epoch=0;this.seed=s;
      this.models=options.map(o=>new Model(o,s+1000));
    }
    step(){
      if(!this.points.length)return;
      const rows=this.points.slice(),r=random(this.seed+5000+this.epoch);
      for(let i=rows.length-1;i>0;i--){
        const j=Math.floor(r()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]];
      }
      for(let i=0;i<rows.length;i+=32){
        for(const m of this.models)m.batch(rows,i,Math.min(rows.length,i+32));
      }
      this.epoch++;
    }
  }
  globalThis.CompareNet={Pair,examples,seed,limit};
})();
