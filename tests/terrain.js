// Run after engine.js and terrain.js. No DOM or canvas needed.
;(()=>{
 const assert=require('node:assert/strict');
 const p=(x,y)=>({x,y}),T=Terrain;
 const examples={
  plain:p(913,200),river:p(750,187),bridge:p(750,214),ford:p(730,318),
  forest:p(453,225),hill:p(750,548),fence:p(375,344),rock:p(1000,548)
 };
 for(const [kind,point] of Object.entries(examples)){
  assert.equal(T.kind(point),kind);
  const free=!['river','fence','rock'].includes(kind);
  assert.equal(T.passable(point),free);
  assert.equal(T.speed(point)>0,free);
  assert(T.passable(T.snap(point)));
 }
 for(const crossing of T.crossings){
  const {x,y,halfWidth:w,halfHeight:h}=crossing;
  for(const dy of [-h,0,h])assert(T.clear(p(x-w,y+dy),p(x+w,y+dy)));
  for(const dy of [-h-1,h+1])assert(!T.clear(p(x-w,y+dy),p(x+w,y+dy)));
 }
 assert(!T.clear(p(400,500),p(500,450))); // Rock, with both endpoints free.
 assert(!T.clear(p(375,310),p(375,390))); // No tunnelling through a thin fence.
 assert(!T.visible(p(965,549),p(1040,549)));
 assert(!T.visible(p(400,220),p(540,220)));
 assert(T.visible(p(453,220),p(470,220)));
 assert(T.visible(p(680,165),p(810,165)));
 assert(!T.clear(p(680,165),p(810,165)));
 assert(T.speed(examples.plain,true)>T.speed(examples.plain));
 for(const area of ['ford','forest','hill'])assert(T.speed(examples[area],true)<T.speed(examples[area]));
 assert.deepEqual(T.snap(p(-10,777)),p(72,595));
 assert.deepEqual(T.snap(p(1600,0),true),p(1480,56));
 const bank=T.snap(p(732,90));
 assert(T.passable(bank)&&bank.y===90&&bank.x>732&&bank.x<733);
 // A crowd correction pushed Ii onto the river boundary at 45.67 seconds.
 const shore=p(758.2556364220263,170.01252538227567);
 const edge=p(758.2556364220128,170.01252538225054);
 assert(T.passable(shore)&&!T.passable(edge));
 assert(!T.clear(shore,edge)&&!T.clear(edge,shore));

 function check(a,b,mounted){
  const path=T.route(a,b,mounted);
  assert.deepEqual(path.at(-1),T.snap(b));
  let last=a;
  for(const q of path){
   assert(T.passable(q));
   assert.deepEqual(T.snap(q),q);
   assert(T.clear(last,q)&&T.clear(q,last),JSON.stringify({last,q,path}));
   last=q;
  }
  return path;
 }
 // A foot column may choose the ford. A cavalry column saves time by going south.
 const left=p(670,310),right=p(794,310);
 assert.deepEqual(check(left,right,false),[right]);
 assert(check(left,right,true).some(q=>q.y>363));
 assert(check(p(610,155),p(890,155),false).some(q=>T.kind(q)==='bridge'));
 const spawns=ROSTER.map(row=>p(row[3],row[4]));
 for(const a of spawns){
  assert(T.passable(a));
  for(const b of spawns)for(const mounted of [false,true])check(a,b,mounted);
 }

 // Repeated calls use the same actor to exercise cache invalidation at corners.
 let seed=1337;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const sample=()=>p(random()*1500,random()*650);
 for(let i=0;i<300;i++){
  const mounted=i%2===0,target=sample();
  check(T.snap(sample()),target,mounted);
  const actor=T.snap(sample(),true),goal=T.snap(target,true);
  for(let t=0;t<800&&dist(actor,goal)>.01;t++){
   const q=T.step(actor,goal,mounted);
   assert(T.clear(actor,q));
   const k=Math.min(1,3/dist(actor,q));
   actor.x+=(q.x-actor.x)*k;actor.y+=(q.y-actor.y)*k;
  }
  assert(dist(actor,goal)<.01,'actor failed to reach '+JSON.stringify(goal));
 }
 console.log('Terrain: starting positions, crossings, forest sight, travel times and 300 seeded journeys passed');
})();
