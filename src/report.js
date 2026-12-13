// Original game sound. A compact noise burst, a lower, slower decay and
// filtered reflections are printed to one mono buffer per timbre. Play each
// rank as a single spatial voice even when many figures move on the same tick.
const ReportSound=(()=>{
 const banks=new WeakMap(),hz=32000;
 function paint(samples,id){
  const random=seeded(18895+id*97);
  const decay=seconds=>Math.exp(-1/(hz*seconds));
  const snap=decay(.005),body=decay(.033),air=decay(.18);
  let crack=1,weight=1,echo=0,low=0,mid=0,bass=0,dc=0;
  // Brief, uneven secondary attacks distinguish the two crowd sounds
  // from the lone sound used in the animated figure inspector.
  const voices=id===0?[]:id===1?[.024,.041,.078]:[.016,.037,.054,.098];
  let next=0;
  for(let i=0;i<samples.length;i++){
   if(next<voices.length&&i>=voices[next]*hz){
    crack=.76+.22*random();weight+=.45;next++
   }
   const noise=2*random()-1;
   mid+=.34*(noise-mid);
   low+=.078*(mid-low);
   bass+=.035*(low-bass);
   dc+=.009*(bass-dc);
   // A short descending knock at the front of the noise avoids the
   // flat hiss that a plain low-pass filter leaves on small speakers.
   const impact=i<430?2.05*Math.sin(i*(.09-.000079*i))*Math.min(1,(430-i)/60):0;
   const onset=crack*(noise*1.13+mid*.72+impact);
   const thump=weight*(2.1*mid+4*low+4.6*bass-10.7*dc);
   const tail=echo*(.22*mid+.98*low+1.63*bass-2.83*dc);
   samples[i]=(onset+thump+tail)*Math.min(1,i/12);
   crack*=snap;weight*=body;echo=echo*air+.00043*weight
  }
  // Broad, dark returns with distinct arrival times. Use the same seed
  // on each device to keep replays and the offline version consistent.
  for(const time of [.049,.092,.153,.235,.33]){
   const gap=Math.floor((time+.013*random())*hz),amount=.16/(1+time*5);
   let reflected=0;
   for(let i=gap;i<samples.length;i++){
    reflected+=.17*(samples[i-gap]-reflected);
    samples[i]+=reflected*amount
   }
  }
  for(let i=0;i<samples.length;i++){
   const x=samples[i]*.49;
   samples[i]=.9*x/Math.sqrt(1+x*x)*Math.min(1,(samples.length-i-1)/800)
  }
 }
 function buffer(ctx,name){
  let bank=banks.get(ctx);
  if(!bank){bank=new Map();banks.set(ctx,bank)}
  if(!bank.has(name)){
   const data=ctx.createBuffer(1,hz*1.2,hz);
   paint(data.getChannelData(0),Number(name.slice(-1)));
   bank.set(name,data)
  }
  return bank.get(name)
 }
 return {buffer}
})();
