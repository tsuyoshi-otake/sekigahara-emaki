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
 // Equal lengths on the map stay equal in both directions. A click on a
 // projected waypoint must still pick it after panning, zooming or rotating.
 function checkProjection(v){
  const center=v.point({x:750,y:325});
  const dx=dist(center,v.point({x:850,y:325}));
  const dy=dist(center,v.point({x:750,y:425}));
  assert(dx>0&&Math.abs(dx-dy)<1e-7,'Distorted map at '+v.w+'×'+v.h);
  for(const p of [{x:746,y:447},{x:234,y:532},{x:1400,y:98}]){
   const screen=v.point(p);
   assert(dist(v.inverse(screen.x,screen.y),p)<1e-7);
  }
 }
 // Watch an existing battle across orientation changes and switch styles at
 // each event. All four corners must stay within the gold screen.
 {
  const b=new Battle(E,1),scene={b,resumeShot:true};
  for(const [w,h] of [[1380,776],[390,844],[844,390],[800,800],[2560,720]]){
   const fixed=watchCamera(scene,0,w,h,false);
   if(w!==h)assert.equal(fixed.rotated,h>w);
   checkProjection(fixed);
   checkProjection(paintView(w,h,2.1,-w*.45,-h*.52,fixed.rotated));
   checkProjection(emakiCamera(scene,0,w,h,true));
   checkProjection(watchCamera(scene,0,w,h,true));
   for(const x of [0,MAXX])for(const y of [0,MAXY]){
    const p=fixed.point({x,y});
    assert(p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h);
   }
   b.t=12;b.firstContact={time:11,id:1};
   assert.equal(watchEvent(b).head,b.units[1].name);
   assert(watchCamera(scene,12,w,h,true).pw>w);
   assert.equal(watchCamera(scene,12,w,h,false),fixed);
   b.t=121;Object.assign(b.units[10],{side:E,joinAt:120});
   assert.equal(watchEvent(b).sub,'東軍に参戦');
   assert(watchCamera(scene,121,w,h,true).pw>w);
   assert.equal(watchCamera(scene,121,w,h,false),fixed);
   b.t=126;assert.equal(watchEvent(b),null);
   b.units[10].joinAt=-10;
   for(const [at,id,t] of [['advanceAt',0,90],['breakoutAt',9,165]]){
    b.t=b[at]=t;
    const caption=watchCamera(scene,t,w,h,true).caption;
    assert.equal(caption.head,b.units[id].name);
    assert.equal(watchCamera(scene,t,w,h,false),fixed);
    b.t+=3;assert.equal(watchEvent(b),null);
   }
  }
 }
 for(const fps of [30,60])for(const speed of [1,2,4]){
  const b=new Battle(E,1),scene={b,resumeShot:speed!==1};
  const wide=watchCamera(scene,0,1280,720,false);
  let tick=0,previous=null,peak=0,captionChanges=0,samples=0,subject=null;
  for(let frame=0;b.winner===null;frame++){
   const time=frame/fps;
   while(tick<Math.floor(frame*speed*30/fps)&&b.winner===null){
    b.tick(1/30);tick++;
   }
   const fixed=watchCamera(scene,time,1280,720,false);
   assert.equal(fixed,wide,'Gold screen projection changed at '+time);
   assert(fixed.ox===0&&fixed.oy===0&&fixed.pw===1280&&fixed.ph===720);
   const v=watchCamera(scene,time,1280,720,true);
   // Sound and rendering may read the same camera at the same timestamp.
   const repeat=watchCamera(scene,time,1280,720,true);
   assert.equal(repeat.ox,v.ox);assert.equal(repeat.oy,v.oy);
   assert.equal(repeat.caption.sub,v.caption.sub);
   const cap=v.caption;
   // Changes of scene, first contact and the alliance get deliberate cuts.
   const cue=watchEvent(b);
   const shot=cue?.zoom?'cue'+cue.unit.id:cap.shot;
   if(previous?.shot===shot){
    const p=v.point(previous.center),d=Math.hypot(p.x-640,p.y-360);
    peak=Math.max(peak,d);
    assert(d<600/fps,'Camera jumped '+d+'px at '+time+'s ('+speed+'x, '+fps+' fps)');
    if(speed===1&&time>=49.2&&time<=50.9){
     // The terrain determines which unit reaches the front. The camera
     // must keep that live subject throughout this cut.
     subject??=scene.lens.focus;
     assert(subject.hp>0&&b.units.includes(subject));
     assert.equal(cap.head,subject.name);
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
