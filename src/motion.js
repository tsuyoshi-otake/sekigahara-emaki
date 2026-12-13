// A frame index is a function of simulated time and events. No wall clock or
// random numbers here: switching camera, speed or style never restarts a clip.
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
 function pose(a,t){
  const role=a.lord?'horse':a.role,u=a.u;
  // Upper-body events have a clock of their own. Keep feet and hooves
  // on the same distance-based cycle across the start and end of a gesture.
  const use=(state,variant,phase)=>{
   const m=clip(role,state,variant,phase);
   if(a.gait&&state!=='walk'&&state!=='run'&&!a.fall){
    m.gait=a.gait;m.foot=Math.floor(a.walk%1*8);
   }
   return m;
  };
  if(a.fall){
   // Finish the recoil already in progress, then collapse without turning.
   const recoil=.24,elapsed=a.run-(a.shock?recoil*Math.max(.25,a.shock):0);
   return elapsed<0?use('react',a.reaction,1+elapsed/recoil):use('fall',0,elapsed/.63);
  }
  if(a.flight&&a.lord&&u.id===9&&a.run<1.1)return use('signal',0,a.run/1.1);
  if(a.flight)return a.gait?use('run',0,a.walk%1):use('idle',0,0);
  const ago=t-u.signalAt;
  if(a.lord&&ago<1.35)return use('signal',0,ago/1.35);
  if(a.role==='drum'&&u.buff>0&&ago<2)return use('signal',0,ago*2%1);
  if(a.bearer&&ago<.95||a.role==='runner'&&t-a.bowAt<.75)
   return use('signal',0,a.bearer?ago/.95:(t-a.bowAt)/.75);
  if(a.volley&&!a.volley.cancelled&&t-a.volley.start<.80)
   return use('attack',a.variantIndex,(t-a.volley.start+.00001)/.8);
  if(a.shock>0)return use('react',a.reaction,1-a.shock);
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
 const footKey=m=>m.gait?'~'+m.gait+m.foot:'';
 return {clips,pose,footKey};
})();
