// Test the same screen projection as the painter in both device orientations.
;(()=>{
 const assert=require('node:assert/strict');
 const wide=paintView(1280,720,1,0,0,false),tall=paintView(390,675,1,0,0,true);
 for(const v of [wide,tall]){
  const from=v.point({x:600,y:400});
  for(let dx of [-27,0,27])for(let dy of [-27,0,27]){
   if(!dx&&!dy)continue;
   const to=v.point({x:600+dx,y:400+dy});
   const expected=(Math.round(Math.atan2(to.x-from.x,from.y-to.y)*4/Math.PI)+8)%8;
   assert.equal(screenBearing(v,dx,dy),expected);
   assert.equal(screenBearing(v,0,0,expected),expected);
  }
 }
 for(let dir=0;dir<8;dir++)for(const variant of [0,1,2]){
  const endX=Math.sin(dir*Math.PI/4)*100,endY=-Math.cos(dir*Math.PI/4)*100;
  for(const role of ['bow','gun']){
   const tip=effectOrigin(role,variant,dir);
   assert([tip.x,tip.y,tip.angle].every(Number.isFinite));
   if(role==='gun')continue;
   const angle=directionFace(dir)>0?tip.angle:Math.PI-tip.angle;
   const tiny=arrowPath(1e-6,endX,endY,angle,1);
   assert(Math.cos(Math.atan2(tiny.y,tiny.x)-angle)>.999999,'arrow jumps at release');
   const end=arrowPath(1,endX,endY,angle,1);
   assert.deepEqual([end.x,end.y],[endX,endY]);
  }
 }
 const b=new Battle(E,1),s=new Procession(b),history=new WeakMap(),seen=new Set();
 const falls=new Set();
 let volleys=0,shown=0;
 while(b.winner===null&&b.t<245){
  b.tick(1/30);s.update(1/30);
  for(const a of s.agents){
   if(!a.life)continue;
   const previous=history.get(a)?.dir,dir=actorBearing(wide,a,b.t,history);
   seen.add(dir);
   if(a.fall){
    falls.add(a);
    assert.equal(dir,previous,'turn during fall');
   }
  }
  const released=t=>Math.abs(t-b.t)<1e-6;
  for(const u of b.units)for(const e of u.volleys){
   if(!e.fired||!released(e.launch))continue;
   volleys++;
   if(s.shots.some(shot=>shot.event===e))shown++;
  }
  for(const sh of s.shots){
   if(!released(sh.start))continue;
   const dir=screenBearing(wide,sh.end.x-sh.x,sh.end.y-sh.y);
   assert.equal(history.get(sh.a).dir,dir,'mismatched release direction');
   const pose=Motion.pose(sh.a,b.t);
   assert.equal(pose.state,'attack');assert.equal(pose.frame,3);assert.equal(pose.variant,sh.variant);
  }
 }
 assert.notEqual(b.winner,null);assert.equal(seen.size,8);
 assert(falls.size>0&&volleys>0);assert.equal(shown,volleys);
 console.log('Facing: all directions, '+falls.size+' grounded falls, '+shown+'/'+volleys+' volleys shown');
})();
