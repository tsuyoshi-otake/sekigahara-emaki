// Both player sides, all three difficulty levels, and five command policies.
;(()=>{
 const assert=require('node:assert/strict');
 for(const terrain of [OpenPlain,Farmland])for(const s of [E,W])for(const diff of [0,1,2]){
  for(const tactic of ['auto','pact','buff','attack','guard']){
   const b=new Battle(s,diff,0,terrain),allies=b.units.filter(u=>u.side===s&&!u.inactive);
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
     if(u.side===s&&!u.inactive&&u.contact&&u.hp&&!u.cool)assert(b.order(u,'buff'));
    }
    b.tick(1/30);
    assert(b.t>0&&b.t<=240);
    for(const u of b.units){
     assert(Number.isFinite(u.x)&&Number.isFinite(u.y)&&b.terrain.passable(u));
     assert(u.hp>=0&&u.hp<=u.cap&&u.morale>=0&&u.morale<=100);
    }
    const side=b.units[10].side;
    if(b.t<120)assert.equal(side,0);
    else if(b.pact)assert.equal(side,s);
    else assert.equal(side,E);
    for(const id of matsuo)assert.equal(b.units[id].side,side);
   }
   assert.equal(b.log.filter(e=>e.kind==='join').length,Number(b.t>=120));
   assert.equal(b.log.filter(e=>e.kind==='end').length,1);
   assert(b.t===240||!b.me.hp||!b.foe.hp);
   assert([W,0,E].includes(b.winner));
   console.log(terrain===OpenPlain?'原野':'田畑',army(s),diff,tactic,b.winner===s?'Win':b.winner?'Loss':'Draw',clock(b.t),b.total(E),b.total(W),b.reason);
  }
 }
})();

// The opening varies by seed, independently of the side being watched.
;(()=>{
 const assert=require('node:assert/strict');
 const b=new Battle(E,1,0x12345678);
 assert.equal(b.units.length,28);
 assert.equal(b.total(E),BATTLE_ROSTER.reduce((n,row)=>n+(row[1]===E?row[2]:0),0));
 assert.equal(b.total(W),BATTLE_ROSTER.slice(0,26).reduce((n,row)=>n+(row[1]===W?row[2]:0),0));
 assert.equal(b.units[0].departAt,90);
 for(const id of [1,14])assert.equal(b.units[id].departAt,0);
 for(const id of [2,3,4,6,7,8])assert(b.units[id].departAt>0&&b.units[id].departAt<90);
 b.tick(1/30);
 assert(b.units[1].moving&&b.units[14].moving);
 for(const id of [0,2,5,9,10,26,27])assert(!b.units[id].moving);
 assert(!b.order(b.me,'attack',b.units[26]));
 assert(!new Battle(W).order(b.units[26],'move',{x:700,y:380}));
 for(const [id,order] of [[2,'move'],[3,'attack']]){
  const u=b.units[id];
  assert(!u.moving&&b.t<u.departAt);
  assert(b.order(u,order,b.foe));
  b.tick(1/30);
  assert(u.moving&&b.t<u.departAt);
 }

 function autoplay(side,seed,terrain){
  const game=new Battle(side,1,seed,terrain);
  while(game.winner===null&&game.t<240)game.tick(1/30);
  assert.notEqual(game.winner,null);
  return {winner:game.winner,time:game.t,units:game.units.map(u=>[u.departAt,u.side,u.x,u.y,u.hp,u.morale])};
 }
 // Also sample the first four independent starts from the balance suite.
 const {createHash}=require('node:crypto');
 const seeds=[0x12345678,0xabcdef01,0xdeadbeef,0xffffffff];
 for(let i=0;i<4;i++)seeds.push(createHash('sha256').update('sekigahara-'+i).digest().readUInt32BE());
 for(const terrain of [OpenPlain,Farmland]){
  const winners=new Set();
  for(const seed of seeds){
   const result=autoplay(E,seed,terrain);
   assert.deepEqual(autoplay(W,seed,terrain),result);
   winners.add(result.winner);
  }
  assert(winners.has(E)&&winners.has(W),'Both armies should be able to win on normal difficulty');
 }
})();
