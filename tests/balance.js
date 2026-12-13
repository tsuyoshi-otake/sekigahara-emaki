// Optional, repeatable full-battle sample. Hash each index independently:
// consecutive outputs of the battle RNG would reuse most departure times.
;(()=>{
 const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
 const terrain=process.argv.includes('--fields')?Farmland:OpenPlain;
 const result={east:0,west:0,draw:0,joinedWinner:0};
 const seeds=new Set();
 const first=process.argv.includes('--holdout')?256:0;
 for(let i=first;i<first+256;i++){
  const seed=createHash('sha256').update('sekigahara-'+i).digest().readUInt32BE();
  assert(!seeds.has(seed));
  seeds.add(seed);
  const b=new Battle(E,1,seed,terrain);
  while(b.winner===null&&b.t<240)b.tick(1/30);
  assert.notEqual(b.winner,null);
  result[b.winner===E?'east':b.winner===W?'west':'draw']++;
  if(b.winner&&b.winner===b.units[10].side)result.joinedWinner++;
 }
 console.log('Standard autoplay',terrain===OpenPlain?'plain':'fields',first,'to',first+seeds.size-1,result);
 // A broad regression guard on this fixed sample, not a historical estimate.
 for(const side of ['east','west']){
  const rate=result[side]/seeds.size;
  assert(rate>=.4&&rate<=.6,side+' autoplay win rate '+rate);
 }
})();
