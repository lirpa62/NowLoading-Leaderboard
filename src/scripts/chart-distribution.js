/* 시간 구간은 데이터로만 결정합니다. 화면 크기는 버블 배치에만 영향을 줍니다. */
((root) => {
  function group(values, units=1) {
    const valid=values.map((value,index)=>({value,index})).filter(({value})=>Number.isSafeInteger(value)&&value>=0);
    if(!valid.length)return {start:0,end:units,step:units,bins:[]};
    const minimum=Math.min(...valid.map(row=>row.value)),maximum=Math.max(...valid.map(row=>row.value));
    const target=maximum===minimum?(units===100?units:60*units):(maximum-minimum)/24;
    const durations=[.01,.02,.05,.1,.2,.5,1,2,5,10,15,30,60,120,300,600,900,1800,3600,7200,10800,21600,43200,86400];
    let step=durations.map(value=>value*units).find(value=>Number.isSafeInteger(value)&&value>=Math.max(1,target));
    if(!step)step=Math.ceil(target/(86400*units))*86400*units;
    const start=Math.floor(minimum/step)*step,end=(Math.floor(maximum/step)+1)*step,buckets=new Map();
    for(const {value,index} of valid) {
      const key=Math.floor(value/step)*step;
      if(!buckets.has(key))buckets.set(key,{start:key,end:key+step,indices:[]});
      buckets.get(key).indices.push(index);
    }
    const bins=[...buckets.values()].sort((a,b)=>a.start-b.start).map(bin=>({...bin,count:bin.indices.length}));
    return {start,end,step,bins};
  }

  function layout(model,width,height) {
    const padding=Math.min(36,width/5),x=value=>padding+(width-padding*2)*(value-model.start)/(model.end-model.start);
    const maximum=Math.max(1,...model.bins.map(bin=>bin.count)),unit=Math.min(11,32/Math.sqrt(maximum));
    const ordered=model.bins.map((bin,index)=>({bin,index})).sort((a,b)=>b.bin.count-a.bin.count||a.index-b.index);
    for(let scale=1;scale>.15;scale*=.85) {
      const placed=[];
      for(const {bin,index} of ordered) {
        const radius=unit*Math.sqrt(bin.count)*scale,hitRadius=Math.max(12,radius),cx=x((bin.start+bin.end)/2),center=height/2;
        const candidates=[center];
        for(const other of placed) {
          const distance=hitRadius+other.hitRadius+5,dx=cx-other.x;
          if(Math.abs(dx)<distance){const offset=Math.sqrt(distance**2-dx**2);candidates.push(other.y-offset,other.y+offset);}
        }
        candidates.sort((a,b)=>Math.abs(a-center)-Math.abs(b-center)||a-b);
        const cy=candidates.find(y=>y-hitRadius>=24&&y+hitRadius<=height-32&&placed.every(other=>Math.hypot(cx-other.x,y-other.y)>=hitRadius+other.hitRadius+4.9));
        if(cy===undefined)break;
        placed.push({index,x:cx,y:cy,radius,hitRadius});
      }
      if(placed.length===ordered.length)return {points:placed.sort((a,b)=>a.index-b.index),x};
    }
    return {points:[],x};
  }
  const api={group,layout};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.NowloadingDistribution=api;
})(globalThis);
