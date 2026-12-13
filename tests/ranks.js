// Logic tests using seeded formations and the same 30 Hz ticks as main.js.
;(()=>{
 const assert=require('node:assert/strict'),dt=1/30;
 const b=new Battle(E,1),s=new Procession(b);
 const maps=[OpenPlain,Farmland];
 // Display interpolation must never advance or mutate the simulation.
 const actor=Object.freeze({prevX:50,prevY:80,x:60,y:76});
 assert.deepEqual(displayPosition(actor,0),{x:50,y:80});
 assert.deepEqual(displayPosition(actor,.5),{x:55,y:78});
 assert.equal(displayPosition(actor,1),actor);
 assert.deepEqual(displayPosition({x:60,y:76},.5),{x:60,y:76});
 assert.equal(s.units.length,b.units.length);
 assert.equal(s.agents.length,b.units.reduce((n,u)=>n+u.troops.list.length,0));
 assert(s.agents.length>=1600,'lost the full-field crowd');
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
 for(const terrain of maps){
  const test=new Battle(E,1,0,terrain),scene=new Procession(test),ii=test.units[1];
  // Suppress hostile pressure for this stationary drill. Adjacent
  // battle lines can otherwise respond to incoming volleys while guarding.
  for(const u of test.units){
   u.order='guard';
   if(u.side===W)u.inactive=true;
  }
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
  const riders=scene.units[ii.id].filter(a=>a.rider),start={x:riders[0].x,y:riders[0].y};
  assert(test.order(ii,'move',{x:ii.x-90,y:ii.y}));
  for(let i=0;i<300&&ii.order==='move';i++)tick();
  assert(ii.order==='guard'&&dist(riders[0],start)>40);
  for(let i=0;i<60;i++)tick(); // Let the rear ranks catch up.
  stationary(riders);
 }

 // The rear ranks turn with the front. A flanker can push the archer
 // away from his slot, but must not override a player's movement order.
 for(const terrain of maps){
  const test=new Battle(E,1,0,terrain),scene=new Procession(test);
  const u=test.units[1],enemy=test.units[6],unit=scene.units[u.id];
  const bow=unit.find(a=>a.role==='bow'),gun=unit.find(a=>a.role==='gun');
  Object.assign(u,{x:960,y:360,contact:true,engaged:enemy.id});
  Object.assign(enemy,{x:960,y:280});
  for(const a of [bow,gun])Object.assign(a,{x:960,y:399,dy:0,depth:a===bow?-45:-23});
  const archer=scene.destination(bow,dt),musketeer=scene.destination(gun,dt);
  assert(archer.y<=u.y+u.width&&archer.y>musketeer.y&&musketeer.y>u.y);
  assert.equal(archer.x,u.x);
  const flank=scene.units[enemy.id].find(a=>a.melee);
  Object.assign(flank,{x:915,y:399});scene.matchFighters();
  assert.equal(bow.threat,flank);
  assert(scene.destination(bow,dt).x>archer.x+20);
  assert(test.order(u,'move',{x:1020,y:360}));
  assert.deepEqual(scene.destination(bow,dt),{x:1005,y:360});
 }

 // Only the involved columns and the two stationary headquarters are
 // present on this drill field. The other formations must not occupy a
 // scripted start, reserved waypoint, or exit in the path being tested.
 function drill(terrain,...ids){
  const test=new Battle(E,1,0,terrain);
  for(const u of test.units){
   u.order='guard';
   if(u.leader)u.inactive=true;
   else if(!ids.includes(u.id))u.hp=0;
  }
  return test
 }
 function noOverlap(a,b){
  assert(Front.gapX(a,b)>=5-1e-6||Front.gapY(a,b)>=4-1e-6,'columns crossed');
 }

 // Two allied columns must be able to exchange sides via the same landmark.
 const road={x:746,y:447};
 for(const y of [443,447,451]){
  const swap=drill(Farmland,1,2);
  const left=swap.units[2],right=swap.units[1];
  Object.assign(left,{x:560,y});Object.assign(right,{x:930,y});
  for(const [unit,x] of [[left,930],[right,560]]){
   assert(swap.order(unit,'move',road));
   assert(swap.order(unit,'move',{x,y}));
   assert.deepEqual(unit.via,road);
  }
  for(let j=0;j<1800&&(left.order==='move'||right.order==='move');j++){swap.tick(dt);noOverlap(left,right)}
  assert(left.x>926&&right.x<564);
  assert([left,right].every(u=>u.order==='guard'&&u.signal==='guard'&&!u.via));
 }

 // Four companies approach the same road point from different directions.
 {
  const test=drill(Farmland,1,2,3,4);
  const paths=[[980,428,567,326],[581,163,908,267],[744,590,746,195],[461,315,1035,352]];
  paths.forEach(([x,y,gx,gy],i)=>{
   const u=test.units[i+1];Object.assign(u,{x,y});
   test.order(u,'move',road);test.order(u,'move',{x:gx,y:gy});
   assert.deepEqual(u.via,road);
  });
  for(let step=0;step<1800;step++){
   test.tick(dt);
   for(let i=1;i<=4;i++)for(let j=i+1;j<=4;j++)noOverlap(test.units[i],test.units[j]);
  }
  assert(test.units.slice(1,5).every(u=>u.hp&&!u.via),'cross traffic gridlock');
 }

 // Road and brook waypoints use the selected spot, not the centre of a tile.
 for(const waypoint of [{x:703,y:454},{x:236,y:532}]){
  const march=drill(Farmland,1),u=march.units[1],goal={x:815,y:190};
  // A second order on the plain replaces the previous destination,
  // even if another live match would use it as a waypoint.
  const open=new Battle(),unit=open.units[1];
  assert(open.order(unit,'move',waypoint));
  assert(open.order(unit,'move',goal));
  assert.equal(unit.via,null);
  assert.deepEqual(unit.path,[goal]);
  assert(march.order(u,'move',waypoint));
  assert(march.order(u,'move',goal));
  assert.deepEqual(u.via,waypoint);
  assert.deepEqual(u.path.at(-1),waypoint);
  assert.deepEqual(u.afterVia.at(-1),goal);
  let nearest=Infinity;
  for(let i=0;i<3000&&u.order==='move';i++){
   march.tick(dt);
   nearest=Math.min(nearest,dist(u,waypoint));
  }
  assert(nearest<=3,'explicit waypoint was ignored');
  assert(!u.via&&u.order==='guard'&&dist(u,goal)<=3);
 }
 {
  const march=new Battle(E,1,0,Farmland),u=march.units[1];
  march.order(u,'move',road);march.order(u,'attack',march.foe);
  assert.deepEqual(u.via,road);
  march.order(u,'guard');assert.equal(u.via,null);
  march.order(u,'move',{x:708,y:317});march.order(u,'move',road);
  assert.equal(u.via,null,'ordinary movement target became a waypoint');
 }

 // Adjacent opponents across a fence may exchange a volley but cannot
 // enter melee. Each impact is applied once, and reordering cancels wind-up.
 function across(){
  const test=drill(Farmland,1,6);
  const a=test.units[1],v=test.units[6];
  Object.assign(a,{x:375,y:318});Object.assign(v,{x:375,y:379});
  a.readyAt={bow:0,gun:10};
  assert(!test.terrain.clear(a,v)&&test.terrain.visible(a,v));return {test,a,v};
 }
 {
  const {test,a,v}=across();
  test.tick(dt);const shot=a.volleys[0];
  assert(!a.contact&&!v.contact&&shot&&!shot.fired);
  for(let j=0;j<90&&!shot.resolved;j++)test.tick(dt);
  assert(shot.hit&&v.hp<v.cap&&!a.contact&&v.slowUntil>test.t);
  const hp=v.hp;test.tick(dt);assert.equal(v.hp,hp);
  assert.equal(test.firstContact,null);
 }
 {
  const {test,a}=across();test.tick(dt);
  const shot=a.volleys[0];test.order(a,'move',{x:1030,y:110});
  for(let j=0;j<40;j++)test.tick(dt);
  assert(shot.cancelled&&!shot.fired&&!shot.hit);
 }
 // The former centre line must allow contact even away from the road.
 for(const terrain of maps){
  const test=drill(terrain,1,6),a=test.units[1],v=test.units[6];
  Object.assign(a,{x:750+a.depth+4,y:179});Object.assign(v,{x:750-v.depth-4,y:179});
  noOverlap(a,v);
  test.tick(dt);
  assert(a.contact&&v.contact);
  assert.equal(test.firstContact.time,test.t);
  assert([a.id,v.id].includes(test.firstContact.id));
  test.tick(dt);assert.equal(test.firstContact.time,dt);
 }
 function checkAnimation(b,s){
  const seen=new Set(),frames=new Set(),signals=new Set();
  function record(a,m){
   if(!Motion.clips[a.role]?.[m.state])return;
   const key=[a.role,m.state,m.variant].join('/');
   seen.add(key);frames.add(key+'/'+m.frame);
  }
  const snapshot=b=>b.units.map(u=>[u.hp,u.morale,u.x,u.y,u.side,u.engaged]);
  const control=new Battle(E,1,0,b.terrain);
  // Measure at the ground anchor, independent of camera movement. Remember
  // the start of a held foot frame even across changes of upper-body pose.
  const held=[];
  let mountedSignals=0,walkingAttacks=0;
  let fallen=0,fled=0,withdrawn=0,midFalls=0,midFlights=0;
  const seenShots=new Set();

  for(let step=0;step<7300&&b.winner===null;step++){
   b.tick(dt);s.update(dt);control.tick(dt);
   if(step%100===0)assert.deepEqual(snapshot(b),snapshot(control),'visuals changed the battle');
   const struck=new Set();
   for(const shot of s.shots){
    // Inspect actual positions at release, independently of the rank index.
    if(Math.abs(shot.start-s.t)<1e-6){
     for(const enemy of s.agents){
      if(!enemy.melee||enemy.flight||enemy.u.inactive||enemy.u.side!==-shot.a.u.side)continue;
      if((enemy.x-shot.x)**2+(enemy.y-shot.y)**2<41**2)
       assert(!b.terrain.clear(enemy,shot),'rear rank fired under immediate pressure');
     }
    }
    if(!shot.struck||seenShots.has(shot))continue;
    seenShots.add(shot);
    if(shot.role==='bow'){
     const arrows=shot.struck.lodged;
     assert(arrows.length>0&&arrows.length<=2&&shot.struck.lastImpact.time===s.t,'arrow lost on contact');
    }
    assert(!struck.has(shot.struck),'duplicate impact on the same soldier');
    struck.add(shot.struck);
    assert(shot.event.hit&&Math.abs(s.t-shot.impact)<=dt);
    assert(dist(shot.end,shot.struck)<21,'reaction far from impact');
   }
   for(const a of s.agents){
    if(!a.life)continue;
    if(a.flight&&a.run===dt){
     if(a.fall)fallen++;else if(a.u.hp)fled++;else withdrawn++;
     if(step>=1800&&step<2700){
      if(a.fall)midFalls++;else midFlights++;
     }
    }
    assert(b.terrain.passable(a),'sprite on barrier '+a.key);
    assert(b.terrain.clearOfTrees(a,a.rider),'sprite on trunk '+a.key);
    const m=Motion.pose(a,s.t);
    if(a.fighting){
     assert.equal(a.row,0,'reserve left its post');
     assert(!a.peel&&!a.closing,'attack during relief');
     assert(a.u.contacts.includes(a.foe.u.id),'attacked beyond the company contact');
    }
    if(a.struckAt===s.t)assert.equal(m.state,'attack','impact during recoil');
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
    record(a,m);
   }
  }
  assert.notEqual(b.winner,null);assert.deepEqual(snapshot(b),snapshot(control));
  // Morale can send the whole surviving company off the field at once.
  // Keep the 3:1 threshold for losses *within* a company that is fighting.
  assert(seenShots.size>0&&fallen>3*fled&&withdrawn>0,'individual losses and company withdrawals');
  assert.equal(fallen+fled+withdrawn+s.remaining.reduce((a,b)=>a+b,0),s.agents.length);
  assert(midFalls>=midFlights&&midFalls>0,'excessive withdrawals 60–90s');
  const settled=new Set(s.fallen);
  assert.equal(settled.size,s.fallen.length);
  assert(s.fallen.every(a=>a.fall&&a.flight&&!a.life&&a.run>=1));
  assert.equal(settled.size+s.agents.filter(a=>a.fall&&a.life).length,fallen);
  assert.equal(b.winner,control.winner);assert.equal(b.log.filter(e=>e.kind==='join').length,1);
  assert(b.firstContact&&b.firstContact.time>0&&b.firstContact.time<b.units[10].joinAt);
  // A different route can end a battle before a rare reaction is played.
  // Supplement only clip coverage; the full seed-zero checks above still apply.
  for(let seed=1;seed<=3&&frames.size<288;seed++){
   const battle=new Battle(E,1,seed,b.terrain),scene=new Procession(battle);
   while(battle.winner===null&&battle.t<240&&frames.size<288){
    battle.tick(dt);scene.update(dt);
    for(const a of scene.agents)if(a.life)record(a,Motion.pose(a,scene.t));
   }
  }
  assert.equal(seen.size,50);assert.equal(frames.size,288);
  assert(mountedSignals>=25&&walkingAttacks>0,'missing simultaneous actions and steps');
  assert(signals.has(1)&&signals.has(6)&&signals.has(10));
 }
 checkAnimation(b,s);
 const fields=new Battle(E,1,0,Farmland);
 checkAnimation(fields,new Procession(fields));
 console.log('Formations: both maps, '+s.agents.length+' actors, waypoint traffic, volley timing, camera independence, 50 clips and all 288 frames passed');
})();
