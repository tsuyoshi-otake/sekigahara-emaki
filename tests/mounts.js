// Test the projection used by the field, including the scale of the
// nearest mounted retainer, without advancing or panning the camera.
;(()=>{
 const assert=require('node:assert/strict');
 for(const [w,h,z] of [[1500,790,1],[1500,716,1],[1280,720,2.1]]){
  const view=paintView(w,h,z,0,0);
  const b=new Battle(),s=new Procession(b);
  const ranks=s.agents.filter(a=>a.role==='horse');
  const mean=ranks.reduce((sum,a)=>sum+a.size,0)/ranks.length;
  const scale=a=>figureScale(view,a,view.point(a),0);
  for(const group of s.units){
   const a=group[0];
   if(a.u.id===8){
    assert(!a.horse,'a litter must not gallop');
    continue;
   }
   if(a.u.leader){
    const seated=scale(a);
    a.u.moving=true;
    assert(scale(a)<seated,'keep the seated camp scale');
   }
   const trooper=group.find(t=>t.role==='horse');
   assert(a.horse&&Math.abs(a.size/mean-1)<.04);
   assert(Math.abs(scale(a)/scale({...trooper,x:a.x,y:a.y})-1)<.10,'oversized '+a.u.name);
  }

  // Lead one rider in a straight line at a constant speed. Compare each
  // supporting hoof to its ground position at first contact. Discrete
  // cels allow at most one frame of displacement before the next step.
  let maxWalk=0,maxRun=0;
  for(const role of ['lord','horse'])for(const fast of [false,true]){
   const game=new Battle(),scene=new Procession(game),u=game.units[1];
   const a=scene.units[1].find(t=>t.role===role),dt=1/30;
   Object.assign(u,{x:1110,y:386,order:'move',moving:true,signalAt:1});
   Object.assign(a,{x:u.x,y:u.y,depth:0,dy:0});
   scene.agents=[a];
   const starts=[],seen=new Set();
   let samples=0;
   for(let i=0;i<130;i++){
    game.t+=dt;u.x-=(fast?43:24)*dt;scene.update(dt);
    if(i<24)continue;
    const anim=Motion.pose(a,game.t),pose=riderInk.pose(anim,a.lord?u.id:-1);
    assert.equal(anim.footFrames??anim.frames,16);
    assert.equal(pose.gallop,fast);
    seen.add(anim.foot??anim.frame);
    for(let j=0;j<4;j++){
     const foot=HorseGait.hoof(pose,j<2,j%2===0);
     if(foot.lift>0){starts[j]=null;continue}
     // Both the rider and the hoof offset must be in screen pixels.
     // Normalize their combined displacement back to world units.
     const x=(view.point(a).x-foot.reach*scale(a))/view.unit;
     if(starts[j]==null)starts[j]=x;
     const drift=Math.abs(x-starts[j]);
     if(fast)maxRun=Math.max(maxRun,drift);
     else maxWalk=Math.max(maxWalk,drift);
     assert(drift<=(fast?2.6:1.3),'sliding hoof '+role+' '+j+' at '+game.t);
     samples++;
    }
   }
   assert(samples>100&&seen.size===16);
  }
  console.log('Mounted scale and stance passed, maximum horizontal drift',maxWalk.toFixed(2),maxRun.toFixed(2));
 }
})();
