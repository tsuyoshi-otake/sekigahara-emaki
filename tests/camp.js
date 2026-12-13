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

  // On the west side the front rank has to clear a space first. Check
  // arrival at the destination, not just an intermediate halt in traffic.
  const goal={x:u.x-50*side,y:u.y};
  assert(b.order(u,'move',goal));
  let arrived=false,blocked=false;
  for(let n=0;n<270;n++){
   advance();
   if(u.order==='move'){
    if(!u.moving&&a.standing)blocked=true;
    assert(!seated(),u.name+' sat during a temporary halt');
   }else if(u.order==='guard'&&!u.moving&&!a.standing)arrived=true;
   if(!a.standing)assert(!seated(),u.name+' moving with the seat');
  }
  if(side===W)assert(blocked,'expected a pause behind the allied line');
  assert.equal(u.order,'guard');
  assert(dist(u,goal)<4);
  assert(arrived&&seated(),u.name+' did not return to camp');
 }
})();
