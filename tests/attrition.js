// Optional full runs of both battlefields. Count departures once per actor,
// independently of the time a fallen body or fleeing survivor stays on screen.
;(()=>{
 const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
 const dt=1/30,seeds=[0];
 for(let i=0;i<4;i++)seeds.push(createHash('sha256').update('sekigahara-'+i).digest().readUInt32BE());
 const sample=()=>({falls:0,withdrawals:0,midFalls:0,midWithdrawals:0});
 const total=sample();
 for(const terrain of [OpenPlain,Farmland]){
  const result=sample();
  for(const seed of seeds){
   const b=new Battle(E,1,seed,terrain),s=new Procession(b);
   const seen=new Set();
   for(let step=0;b.winner===null&&step<7300;step++){
    b.tick(dt);s.update(dt);
    for(const a of s.agents){
     if(!a.flight||seen.has(a))continue;
     seen.add(a);
     result[a.fall?'falls':'withdrawals']++;
     if(step>=60*30&&step<90*30)result[a.fall?'midFalls':'midWithdrawals']++;
    }
   }
   assert.notEqual(b.winner,null);
   assert.equal(seen.size+s.remaining.reduce((a,b)=>a+b,0),s.agents.length);
  }
  console.log(terrain===OpenPlain?'plain':'fields',result);
  for(const key of Object.keys(total))total[key]+=result[key];
  assert(result.falls>3*result.withdrawals&&result.withdrawals>0);
  assert(result.midFalls>result.midWithdrawals);
 }
 console.log('10 battles, mid = seconds 60–90',total);
})();
