// Use the same mono samples as Web Audio without requiring a browser.
;(()=>{
 const assert=require('node:assert/strict');
 const ctx={createBuffer(n,frames,hz){
  assert.equal(n,1);
  const pcm=new Float32Array(frames);
  return {getChannelData:()=>pcm,sampleRate:hz}
 }};
 const sounds=new Set();
 for(let i=0;i<3;i++){
  const name='report'+i,clip=ReportSound.buffer(ctx,name),a=clip.getChannelData(0);
  assert.equal(ReportSound.buffer(ctx,name),clip);
  assert(a[0]===0&&a.at(-1)===0);
  const energy=(from,to)=>a.subarray(from*clip.sampleRate,to*clip.sampleRate).reduce((e,x)=>e+x*x,0);
  assert(energy(0,.01)>1,'late or silent release');
  assert(energy(.2,.4)>energy(.9,1.1)*100,'missing decay');
  assert(a.every(x=>Number.isFinite(x)&&Math.abs(x)<1),'invalid PCM');
  sounds.add(a[100])
 }
 assert.equal(sounds.size,3);
 const played=[],mix=new FieldSound((...args)=>played.push(args));
 const scene={agents:[],hits:[],shots:[],b:{units:[]},t:0};
 const view={w:100,h:100,pw:100,point:a=>a};
 const tick=(previous,now)=>{scene.t=now;mix.tick(.01,scene,view,previous)};
 const shot=(start,x,event={},role='gun')=>({role,event,x,y:50,start,a:{key:x}});
 tick(0,.01); // Ordinary footsteps and clashes are now on cooldown.
 const rank={};
 scene.shots=[shot(.02,10,rank),shot(.02,20,rank),shot(.02,50,{},'bow'),shot(.03,87)];
 tick(.01,.034);
 assert.equal(played.length,2,'overlapping volleys should have one voice each');
 assert.match(played[0][0],/^report[12]$/);
 assert.equal(played[1][0],'report0');
 assert(played[0][2]<0&&played[1][2]>0,'left and right positions');
 assert(played.every(([,gain,,rate,delay])=>gain>0&&rate>0&&delay<.05));
 tick(.01,.034);
 scene.shots.push(shot(.08,40));
 tick(.1,.12); // That launch happened while muted.
 assert.equal(played.length,2,'repeated or stale sound');
 scene.shots.push(shot(.12500000000001,70));
 tick(.12,.125);tick(.125,.15);
 assert.equal(played.length,3,'release at a tick boundary');
 console.log('Audio: original PCM, volley grouping, stereo and resume passed')
})();
