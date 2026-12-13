// Appended to the native canvas suite. Alternate effects on the same
// actor to catch cache collisions when a spectator changes the setting.
;(()=>{
 const kit=new Workshop(images,createCanvas),out=createCanvas(180,138);
 const g=out.getContext('2d');
 g.translate(90,109);g.scale(2,2);
 const pose={state:'fall',variant:0,frame:7,frames:8};
 for(const pixel of [false,true])for(const role of ['spear','sword','gun','bow']){
  const a={...scene.agents.find(v=>v.role===role),fall:true,flight:true,run:1};
  for(let dir=0;dir<8;dir++){
   const draw=(wound,fx=true,m=pose,piece=true)=>{
    a.wound=wound;
    g.clearRect(-45,-54.5,90,69);
    g.save();g.scale(directionFace(dir),1);
    if(fx)drawBloodStain(g,a,m);
    drawFacing(g,kit,a,m,pixel,dir);
    if(fx&&piece)drawWound(g,a,m,pixel,dir,kit);
    g.restore();return hash(out)
   };
   const intact=draw(null),blood=draw('blood');
   assert.notEqual(intact,blood);
   assert.equal(intact,draw('blood',false));
   for(const part of ['head','arm']){
    const body=draw(part,false),rest=draw(part);
    assert.notEqual(body,intact,'duplicate '+part+' remained attached to '+role+' '+dir);
    assert.notEqual(rest,draw(part,true,pose,false),'missing detached piece '+part+' '+role+' '+dir);
    a.run=4;assert.equal(draw(part),rest,'movement after settling');
    const frames=new Set();
    for(let frame=0;frame<8;frame++)frames.add(draw(part,true,{...pose,frame}));
    assert.equal(frames.size,8);
    assert.equal(draw(null),intact,'wound remained when disabled')
   }
  }
 }
 assert.equal(Infantry.detached({role:'spear',wound:'arm',fall:false},pose),'');
 assert.equal(Infantry.detached({role:'sword',wound:'head',fall:true},{state:'react'}),'');
 for(const a of [{role:'lord',lord:true},{role:'flag'},{role:'horse'}])
  assert.equal(Infantry.detached({...a,wound:'head',fall:true},pose),'');
 console.log('Impact ink: 4 foot roles × 8 views, 2 styles, layer removal and stable landing passed')
})();
