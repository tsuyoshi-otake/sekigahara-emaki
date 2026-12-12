// Drive the film clock independently from the simulation, as in main.js.
;(()=>{
 const assert=require('node:assert/strict');
 // Contact that lasts for just one tick must not flip the visible caption;
 // an actual change in formation must still reach the viewer.
 {
  const b=new Battle(E,1),scene={b,resumeShot:true},u=b.units[6];
  Object.assign(u,{contact:true,engaged:1});
  const label=t=>emakiCamera(scene,t,1280,720).caption.sub;
  assert.equal(label(6),'西軍交戦中');
  u.contact=false;
  assert.equal(label(6.03),'西軍交戦中');
  for(let i=1;i<=30;i++)label(6.03+i/30);
  assert.equal(label(7.04),'西軍布陣');
  u.contact=true;
  assert.equal(label(7.07),'西軍布陣');
  assert.equal(label(7.4),'西軍交戦中');
 }
 for(const fps of [30,60])for(const speed of [1,2,4]){
  const b=new Battle(E,1),scene={b,resumeShot:speed!==1};
  let tick=0,previous=null,peak=0,captionChanges=0,samples=0;
  for(let frame=0;b.winner===null;frame++){
   const time=frame/fps;
   while(tick<Math.floor(frame*speed*30/fps)&&b.winner===null){
    b.tick(1/30);tick++;
   }
   const v=emakiCamera(scene,time,1280,720);
   // Sound and rendering may read the same camera at the same timestamp.
   const repeat=emakiCamera(scene,time,1280,720);
   assert.equal(repeat.ox,v.ox);assert.equal(repeat.oy,v.oy);
   assert.equal(repeat.caption.sub,v.caption.sub);
   const cap=v.caption;
   // Changes of scene, the river crossing and the alliance get deliberate cuts.
   const shot=b.t-b.units[10].joinAt<5?'join':
    b.firstCrossing&&b.t-b.firstCrossing.time<3.8?'crossing':cap.shot;
   if(previous?.shot===shot){
    const p=v.point(previous.center),d=Math.hypot(p.x-640,p.y-360);
    peak=Math.max(peak,d);
    assert(d<600/fps,'Camera jumped '+d+'px at '+time+'s ('+speed+'x, '+fps+' fps)');
    if(speed===1&&time>=49.2&&time<=50.9){
     assert.equal(cap.head,b.units[6].name);
     samples++;
     if(previous.sub!==cap.sub)captionChanges++;
    }
   }
   previous={shot,center:v.inverse(640,360),sub:cap.sub};
  }
  if(speed===1){
   assert(samples>=fps,'Missing engagement sequence');
   assert(captionChanges<=1,'Alternating engagement captions');
  }
  console.log('Camera '+speed+'x at '+fps+' fps: max pan '+peak.toFixed(2)+'px/frame');
 }
})();
