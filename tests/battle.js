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

// The opening varies by seed, independently of the side being watched.
;(()=>{
 const assert=require('node:assert/strict');
 const b=new Battle(E,1,0x12345678);
 for(const side of [E,W]){
  assert.equal(b.total(side),32000);
  const leader=b.units[general(side)];
  assert.equal(b.total(side)-leader.hp,21500);
  assert.equal(leader.departAt,110);
 }
 for(const id of [1,6,10])assert.equal(b.units[id].departAt,0);
 for(const id of [2,3,4,7,8,9])assert(b.units[id].departAt>=0&&b.units[id].departAt<4);
 b.tick(1/30);
 assert(b.units[1].moving&&b.units[6].moving);
 assert(!b.units[10].moving);
 for(const [id,order] of [[2,'move'],[3,'attack']]){
  const u=b.units[id];
  assert(!u.moving&&b.t<u.departAt);
  assert(b.order(u,order,b.foe));
  b.tick(1/30);
  assert(u.moving&&b.t<u.departAt);
 }

 function autoplay(side,seed){
  const game=new Battle(side,1,seed);
  while(game.winner===null&&game.t<240)game.tick(1/30);
  assert.notEqual(game.winner,null);
  return {winner:game.winner,time:game.t,units:game.units.map(u=>[u.departAt,u.side,u.x,u.y,u.hp,u.morale])};
 }
 const winners=new Set();
 for(const seed of [0x12345678,0xabcdef01,0xdeadbeef,0xffffffff]){
  const result=autoplay(E,seed);
  assert.deepEqual(autoplay(W,seed),result);
  winners.add(result.winner);
 }
 assert(winners.has(E)&&winners.has(W),'Both armies should be able to win on normal difficulty');
})();
