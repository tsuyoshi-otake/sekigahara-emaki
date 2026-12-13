// Reproduce the crowded opening between the vanguards. Measure foot motion at
// a fixed camera transform for each pair of ticks, excluding camera cuts.
;(()=>{
 const assert=require('node:assert/strict');
 const b=new Battle(E,1),s=new Procession(b),history=new WeakMap();
 const last=[],older=[];
 let reversals=0,turns=0,pops=0,samples=0,moving=0,flags=0,steps=0;
 for(let i=0;i<600;i++){
  b.tick(1/30);s.update(1/30);
  const v=emakiCamera(s,b.t,1380,776);
  for(const a of s.agents){
   if(a.life<.2)continue;
   const p=v.point(a);
   if(p.x<60||p.x>1320||p.y<100||p.y>706)continue;
   const key=a.key,prev=last[key],start=older[key];
   const dir=actorBearing(v,a,b.t,history),state=Motion.pose(a,b.t).state;
   assert.equal(actorBearing(v,a,b.t,history),dir,'render changed bearing');
   const now={dir,state,i,shot:v.caption.shot,title:v.caption.head,x:a.x,y:a.y};
   older[key]=prev;last[key]=now;
   if(!start||start.i!==i-2||start.shot!==now.shot||start.title!==now.title)continue;
   const r=v.point(prev),q=v.point(start);
   const dx=p.x-r.x,dy=p.y-r.y,px=r.x-q.x,py=r.y-q.y;
   samples++;
   if(state==='walk'||state==='run'){
    moving++;
    if(a.bearer)flags++;
    if(a.rider)steps++;
   }
   if(dx*px+dy*py<0&&Math.hypot(dx,dy)>2&&Math.hypot(px,py)>2)reversals++;
   const angle=Math.abs((dir-prev.dir+12)%8-4);
   if(dir===start.dir&&angle>=2)turns++;
   if(state===start.state&&state!==prev.state)pops++;
  }
 }
 console.log('Opening at 30 Hz:',{samples,reversals,turns,pops,moving,flags,steps});
 assert(samples>70000&&moving>10000&&steps>1200&&flags>500,'insufficient movement coverage');
 assert(reversals<10,'crowd pressure reversed motion between consecutive frames');
 assert(turns<5,'a figure turned 90 degrees and back within two ticks');
 assert(pops<25,'rapid pose changes');
})();
