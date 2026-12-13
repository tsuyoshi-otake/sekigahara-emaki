// A frame index is a function of simulated time and events. No wall clock or
// random numbers here: switching camera, speed or style never restarts a clip.
// The foot travels one stride backwards during support. Use the same
// distances and timing for the ground clock and the four projected legs.
const HorseGait=(()=>{
 const walk={span:15.5,support:.62},run={span:18.5,support:.37};
 const frames=16;
 function cycle(fast,size){
  const {span,support}=fast?run:walk;
  return size*span/support
 }
 function hoof(m,front,near){
  if(!m.stride)return {reach:0,lift:0};
  const {support,span}=m.gallop?run:walk;
  // Four distinct contacts in a walk. At speed the hind pair leads,
  // followed by the fore pair and a short interval of suspension.
  const start=m.gallop?(front?.38:0)+(near?.14:0):(front?.25:0)+(near?0:.5);
  const phase=(m.t+1-start)%1;
  if(phase<support)return {reach:span*(.5-phase/support),lift:0};
  const swing=(phase-support)/(1-support);
  return {reach:-span*.5*Math.cos(Math.PI*swing),lift:Math.sin(Math.PI*swing)}
 }
 return {frames,cycle,hoof}
})();
const Motion=(()=>{
 const clips={
  bow:{idle:[4,4],attack:[3,8],react:[3,4]},
  gun:{idle:[4,4],attack:[3,8],react:[3,4]},
  horse:{idle:[5,6],attack:[4,10],react:[3,6]},
  spear:{idle:[3,4],attack:[3,8],react:[3,4]},
  sword:{idle:[3,4],attack:[3,8],react:[3,4]}
 };
 function clip(role,state,variant,phase){
  const [count,frames]=clips[role]?.[state]||[state==='idle'?2:1,state==='idle'?4:8];
  return {state,variant:variant%count,frame:clamp(Math.floor(phase*frames),0,frames-1),frames};
 }
 // The first close contact reads differently in silhouette. Alternate
 // later reactions to avoid repeating the same recoil in a long exchange.
 function recoilVariant(a){
  if(a.reaction%2){
   if(a.lastImpact?.kind==='cut')return 2;
   if(a.lastImpact?.kind==='thrust')return 1;
  }
  return a.reaction
 }
 function pose(a,t){
  const role=a.lord?'horse':a.role,u=a.u;
  // Upper-body events have a clock of their own. Keep feet and hooves
  // on the same distance-based cycle across the start and end of a gesture.
  const use=(state,variant,phase)=>{
   const m=clip(role,state,variant,phase);
   if(a.gait&&!a.fall){
    const frames=a.horse?HorseGait.frames:8,foot=Math.floor(a.walk%1*frames);
    if(state==='walk'||state==='run'){m.frames=frames;m.frame=foot}
    else{m.gait=a.gait;m.foot=foot;m.footFrames=frames}
   }
   return m;
  };
  if(a.fall){
   // Finish the recoil already in progress, then collapse without turning.
   const recoil=.24,elapsed=a.run-(a.shock?recoil*Math.max(.25,a.shock):0);
   return elapsed<0?use('react',recoilVariant(a),1+elapsed/recoil):use('fall',0,elapsed/.63);
  }
  if(a.flight&&a.lord&&u.id===9&&a.run<1.1)return use('signal',0,a.run/1.1);
  if(a.flight)return a.gait?use(a.horse&&a.gait===1?'walk':'run',0,a.walk%1):use('idle',0,0);
  // Preserve the hand-off to the projectile, but don't suppress an entire
  // recoil during the rest of the firing or signalling animation.
  if(a.shock>0&&(!a.volley||a.volley.cancelled||t-a.volley.start>=.4))
   return use('react',recoilVariant(a),1-a.shock);
  const ago=t-u.signalAt;
  if(a.lord&&ago<1.35)return use('signal',0,ago/1.35);
  if(a.role==='drum'&&u.buff>0&&ago<2)return use('signal',0,ago*2%1);
  if(a.bearer&&ago<.95||a.role==='runner'&&t-a.bowAt<.75)
   return use('signal',0,a.bearer?ago/.95:(t-a.bowAt)/.75);
  if(a.volley&&!a.volley.cancelled&&t-a.volley.start<.80)
   return use('attack',a.variantIndex,(t-a.volley.start+.00001)/.8);
  if(a.fighting)return use('attack',a.key+Math.floor(a.charge),a.charge%1);
  if(a.volley?.fired&&t-a.volley.start<1.15)return use('retreat',0,(t-a.volley.start-.8)/.35);
  if(a.gait)return use(a.gait===2?'run':'walk',0,a.walk%1);
  if(t-a.turnAt<.26)return use('turn',0,(t-a.turnAt)/.26);
  if(t-a.stopAt<.34)return use('stop',0,(t-a.stopAt)/.34);
  if(u.order==='guard'&&ago<1.8)return use('brace',0,ago/1.8);
  if((u.buff>0||u.signal==='join')&&ago<2)return use('rally',0,ago/2);
  const cycle=(t*.39*a.cadence+a.seed),n=clips[role]?.idle[0]||2;
  // Different starting offsets and coprime strides; never repeat a variant back-to-back.
  const variant=(a.key+Math.floor(cycle)*(a.key%2?n-1:1))%n;
  return use('idle',variant,cycle%1);
 }
 // Mixed cels need their own cache key and the full untrimmed silhouette.
 const footKey=m=>m.gait?'~'+m.gait+'-'+(m.footFrames||8)+'-'+m.foot:'';
 return {clips,pose,footKey};
})();
