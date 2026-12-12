const assert=require('assert');
for(let s of [1,-1])for(let diff of [0,1,2]){
 for(let tactic of ['auto','pact','buff','attack','guard']){
 let b=new Battle(s,diff);
 if(tactic==='pact')assert(b.negotiate()&&!b.negotiate());
 b.units.filter(u=>u.side===s).forEach(u=>{
 if(tactic==='attack')b.order(u,'attack',b.foe);
 if(tactic==='guard')b.order(u,'guard')});
 while(b.winner===null){
 if(tactic==='buff')b.units.filter(u=>u.side===s&&u.contact&&!u.cool).forEach(u=>b.order(u,'buff'));
 b.tick(1/30);
 assert(b.units.every(u=>[u.hp,u.x,u.y,u.morale].every(isFinite)));
 assert(b.t<241);
 }
 console.log(army(s),diff,tactic,b.winner===s?'Win':'Loss',clock(b.t), b.total(1),b.total(-1),b.reason)
 }}
