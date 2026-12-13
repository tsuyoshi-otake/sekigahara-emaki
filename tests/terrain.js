// Run after engine.js and terrain.js. No DOM or canvas needed.
;(()=>{
 const assert=require('node:assert/strict');
 const p=(x,y)=>({x,y}),original=new Battle(),fields=new Battle(E,1,0,Farmland);
 const plain=original.terrain,T=fields.terrain;
 assert.equal(plain,OpenPlain);
 assert.equal(T,Farmland);
 const examples={
  plain:p(750,214),road:p(746,447),stream:p(234,532),paddy:p(708,317),
  forest:p(453,225),hill:p(750,548),fence:p(375,344),rock:p(1000,548)
 };
 for(const [kind,point] of Object.entries(examples)){
  assert.equal(T.kind(point),kind);
  const free=!['fence','rock'].includes(kind);
  assert.equal(T.passable(point),free);
  assert.equal(T.speed(point)>0,free);
  assert(T.passable(T.snap(point)));
  // Sites that only exist on the farmland map must have no hidden effects.
  assert.equal(plain.kind(point),'plain');
  assert(plain.passable(point)&&plain.visible(examples.plain,point));
  assert(!original.march.waypoint(point));
  assert.equal(fields.march.waypoint(point),kind==='road'||kind==='stream');
  for(const mounted of [false,true]){
   assert.equal(plain.speed(point,mounted),T.speed(examples.plain,mounted));
   assert.deepEqual(plain.route(examples.plain,point,mounted),[point]);
  }
 }
 for(const tree of T.trees){
  assert(plain.clearOfTrees(tree,true));
  assert.deepEqual(plain.placeActor(tree,true),tree);
 }
 // There is no continuous barrier down the centre. The original crossing
 // locations and the intervening ground must all allow passage.
 for(let y=90;y<=420;y+=2){
  assert(T.clear(p(620,y),p(880,y))&&T.clear(p(880,y),p(620,y)));
 }
 for(const {kind,points} of T.features){
  if(!['road','paddy','stream'].includes(kind))continue;
  const middle=points.reduce((q,v)=>p(q.x+v.x/points.length,q.y+v.y/points.length),p(0,0));
  assert.equal(T.kind(middle),kind,'painted parcel and walking surface disagree');
  assert(T.clear(points[0],points[2]));
 }
 assert(!T.clear(p(400,500),p(500,450))); // Rock, with both endpoints free.
 assert(!T.clear(p(375,310),p(375,390))); // No tunnelling through a thin fence.
 assert(!T.visible(p(965,549),p(1040,549)));
 assert(!T.visible(p(400,220),p(540,220)));
 assert(T.visible(p(453,220),p(470,220)));
 assert(T.visible(p(680,165),p(810,165)));
 for(const mounted of [false,true]){
  const pace=T.speed(examples.plain,mounted);
  assert(T.speed(examples.road,mounted)>pace);
  for(const area of ['paddy','stream'])assert(T.speed(examples[area],mounted)<pace);
 }
 assert(T.speed(examples.plain,true)>T.speed(examples.plain));
 for(const area of ['paddy','forest','hill'])assert(T.speed(examples[area],true)<T.speed(examples[area]));
 for(const map of [plain,T]){
  assert.deepEqual(map.snap(p(-10,777)),p(72,595));
  assert.deepEqual(map.snap(p(1600,0),true),p(1480,56));
 }
 // Even tiny corrections across an obstacle edge must agree with passable().
 const outside=p(375,338-1e-10),edge=p(375,338);
 assert(T.passable(outside)&&!T.passable(edge));
 assert(!T.clear(outside,edge)&&!T.clear(edge,outside));
 assert(dist(edge,T.snap(edge))<.1);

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
 // A short route along the road should not detour onto slower ground.
 const right=p(735,447);
 for(const mounted of [false,true])assert.deepEqual(check(p(590,447),right,mounted),[right]);
 // Skirting the paddies is worth the extra distance for cavalry only.
 const west=p(670,310),east=p(890,270);
 assert.deepEqual(check(west,east,false),[east]);
 assert(check(west,east,true).some(q=>q.y<260));
 // Even a completely open straight line can be slower than a road detour.
 for(const mounted of [false,true]){
  const route=check(p(480,399),p(1004,399),mounted);
  assert(route.some(q=>T.kind(q)==='road'),'faster highway shortcut was ignored');
 }
 const spawns=fields.units.map(({x,y})=>p(x,y));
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
  const from=sample();
  check(T.snap(from),target,mounted);
  const start=plain.snap(from),end=plain.snap(target);
  assert(plain.clear(start,end)&&plain.visible(start,end));
  assert.deepEqual(plain.route(start,target,mounted),[end]);
  assert.deepEqual(plain.step(start,end,mounted),end);
  const actor=T.snap(sample(),true),goal=T.snap(target,true);
  for(let t=0;t<800&&dist(actor,goal)>.01;t++){
   const q=T.step(actor,goal,mounted);
   assert(T.clear(actor,q));
   const k=Math.min(1,3/dist(actor,q));
   actor.x+=(q.x-actor.x)*k;actor.y+=(q.y-actor.y)*k;
  }
  assert(dist(actor,goal)<.01,'actor failed to reach '+JSON.stringify(goal));
 }
 console.log('Terrain: open plain, farmland, waypoints, forest sight, travel times and 300 seeded journeys on each map passed');
})();
