// The two commanders keep the camp seat while rallying troops at home.
;(()=>{
 const assert=require('node:assert/strict'),dt=1/30;
 for(const side of [E,W]){
  const b=new Battle(side),s=new Procession(b),u=b.me,a=s.units[u.id][0];
  const advance=()=>{b.tick(dt);s.update(dt)};
  const state=()=>Motion.pose(a,b.t).state;
  const seated=()=>riderInk.outfit(a,state()).home;
  assert(seated());
  assert(b.order(u,'buff'));
  const poses=new Set();
  for(let n=0;n<75;n++){
   advance();poses.add(state());
   assert(seated(),u.name+' mounted during '+state());
  }
  assert.deepEqual([...poses],['signal','rally','idle']);

  // A short march stays inside the camp. The arrival signal precedes
  // the captain settling into place behind the company.
  assert(b.order(u,'move',{x:u.x-50*side,y:u.y}));
  let arrived=false;
  for(let n=0;n<180;n++){
   advance();
   if(!u.moving&&!a.standing)arrived=true;
   if(!a.standing)assert(!seated(),u.name+' moving with the seat');
  }
  assert(arrived&&seated(),u.name+' did not return to camp');
 }
})();
