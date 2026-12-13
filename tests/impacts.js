// Run after render.js with its real cel atlas and native canvas.
;(()=>{
 const sheet=createCanvas(144,144),g=sheet.getContext('2d'),blank=hash(sheet);
 g.translate(72,120);g.scale(2,2);
 const actor=role=>({...scene.agents.find(a=>a.role===role),face:1,x:0,y:0,gait:0,
  fighting:false,volley:null,lodged:null,lastImpact:null,fall:false});
 const pose={state:'react',variant:1,frame:1,frames:4};
 const shot=(a,t,role='bow')=>ImpactInk.record(a,{role,x:60,y:-15,end:{x:a.x,y:a.y}},t);
 function paint(a,time,level=1,dir=2,m=pose,rotated=false,body=false,unit=3){
  g.clearRect(-36,-60,72,72);
  g.save();g.scale(directionFace(dir),1);
  if(body)drawFacing(g,art,a,m,false,dir);
  else ImpactInk.draw(g,a,m,false,dir,{rotated,unit},time,level);
  g.restore();
  return hash(sheet)
 }
 const a=actor('spear');
 shot(a,1);
 assert.deepEqual(a.lastImpact,{kind:'bow',time:1});
 assert.equal(paint(a,.98),blank);
 assert.equal(paint(a,1.04,0),blank);
 assert.notEqual(paint(a,1.12,1),paint(a,1.12,2));
 const held=paint(a,2);
 assert.notEqual(held,blank);
 const overview=paint(a,2,1,2,pose,false,false,1);
 assert.notEqual(overview,blank);
 assert.notEqual(overview,held);
 a.x=530;a.y=120;
 assert.equal(paint(a,13),held,'mark moved in local coordinates');
 assert.notEqual(paint(a,13,1,0),held,'shaft ignored the turn');
 assert.notEqual(paint(a,13,1,2,pose,true),held,'shaft ignored projection');
 for(let i=1;i<=4;i++)shot(a,i+1);
 assert.equal(a.lodged.length,2);
 assert.deepEqual(a.lodged.map(h=>h.time),[1,2]);
 shot(a,7,'gun');
 assert.equal(a.lodged.length,2);
 assert.equal(a.lastImpact.kind,'gun');
 const fighter=actor('spear'),strokes=new Set();
 for(const role of ['spear','sword','horse']){
  const count=Motion.clips[role].attack[0];
  for(let k=0;k<count;k++){
   ImpactInk.melee(fighter,{role,charge:k+.4,key:0},1);
   assert.equal(fighter.lastImpact.kind,role==='spear'||role==='horse'&&!k?'thrust':'cut');
   const recoil=Motion.pose({...fighter,shock:1,reaction:1},1);
   assert.equal(recoil.state,'react');
   assert.equal(recoil.variant,fighter.lastImpact.kind==='thrust'?1:2);
   strokes.add(paint(fighter,1.1));
   assert.equal(paint(fighter,1.7),blank)
  }
 }
 assert.equal(strokes.size,2);
 // The shaft must overlap the ink of the actual figure while it falls.
 for(const role of ['bow','spear','horse','flag']){
  const target=actor(role);target.fall=true;
  shot(target,0);
  for(let dir=0;dir<8;dir++)for(let frame=0;frame<8;frame++){
   const m={state:'fall',frame,frames:8,variant:0};
   paint(target,1,1,dir,m,false,true);
   const body=Buffer.from(sheet.data());
   const first=paint(target,1,1,dir,m);
   const marks=sheet.data();
   let attached=false;
   for(let i=3;i<marks.length;i+=4)if(marks[i]&&body[i]){attached=true;break}
   assert(attached,'floating arrow '+role+' '+dir+' '+frame);
   if(frame===7)assert.equal(paint(target,8,1,dir,m),first,'drift after settling')
  }
 }
 console.log('Contact ink: bounded history, switches, visible strikes and anchored falls passed')
})();
