// Full fixed-step replays, separate from the camera and from the report's
// sampling. A blob at any point on the map should fail the spacing checks.
;(()=>{
 const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),dt=1/30;
 const seed=i=>createHash('sha256').update('sekigahara-'+i).digest().readUInt32BE();
 const startOf=u=>({x:BATTLE_ROSTER[u.id][3],y:BATTLE_ROSTER[u.id][4]});
 const contact=(a,b)=>a.contacts.includes(b.id);
 for(const terrain of [OpenPlain,Farmland]){
  const battle=new Battle(E,1,seed(2),terrain),units=battle.units;
  const [ieyasu,ii,fukushima,,,ishida,sakon,ukita,otani,shimazu,hideaki]=units;
  const fronts=new Set();
  let flank=false,pursuit=false,yielded=false,released=false;
  for(let frame=0;frame<7200&&battle.winner===null;frame++){
   battle.tick(dt);
   const t=battle.t;
   for(const u of units){
    if(!u.hp)continue;
    if(u.inactive||!u.side||u===ieyasu&&t<90||u===shimazu&&!battle.breakout){
     assert.equal(dist(u,startOf(u)),0,u.name+' left reserve');
     if(u.inactive||!u.side)assert(!u.contact&&!u.volleys.length&&u.hp===u.cap)
    }
    if(!u.flanking&&!(battle.breakout&&(u===shimazu||u===ii)))assert.equal(sectorAt(u.y),u.sector);
    if(u.flanking){
     assert(u.rivals.every(id=>!units[id].hp),'premature flanking');
     if(u.assigned>=0&&Math.abs(u.sector-units[u.assigned].sector)===1)released=true
    }
    if(u.retreating)yielded=true;
    for(let j=0;j<u.id;j++){
     const v=units[j];
     if(!v.hp)continue;
     if(Front.gapX(u,v)<4.99999&&Front.gapY(u,v)<3.99999)
      assert.fail([t,u.name,v.name,Front.gapX(u,v),Front.gapY(u,v)].join(' '));
    }
    if(u.contact&&t===120)fronts.add(sectorAt(u.y));
   }
   if(t===10){
    assert([1,14].includes(battle.firstContact.id));
    assert(ukita.contacts.includes(1)&&ukita.contacts.includes(14));
    assert(!fukushima.contact&&ii.x<fukushima.x&&units[14].x<fukushima.x);
   }
   if(t===45){
    assert.equal(sakon.assigned,3);assert.equal(ishida.assigned,3);
    assert.equal(units[15].assigned,16);assert.equal(ukita.assigned,2);assert.equal(otani.assigned,19);
    assert(!shimazu.volleys.length)
   }
   if(t===120){
    assert.equal(clock(t),'12:00');assert.equal(battle.advanceAt,90);
    assert(ieyasu.x<startOf(ieyasu).x-180);
    assert(matsuo.every(id=>units[id].joinAt===120&&units[id].side===E));
   }
   if(contact(hideaki,otani)&&hideaki.x<otani.x&&t>120&&battle.flanks[8])flank=true;
   if(battle.breakout&&ii.assigned===shimazu.id&&ii.moving)pursuit=true;
  }
  assert.equal(fronts.size,3);
  assert(flank&&pursuit&&released&&yielded);
  assert(battle.breakoutAt>150);
  assert.equal(shimazu.outcome,'離脱');assert(shimazu.x>946&&shimazu.y>558);
  assert(units.slice(26).every(u=>u.inactive&&u.outcome==='不参戦'));
 }
 // A ruined detachment is gone even if its morale is still high. A rout
 // removes surviving men from field strength and shocks nearby allies once.
 const b=new Battle(),u=b.units[6],v=b.units[21],far=b.units[8];
 const before=v.morale,untouched=far.morale;
 u.morale=14;b.resolve(u,dt);
 assert.equal(u.outcome,'敗走');assert.equal(u.survivors,u.cap);
 assert(v.morale<before&&far.morale===untouched);
 b.t=30;b.losses[v.id]=v.hp*.97;b.resolve(v,dt);
 assert.equal(v.outcome,'壊滅');
 assert.equal(b.order(u,'guard'),false);
 console.log('Company collisions, relief, morale shocks, three sectors, reserve, flank and breakout passed');
})();
