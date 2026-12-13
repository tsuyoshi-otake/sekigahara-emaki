// Exercise the displayed files independently of path planning and damage
// rates. Only the two chosen units are in contact.
;(()=>{
 const assert=require('node:assert/strict'),dt=1/30;
 for(const vertical of [false,true]){
  const b=new Battle(E,1),u=b.units[6],v=b.units[3];
  Object.assign(u,{x:550,y:130,contact:true,engaged:v.id,contacts:[v.id]});
  Object.assign(v,{x:vertical?u.x:u.x+u.depth+v.depth+8,y:vertical?u.y+u.width+v.width+8:u.y,
    contact:true,engaged:u.id,contacts:[u.id]});
  const s=new Procession(b),group=s.units[u.id];
  const step=()=>{b.t+=dt;s.update(dt)};
  for(let i=0;i<150;i++){
   step();
   for(const a of group)if(a.fighting){
    assert.equal(a.row,0,'fighting from the reserve');
    assert.equal(a.foe.u,v);
    assert.equal(a.foe.row,0);
   }
  }
  const first=group.find(a=>a.fighting);
  assert(first,'empty fighting edge');
  const next=group.find(a=>a.file===first.file&&a.row===1),old=next.depth;
  // A closer enemy outside the assigned contact cannot pull a soldier off post.
  const stranger=s.units[4].find(a=>a.melee);
  Object.assign(stranger,{x:first.x+1,y:first.y});
  s.matchFighters();
  assert.equal(first.foe.u,v);
  const reserves=group.filter(a=>a.row>0);
  assert(reserves.filter(a=>a.standing).length>reserves.length/2,'unsettled reserves');
  for(const a of reserves){
   const {x,y}=s.destination(a,dt);
   assert(Math.abs(x-u.x)<=u.depth&&Math.abs(y-u.y)<=u.width);
   assert(!a.foe&&!a.fighting);
  }
  // One observed casualty brings the next living member of this file up.
  first.hitAt=b.t+dt;
  u.hp=u.cap*((group.length-1.25)/group.length)**(1/.78);
  u.damage=50;
  step();
  assert(first.flight&&first.fall);
  assert.equal(next.row,0);
  assert(next.depth>old);
  assert.equal(group.filter(a=>!a.flight&&a.row===0&&a.file===first.file).length,1);
  for(let i=0;i<65;i++)step();
  assert(next.fighting,'replacement did not take up the open post');
 }
 // A flank arrives during the firing animation. Only a clear substitute
 // can represent this volley, without moving its launch or impact clock.
 {
  const b=new Battle(E,1),s=new Procession(b),u=b.units[7],target=b.units[3];
  const v={role:'bow',target:target.id,start:0,launch:.3,impact:1.02,fired:false};
  const selected=s.units[u.id].find(a=>a.role===v.role);
  u.volleys.push(v);s.firingRanks.set(v,new Set([selected]));
  for(let i=1;i<9;i++){b.t=i*dt;s.update(dt)}
  assert.equal(selected.volley,v);
  const flank=s.units[target.id].find(a=>a.melee);
  Object.assign(flank,{x:selected.x+5,y:selected.y});
  s.matchFighters();
  v.fired=true;b.t=v.launch;s.update(dt);
  const visible=s.shots.filter(shot=>shot.event===v);
  assert(visible.length>0);
  for(const shot of visible){
   assert.notEqual(shot.a,selected);
   assert.equal(shot.start,b.t);assert.equal(shot.impact,v.impact);
   assert.equal(Motion.pose(shot.a,b.t).frame,3);
   assert(dist(shot,flank)>41);
  }
  b.t+=dt;s.update(dt);
  assert.equal(s.shots.length,visible.length,'duplicate releases');
 }
 console.log('Front ranks: held slots, assigned opponents, horizontal and flank relief passed');
})();
