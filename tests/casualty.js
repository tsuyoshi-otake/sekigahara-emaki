// Visual losses are assigned without mutating the combat simulation.
;(()=>{
 const assert=require('node:assert/strict'),dt=1/30;
 const strength=(u,n)=>u.cap*((n-.25)/u.troops.list.length)**(1/.78);
 {
  const b=new Battle(E,1),s=new Procession(b),unit=b.units[6],group=s.units[6];
  const victim=group.find(a=>a.role==='bow');
  const {x,y,face,walk}=victim;
  const tick=()=>{b.t+=dt;s.update(dt)};
  // One hit, one visual loss. The victim has residual velocity from a march.
  victim.vx=75;victim.vy=-45;
  unit.hp=strength(unit,group.length-1);unit.damage=120;unit.rangedHitAt=dt;
  s.shots.push({role:'bow',x:x+135,y:y-10,event:{hit:true,target:unit.id},end:{x,y},impact:dt});
  tick();
  assert(victim.fall&&victim.flight);
  assert.equal(group.filter(a=>a.flight).length,1);
  assert.equal(Motion.pose(victim,s.t).state,'react');
  unit.damage=0;
  const frames=new Set(),shaft=victim.lodged[0];
  assert.equal(shaft.time,dt);
  for(let i=0;i<275;i++){
   assert.equal(victim.lodged[0],shaft,'arrow lost during the fall or fade');
   if(i<25)assert.equal(s.fallen.length,0);
   if(i>31)assert(s.fallen.length===1&&s.fallen[0]===victim,'lost or duplicate fallen figure');
   const m=Motion.pose(victim,s.t);
   if(m.state==='fall')frames.add(m.frame);
   if(i>=30)assert.equal(m.frame,7);
   assert.deepEqual([victim.x,victim.y,victim.face,victim.walk,victim.pace],[x,y,face,walk,0]);
   tick()
  }
  assert.equal(frames.size,8);
  assert.equal(victim.life,0);
  assert.equal(s.fallen[0],victim);
  assert.equal(new Procession(new Battle()).fallen.length,0);
 }
 // All non-command roles can be struck. No splash reaction across an
 // empty space and no duplicate recoil at the same point on the same tick.
 for(const role of ['flag','horse','gun','runner','drum','sword','spear']){
  const b=new Battle(),s=new Procession(b),u=b.units[6],group=s.units[u.id];
  const victim=group.find(a=>a.role===role);
  const {x,y}=victim;
  const shot=(x,y)=>({event:{hit:true,target:u.id},end:{x,y},impact:dt});
  s.shots.push(shot(x,y),shot(x,y),shot(x+450,y));
  u.rangedHitAt=b.t=dt;u.hp=strength(u,group.length-1);u.damage=100;
  s.update(dt);
  assert.equal(s.shots[0].struck,victim);
  assert(!s.shots[1].struck&&!s.shots[2].struck);
  assert.equal(victim.reaction,1);
  assert(victim.fall,role+' immune to falls');
  assert.deepEqual([victim.x,victim.y],[x,y]);
 }
 {
  // The final blow may coincide with a rout. Only the struck soldier falls.
  const b=new Battle(),s=new Procession(b),u=b.units[6],group=s.units[u.id];
  const victim=group.find(a=>a.role==='bow');
  u.rangedHitAt=b.t=dt;u.hp=0;u.damage=100;
  s.shots.push({event:{hit:true,target:u.id},end:{x:victim.x,y:victim.y},impact:dt});
  s.update(dt);
  assert(victim.fall&&group.every(a=>a.flight));
  assert.equal(group.filter(a=>a.fall).length,1);
  assert(!group[0].fall)
 }
 {
  const b=new Battle(),s=new Procession(b),unit=b.me,group=s.units[unit.id];
  assert(b.negotiate());b.tick(dt);s.update(dt);
  assert(group.some(a=>a.flight));
  assert(!group.some(a=>a.fall),'a transfer is not a casualty');
  // Multiple simultaneous losses, then a full rout. The captain anchors
  // the unit until all ranks flee and visual counts never drift.
  for(const keep of [14,7,4,3,2,1,0]){
   unit.hp=keep?strength(unit,keep):0;
   unit.damage=100;b.t+=dt;s.update(dt);
   const live=group.filter(a=>!a.flight);
   assert.equal(live.length,keep?Math.max(3,keep):0);
   if(keep)assert(live[0].lord);
   if(keep)for(const role of ['bow','gun'])assert(live.some(a=>a.role===role));
   if(keep>=4)assert(live.some(a=>a.melee));
   assert(!group.some(a=>a.fall),'there was no contact or successful shot');
  }
 }
 {
  const b=new Battle(),s=new Procession(b);
  // The opening crowd used to push this horse to the right for over a
  // second while its walking and galloping poses faced left.
  const rider=s.units[7].find(a=>a.role==='horse');
  rider.u.departAt=0; // Reproduce the immediate departure that triggered the shove.
  assert.equal(rider.role,'horse');
  let steps=0;
  for(let i=0;i<73;i++){
   b.tick(dt);s.update(dt);
   if(i<32||!['walk','run'].includes(Motion.pose(rider,b.t).state))continue;
   steps++;
   assert((rider.x-rider.prevX)*rider.face>=0);
  }
  assert(steps>15);
  // A pure shove against the intended gait, outside a marching column.
  rider.u.moving=false;
  // Start the isolated shove at rest with no previous crowd impulse.
  rider.travelX=rider.travelY=rider.neighbours=rider.stride=rider.gait=0;
  const move=s.move.bind(s),separate=s.separate.bind(s),before=rider.walk;
  s.move=(a,p,t)=>{if(a!==rider)return move(a,p,t);a.vx=30;a.vy=0;a.x+=1};
  s.separate=(a,t)=>{if(a!==rider)return separate(a,t);a.x-=2};
  b.t+=dt;s.update(dt);
  assert(rider.x<rider.prevX&&rider.pace===0&&rider.walk===before);
 }
 console.log('Casualties: selected hit, grounded fall, transfers, rout, rank counts and cavalry gait passed');
})();
