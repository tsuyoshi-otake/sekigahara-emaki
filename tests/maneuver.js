// Measure the contact edge and the path independently of the HUD. A new
// label alone must not pass for an actual turning movement.
;(()=>{
 const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),dt=1/30;
 const seed=i=>createHash('sha256').update('sekigahara-'+i).digest().readUInt32BE();
 const turned=new Set();
 for(const index of [0,6]){
  const b=new Battle(E,1,seed(index)),ii=b.units[1];
  let support=false,first=false,reformed=false,returned=false;
  while(b.t<100){
   b.tick(dt);
   for(const u of b.units){
    if(!u.hp)continue;
    const target=b.units[u.assigned];
    if(u.approach&&!u.flanking){
     assert.equal(u.approach.target,u.assigned);
     assert(u.approach.path.every(p=>sectorAt(p.y)===u.sector));
    }
    if(!target)continue;
    if([11,13].includes(u.id)&&u.contacts.includes(target.id)&&Front.gapY(u,target)>0){
     assert(Math.abs(u.y-BATTLE_ROSTER[u.id][4])>25);
     assert(target.contacts.length>=2);
     turned.add(u.id)
    }
    if(!u.contact&&u.volleys.some(v=>v.fired&&v.hit&&v.extra))support=true
   }
   if(ii.contacts.includes(7)&&Front.gapX(ii,b.units[7])>0)first=true;
   if(first&&!ii.contact&&ii.x>900)reformed=true;
   if(reformed&&ii.contacts.includes(7)&&Front.gapY(ii,b.units[7])>0)returned=true
  }
  assert(returned,'Ii failed to re-enter at a different edge');
  assert(support,'no support reached the line')
 }
 assert.deepEqual([...turned].sort(),[11,13],'the same reinforcement always went first');
 // A manual guard order must interrupt even a committed flanking march.
 const b=new Battle(E,1,seed(0)),u=b.units[11];
 while(!u.approach?.side&&b.t<35)b.tick(dt);
 assert(u.approach?.side);
 const stop={x:u.x,y:u.y};
 assert(b.order(u,'guard'));
 for(let i=0;i<150;i++)b.tick(dt);
 assert.equal(u.approach,null);
 assert.equal(u.maneuverName,'');
 assert.equal(dist(u,stop),0);
 // Reject destinations outside the sector or concealed inside another unit.
 const bounds=Maneuver.limits[u.sector];
 for(const p of [{x:u.x,y:260},b.units[3]])assert.equal(detour.route(b,u,p,bounds),null);
 console.log('Maneuvers: both north relief paths, side re-entry, support and interruption passed');
})();
