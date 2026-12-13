// Logic tests using seeded formations and the same 30 Hz ticks as main.js.
;(()=>{
 const assert=require('node:assert/strict'),dt=1/30;
 const b=new Battle(E,1),s=new Procession(b);
 // Display interpolation must never advance or mutate the simulation.
 const actor=Object.freeze({prevX:50,prevY:80,x:60,y:76});
 assert.deepEqual(displayPosition(actor,0),{x:50,y:80});
 assert.deepEqual(displayPosition(actor,.5),{x:55,y:78});
 assert.equal(displayPosition(actor,1),actor);
 assert.deepEqual(displayPosition({x:60,y:76},.5),{x:60,y:76});
 assert.equal(s.agents.length,328);
 for(const group of s.units){
  const roles=new Set(group.map(a=>a.role));
  assert.deepEqual(roles,new Set([...Troops.roles,'lord','flag','runner','drum']));
  const {troops,name}=group[0].u;
  const count=r=>group.filter(a=>a.role===r).length;
  const total=Troops.roles.reduce((n,r)=>n+troops.mix[r],0);
  assert(Math.abs(total-1)<1e-9);
  for(const role of Troops.roles){
   if(role==='spear')continue;
   assert(troops.mix.spear>troops.mix[role],name+' combat mix');
   assert(count('spear')>count(role),name+' visible ranks');
  }
 }
 assert.deepEqual(b.units.filter(u=>u.troops.mounted).map(u=>u.id),[1,4]);
 assert.equal(b.units[9].troops.mix.gun,.30);
 assert.equal(b.units[6].troops.mix.spear,.55);
 assert.equal(b.order(b.me,'move',{x:NaN,y:90}),false);
 assert.equal(b.order(b.foe,'guard'),false);
 assert.equal(b.order(b.me,'attack',b.units[10]),false);
 assert.equal(b.order(b.me,'unknown'),false);

 // Settled ranks keep their footing, both before and after a march.
 {
  const test=new Battle(E,1),scene=new Procession(test),ii=test.units[1];
  for(const u of test.units)u.order='guard';
  const tick=()=>{test.tick(dt);scene.update(dt)};
  function stationary(actors){
   const initial=actors.map(a=>({a,x:a.x,y:a.y,walk:a.walk}));
   for(let i=0;i<90;i++){
    tick();
    for(const {a,x,y,walk} of initial){
     assert(a.x===x&&a.y===y&&a.walk===walk&&a.pace===0,'drifting guard '+a.key);
     assert(!['walk','run'].includes(Motion.pose(a,scene.t).state),'walking guard '+a.key);
    }
   }
  }
  stationary(scene.agents.filter(a=>a.role!=='runner'));
  const riders=scene.units[ii.id].filter(a=>a.rider),start=riders[0].x;
  assert(test.order(ii,'move',{x:990,y:330}));
  for(let i=0;i<300&&ii.order==='move';i++)tick();
  assert(ii.order==='guard'&&riders[0].x>start+40);
  for(let i=0;i<60;i++)tick(); // Let the rear ranks catch up.
  stationary(riders);
 }

 // The rear ranks turn with the front. A flanker can push the archer
 // away from his slot, but must not override a player's movement order.
 {
  const test=new Battle(E,1),scene=new Procession(test);
  const u=test.units[1],enemy=test.units[6],unit=scene.units[u.id];
  const bow=unit.find(a=>a.role==='bow'),gun=unit.find(a=>a.role==='gun');
  Object.assign(u,{x:960,y:360,contact:true,engaged:enemy.id});
  Object.assign(enemy,{x:960,y:280});
  for(const a of [bow,gun])Object.assign(a,{x:960,y:399,dy:0,depth:-45});
  const archer=scene.destination(bow,dt),musketeer=scene.destination(gun,dt);
  assert(archer.y>musketeer.y&&musketeer.y>u.y+50);
  assert.equal(archer.x,u.x);
  const flank=scene.units[enemy.id].find(a=>a.melee);
  Object.assign(flank,{x:915,y:399});scene.matchFighters();
  assert.equal(bow.threat,flank);
  assert(scene.destination(bow,dt).x>archer.x+20);
  assert(test.order(u,'move',{x:1020,y:360}));
  assert.deepEqual(scene.destination(bow,dt),{x:1005,y:360});
 }

 // Crossing a bridge in opposite directions should not lock two allied companies.
 for(const y of [210,214,218]){
  const swap=new Battle(E,1);
  for(const u of swap.units)u.order='guard';
  const left=swap.units[2],right=swap.units[1];
  Object.assign(left,{x:590,y});Object.assign(right,{x:910,y});
  for(const [unit,x] of [[left,910],[right,590]]){
   assert(swap.order(unit,'move',{x:750,y:214}));
   assert(swap.order(unit,'move',{x,y}));
   assert.deepEqual(unit.via,{x:750,y:214});
  }
  for(let j=0;j<1800&&(left.order==='move'||right.order==='move');j++)swap.tick(dt);
  assert(left.x>900&&right.x<600);
  assert([left,right].every(u=>u.order==='guard'&&u.signal==='guard'&&!u.via));
 }

 // Four companies enter from different angles. Near-vertical approach
 // vectors must not count as same-direction traffic on the bridge.
 {
  const test=new Battle(E,1);
  for(const u of test.units)u.order='guard';
  const paths=[[980,428,567,326],[581,163,908,267],[984,144,446,386],[461,315,1035,352]];
  paths.forEach(([x,y,gx,gy],i)=>{
   const u=test.units[i+1];Object.assign(u,{x,y});
   test.order(u,'move',{x:750,y:214});test.order(u,'move',{x:gx,y:gy});
  });
  for(let i=0;i<1800;i++)test.tick(dt);
  assert(test.units.slice(1,5).every(u=>!u.via),'cross traffic gridlock');
 }

 // A tap on the edge of a crossing still designates that crossing.
 {
  const march=new Battle(E,1),u=march.units[1];
  for(const v of march.units)v.order='guard';
  march.order(u,'move',{x:773,y:298});
  march.order(u,'move',{x:495,y:156});
  assert.deepEqual(u.via,{x:730,y:318});
  let ford=false;
  for(let i=0;i<600&&u.order==='move';i++){
   march.tick(dt);
   if(Terrain.kind(u)==='ford'&&u.x<735)ford=true;
  }
  assert(ford,'explicit ford was ignored');
 }

 // Adjacent opponents on opposite banks may exchange a volley but cannot
 // enter melee. Each impact is applied once, and reordering cancels wind-up.
 function across(){
  const test=new Battle(E,1);
  const a=test.units[1],v=test.units[6];
  for(const u of test.units)u.order='guard';
  Object.assign(a,{x:775,y:179});Object.assign(v,{x:704,y:179});
  a.readyAt={bow:0,gun:10};
  assert(!Terrain.clear(a,v));return {test,a,v};
 }
 {
  const {test,a,v}=across();
  test.tick(dt);const shot=a.volleys[0];
  assert(!a.contact&&!v.contact&&shot&&!shot.fired);
  for(let j=0;j<90&&!shot.resolved;j++)test.tick(dt);
  assert(shot.hit&&v.hp<v.cap&&!a.contact&&v.slowUntil>test.t);
  const hp=v.hp;test.tick(dt);assert.equal(v.hp,hp);
 }
 {
  const {test,a}=across();test.tick(dt);
  const shot=a.volleys[0];test.order(a,'move',{x:1030,y:110});
  for(let j=0;j<40;j++)test.tick(dt);
  assert(shot.cancelled&&!shot.fired&&!shot.hit);
 }
 const seen=new Set(),frames=new Set(),signals=new Set();
 const snapshot=b=>b.units.map(u=>[u.hp,u.morale,u.x,u.y,u.side,u.engaged]);
 const control=new Battle(E,1);
 // Measure at the ground anchor, independent of camera movement. Remember
 // the start of a held foot frame even across changes of upper-body pose.
 const held=[];
 let mountedSignals=0,walkingAttacks=0;

 for(let step=0;step<7300&&b.winner===null;step++){
  b.tick(dt);s.update(dt);control.tick(dt);
  if(step%100===0)assert.deepEqual(snapshot(b),snapshot(control),'visuals changed the battle');
  for(const a of s.agents){
   if(!a.life)continue;
   assert(Terrain.passable(a),'sprite on barrier '+a.key);
   assert(Terrain.clearOfTrees(a,a.rider),'sprite on trunk '+a.key);
   const m=Motion.pose(a,s.t);
   assert(Number.isInteger(m.frame)&&m.frame>=0&&m.frame<m.frames);
   if(a.lord&&m.state==='signal'){
    signals.add(a.u.id);
    if(a.u.id===1&&m.gait)mountedSignals++;
   }
   if(m.state==='attack'&&m.gait)walkingAttacks++;
   if(a.ranged&&m.state==='attack'){
    assert.equal(a.x,a.prevX);assert.equal(a.y,a.prevY);
   }
   const foot=m.foot??(m.state==='walk'||m.state==='run'?m.frame:-1);
   const start=held[a.key];
   if(!start||foot!==start.foot)held[a.key]={foot,x:a.x,y:a.y,step};
   else if(!a.fall&&step-start.step>=7){
    assert(dist(a,start)<8,'sliding '+a.u.name+' '+a.role+' '+a.key+' at '+s.t);
   }
   if(!Motion.clips[a.role]?.[m.state])continue;
   const key=[a.role,m.state,m.variant].join('/');
   seen.add(key);frames.add(key+'/'+m.frame);
  }
 }
 assert.notEqual(b.winner,null);assert.deepEqual(snapshot(b),snapshot(control));
 assert.equal(b.winner,control.winner);assert.equal(b.log.filter(e=>e.kind==='join').length,1);
 assert(b.firstCrossing);
 assert.equal(seen.size,50);assert.equal(frames.size,288);
 assert(mountedSignals>=25&&walkingAttacks>0,'missing simultaneous actions and steps');
 assert(signals.has(1)&&signals.has(6)&&signals.has(10));
 console.log('Formations: 328 actors, bridge traffic, volley timing, camera independence, 50 clips and all 288 frames passed');
})();
