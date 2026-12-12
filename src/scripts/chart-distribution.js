/* 시간 구간은 데이터로 결정하고, 확대 화면에서는 크기와 빈 구간 표시만 조정합니다. */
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

  function timeScale(model,left,right,compress=false) {
    const gaps=[];
    if(compress)for(let index=1;index<model.bins.length;index++) {
      const start=model.bins[index-1].end,end=model.bins[index].start;
      if(end-start>=model.step*3)gaps.push({start,end});
    }
    const duration=model.end-model.start,totalGap=gaps.reduce((sum,gap)=>sum+gap.end-gap.start,0);
    for(const gap of gaps)gap.width=Math.min(48,(right-left)/(gaps.length*4+4),(right-left)*(gap.end-gap.start)/duration*.5);
    const rate=(right-left-gaps.reduce((sum,gap)=>sum+gap.width,0))/(duration-totalGap);
    function x(value) {
      let position=left,cursor=model.start;
      for(const gap of gaps) {
        if(value<=gap.start)return position+(value-cursor)*rate;
        position+=(gap.start-cursor)*rate;
        if(value<gap.end)return position+(value-gap.start)/(gap.end-gap.start)*gap.width;
        position+=gap.width;cursor=gap.end;
      }
      return position+(value-cursor)*rate;
    }
    return {x,breaks:gaps.map(gap=>({...gap,left:x(gap.start),right:x(gap.end)})),
      isOmitted:value=>gaps.some(gap=>value>gap.start&&value<gap.end)};
  }

  function layout(model,width,height,{expanded=false}={}) {
    const growth=expanded?Math.max(1,Math.min(2.4,1.3*Math.sqrt(width*height/(640*320)))):1;
    const maximum=Math.max(1,...model.bins.map(bin=>bin.count)),unit=Math.min(11,32/Math.sqrt(maximum))*growth;
    const padding=Math.min(Math.max(36,unit*Math.sqrt(maximum)+8),width/4);
    const axis=timeScale(model,padding,width-padding,expanded),{x}=axis;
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
      if(placed.length===ordered.length)return {points:placed.sort((a,b)=>a.index-b.index),...axis};
    }
    return {points:[],...axis};
  }
  const api={group,layout,timeScale};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.NowloadingDistribution=api;
})(globalThis);
