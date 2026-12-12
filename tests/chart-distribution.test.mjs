import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const {group,layout}=createRequire(import.meta.url)('../src/scripts/chart-distribution.js');

test('time intervals partition every record once, including exact upper boundaries',()=>{
 const values=[0,299,300,301,3600,7200,7200],model=group(values);
 assert.equal(model.step,300);
 assert.deepEqual(model.bins.flatMap(bin=>bin.indices).sort((a,b)=>a-b),values.map((_,index)=>index));
 for(const bin of model.bins)for(const index of bin.indices)assert.ok(values[index]>=bin.start&&values[index]<bin.end);
 assert.equal(model.bins.at(-1).count,2);assert.ok(model.end>7200);
});
test('speedrun bins keep integer hundredths and exact ties',()=>{
 const model=group([120001,120002,120002,120003],100);
 assert.equal(model.step,1);assert.deepEqual(model.bins.map(bin=>bin.count),[1,2,1]);
 assert.equal(model.start,120001);assert.equal(model.end,120004);
});
test('empty, single and tied records have a finite nonzero domain',()=>{
 assert.deepEqual(group([]).bins,[]);
 for(const values of [[8230],[8230,8230,8230],[0]]){
  const model=group(values);assert.ok(model.end>model.start);assert.equal(model.bins.length,1);
  const packed=layout(model,300,220);assert.equal(packed.points.length,1);
  assert.ok(Number.isFinite(packed.points[0].x));
 }
});
test('resizing changes placement without changing bin membership or time scale',()=>{
 const values=Array.from({length:120},(_,i)=>(i%25)*1800),model=group(values);
 const membership=JSON.stringify(model),small=layout(model,280,220),wide=layout(model,1050,500);
 assert.equal(JSON.stringify(model),membership);
 for(const [packed,width,height] of [[small,280,220],[wide,1050,500]]){
  assert.equal(packed.points.length,model.bins.length);
  for(const point of packed.points){
   assert.ok(point.x-point.hitRadius>=0&&point.x+point.hitRadius<=width);
   assert.ok(point.y-point.hitRadius>=0&&point.y+point.hitRadius<=height);
   const bin=model.bins[point.index];assert.equal(point.x,packed.x((bin.start+bin.end)/2));
  }
  for(let i=0;i<packed.points.length;i++)for(let j=0;j<i;j++){
   const a=packed.points[i],b=packed.points[j];assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=a.hitRadius+b.hitRadius+4.8);
  }
 }
});
test('bubble area reflects participant count and all points remain selectable',()=>{
 const model=group([0,300,300,600,600,600,600,7200]),packed=layout(model,600,260);
 assert.equal(packed.points.length,model.bins.length);
 const unit=packed.points[0].radius**2/model.bins[0].count;
 for(const point of packed.points){assert.ok(Math.abs(point.radius**2/model.bins[point.index].count-unit)<1e-8);assert.ok(point.hitRadius>=12);}
});

test('expanded scale compresses only long empty intervals and retains every occupied interval',()=>{
 const model=group([100,200,7000]),linear=layout(model,1154,433),expanded=layout(model,1154,433,{expanded:true});
 assert.equal(linear.breaks.length,0);assert.equal(expanded.breaks.length,1);
 const gap=expanded.breaks[0];assert.equal(gap.start,300);assert.equal(gap.end,6900);
 assert.ok(gap.right-gap.left<=48.001);assert.ok(gap.right-gap.left<linear.x(gap.end)-linear.x(gap.start));
 for(const bin of model.bins){assert.equal(expanded.isOmitted((bin.start+bin.end)/2),false);assert.ok(bin.end<=gap.start||bin.start>=gap.end);}
 assert.equal(expanded.points.length,model.bins.length);
});
test('compressed scale stays continuous and increasing, including averages inside omissions',()=>{
 const model=group([100,1000,3500,7100]),packed=layout(model,1154,433,{expanded:true});
 assert.equal(packed.breaks.length,2);
 let previous=packed.x(model.start);
 for(let value=model.start+1;value<=model.end;value++){
  const position=packed.x(value);assert.ok(position>previous);previous=position;
 }
 for(const gap of packed.breaks){
  assert.equal(packed.isOmitted(gap.start),false);assert.equal(packed.isOmitted(gap.end),false);
  const middle=(gap.start+gap.end)/2;assert.equal(packed.isOmitted(middle),true);
  assert.ok(Math.abs(packed.x(middle)-(gap.left+gap.right)/2)<1e-8);
  assert.ok(Math.abs(packed.x(gap.start+1e-5)-gap.left)<.001);
 }
});
test('omitted empty intervals preserve hundredth-second boundaries',()=>{
 const model=group([120001,120002,120030,120031],100),packed=layout(model,1000,400,{expanded:true});
 assert.equal(packed.breaks.length,1);assert.equal(packed.breaks[0].start,120004);assert.equal(packed.breaks[0].end,120030);
 assert.equal(packed.isOmitted(120017),true);assert.equal(packed.isOmitted(120002),false);
 assert.ok(packed.x(120001)<packed.x(120002));assert.ok(packed.x(120030)<packed.x(120031));
});
test('expanded bubbles grow uniformly when room permits without overlap or changed counts',()=>{
 const values=[4000,8000,8100,8200,12000,12100,16000,30000,60000],model=group(values);
 const normal=layout(model,640,320),expanded=layout(model,1154,433,{expanded:true});
 assert.equal(expanded.points.length,model.bins.length);
 assert.ok(expanded.points.every((point,index)=>point.radius>normal.points[index].radius));
 const ratio=expanded.points[0].radius**2/model.bins[0].count;
 for(const point of expanded.points){
  assert.ok(Math.abs(point.radius**2/model.bins[point.index].count-ratio)<1e-8);
  assert.ok(point.x-point.hitRadius>=0&&point.x+point.hitRadius<=1154);
  assert.ok(point.y-point.hitRadius>=0&&point.y+point.hitRadius<=433);
 }
 for(let i=0;i<expanded.points.length;i++)for(let j=0;j<i;j++){
  const a=expanded.points[i],b=expanded.points[j];assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=a.hitRadius+b.hitRadius+4.8);
 }
});
