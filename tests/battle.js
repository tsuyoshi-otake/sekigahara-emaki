// Both player sides, all three difficulty levels, and five command policies.
;(()=>{
 const assert=require('node:assert/strict');
 for(const s of [E,W])for(const diff of [0,1,2]){
  for(const tactic of ['auto','pact','buff','attack','guard']){
   const b=new Battle(s,diff),allies=b.units.filter(u=>u.side===s);
   if(tactic==='pact'){
    const before=b.me.hp;
    assert(b.negotiate()&&!b.negotiate());
    assert.equal(b.me.hp,before-2000);
   }
   for(const u of allies){
    if(tactic==='attack')assert(b.order(u,'attack',b.foe));
    if(tactic==='guard')assert(b.order(u,'guard'));
   }
   while(b.winner===null){
    if(tactic==='buff')for(const u of b.units){
     if(u.side===s&&u.contact&&u.hp&&!u.cool)assert(b.order(u,'buff'));
    }
    b.tick(1/30);
    assert(b.t>0&&b.t<=240);
    for(const u of b.units){
     assert(Number.isFinite(u.x)&&Number.isFinite(u.y)&&Terrain.passable(u));
     assert(u.hp>=0&&u.hp<=u.cap&&u.morale>=0&&u.morale<=100);
    }
    const side=b.units[10].side;
    if(b.t<120)assert.equal(side,0);
    else if(b.pact)assert.equal(side,s);
    else assert(side===E||side===W);
   }
   assert.equal(b.log.filter(e=>e.kind==='join').length,Number(b.t>=120));
   assert.equal(b.log.filter(e=>e.kind==='end').length,1);
   assert(b.t===240||!b.me.hp||!b.foe.hp);
   assert([W,0,E].includes(b.winner));
   console.log(army(s),diff,tactic,b.winner===s?'Win':b.winner?'Loss':'Draw',clock(b.t),b.total(E),b.total(W),b.reason);
  }
 }
})();
