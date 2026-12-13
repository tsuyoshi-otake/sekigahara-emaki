// Optional native Canvas2D smoke test, invoked with node tests/run.js --render.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const hash=canvas=>createHash('sha256').update(canvas.data()).digest('hex');
const art=new Workshop(images,createCanvas);
const b=new Battle(),scene=new Procession(b),painter=new Panorama(art);
const fields=new Procession(new Battle(E,1,0,Farmland));
// Compare the original image against the rendering, independent of resolution.
// The mean channel spread catches a return of the high-chroma yellow field.
function chroma(image){
 const tile=createCanvas(150,72),ctx=tile.getContext('2d');
 ctx.drawImage(image,0,0,150,72);
 let sum=0;
 const data=tile.data();
 for(let i=0;i<data.length;i+=4){
  const [r,g,b]=[data[i],data[i+1],data[i+2]];
  sum+=Math.max(r,g,b)-Math.min(r,g,b)
 }
 return sum/(150*72)
}
const canvas=createCanvas(224,170),c=canvas.getContext('2d');
c.translate(112,145);c.scale(2,2);
// Check the precomputed cropping margins against the original full-size ink.
// The game itself never reads pixels back from the gold figure canvases.
const originalFigure=art.figure.bind(art);
const checked=new Set();
art.figure=(key,w,h,pixel,paint)=>{
 if(!pixel&&!checked.has(key)){
  const full=createCanvas(w,h);
  paint(full.getContext('2d'));
  const [x,y,width,height]=goldBounds(key,w,h);
  assert([x,y,width,height].every(n=>n%2===0),key);
  const rgba=full.data();
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   if(i>=x&&j>=y&&i<x+width&&j<y+height)continue;
   if(rgba[(j*w+i)*4+3])assert.fail('Clipped ink in '+key);
  }
  checked.add(key)
 }
 return originalFigure(key,w,h,pixel,paint)
};
// Include all cloth widths, the gold fan and reversed inscriptions in the
// clipping check above, even when an angle is rare in the opening formation.
for(const historic of [true,false]){
 art.historicFlags=historic;
 for(let id=0;id<b.units.length;id++)for(let step=0;step<10;step++){
  for(const variant of [0,1,2])for(const mirror of [false,true])art.banner(id,step,variant,false,mirror);
 }
}
const auxiliary=b.units.slice(ROSTER.length);
assert.equal(new Set(auxiliary.map(u=>hash(art.banner(u.id,0,0,false)))).size,auxiliary.length);
const classic=art.banner(9,0,0,false);
art.historicFlags=true;
assert.notEqual(hash(classic),hash(art.banner(9,0,0,false)));
art.historicFlags=false;
assert.equal(art.banner(9,0,0,false),classic);
for(const pixel of [true,false]){
 const paper=art.paper(pixel),original=pixel?images.silk:images.field;
 assert.equal(art.paper(pixel),paper);
 const spread=chroma(paper);
 assert(spread>12&&spread<chroma(original)*.85,'Check the colour of the paper');
 // Crop the painting to cover the viewport without changing its aspect.
 for(const terrain of [OpenPlain,Farmland]){
  const sheet=art.paper(pixel,terrain);
  for(const [w,h] of [[390,844],[844,390],[880,476],[800,800],[2560,720]]){
   for(const z of [1,2.1]){
    const view=paintView(w,h,z,(1-z)*w*.4,(1-z)*h*.7,portraitField(w,h));
    const {ox,oy,pw,ph}=paintedBounds(view,sheet);
    assert(Math.abs(pw/ph-original.width/original.height)<1e-7,'Stretched painting at '+w+'×'+h);
    assert(ox<=view.ox+.001&&ox+pw>=view.ox+view.pw-.001);
    assert(oy<=view.oy+.001&&oy+ph>=view.oy+view.ph-.001);
   }
  }
 }
 const frames=new Set(),signals=new Set(),hooves=new Set();
 for(const role of ['bow','spear','gun','sword']){
  const a=scene.agents.find(a=>a.role===role);
  const outfits=[0,1,2].map(i=>render({...a,i},{state:'idle',variant:0,frame:0,frames:4}));
  assert.equal(new Set(outfits).size,3,role+' clothing variants');
 }
 c.imageSmoothingEnabled=!pixel;
 function render(actor,anim,dir=2){
  c.clearRect(-56,-72,112,85);
  c.save();c.scale(directionFace(dir),1);
  drawFacing(c,art,actor,anim,pixel,dir);
  c.restore();
  assert(canvas.data().some(x=>x>0),'blank pose');
  return hash(canvas);
 }
 for(const [role,states] of Object.entries(Motion.clips)){
  const actor=scene.agents.find(a=>a.role===role);
  for(const [state,[count,len]] of Object.entries(states)){
   for(let variant=0;variant<count;variant++)for(let frame=0;frame<len;frame++){
    frames.add(render(actor,{state,variant,frame,frames:len}));
    if(role==='horse'&&state==='idle'){
     const lowerLegs=c.getImageData(78,133,68,14).data;
     assert(lowerLegs.some(x=>x!==0));
     hooves.add(createHash('sha256').update(lowerLegs).digest('hex'));
    }
   }
  }
 }
 assert.equal(frames.size,288);
 assert.equal(hooves.size,1,'The 30 idle cels must all have planted hooves');
 for(const group of scene.units)signals.add(render(group[0],{state:'signal',frame:4,frames:8,variant:0}));
 assert.equal(signals.size,b.units.length);
 const cast=[...Object.keys(Motion.clips),'runner','flag','drum'].map(role=>scene.agents.find(a=>a.role===role));
 cast.push(...scene.units.map(group=>group[0]));
 for(const a of cast){
  const idle={state:'idle',variant:0,frame:0,frames:a.rider?6:4};
  const views=new Set(directionName.map((_,dir)=>render(a,idle,dir)));
  assert.equal(views.size,8,a.u.name+' '+a.role+' directions');
  if(a.rider)continue;
  for(let dir=0;dir<8;dir++){
   const fall=new Set();
   for(let frame=0;frame<8;frame++)fall.add(render(a,{state:'fall',frame,variant:0,frames:8},dir));
   assert.equal(fall.size,8,a.role+' fall '+directionName[dir])
  }
 }
 // Isolate a fallen bearer in the actual scene renderer. No cloth should
 // remain overhead, swivel to the other side or flutter on later ticks.
 {
  const tile=createCanvas(440,256),ctx=tile.getContext('2d');
  const v={w:440,h:256,unit:2,stage:{oy:0,ph:256},point:p=>p};
  const test=new Panorama(new Workshop(images,createCanvas));
  test.press=[];test.layers.ground=()=>[];
  const actor={...cast.find(a=>a.bearer),x:220,y:204,size:1,flight:true,fall:true,run:2};
  const state={b,agents:[actor],shots:[],hits:[]};
  function draw(t){
   ctx.clearRect(0,0,v.w,v.h);
   state.t=t;test.draw(ctx,v,state,t,pixel,-1,false);
   return hash(tile)
  }
  for(let dir=0;dir<8;dir++){
   test.bearings.set(actor,{dir,rotated:v.rotated});
   const still=draw(2),x=directionFace(dir)>0?0:300;
   assert(!ctx.getImageData(0,0,440,158).data.some(Boolean),'upright after fall');
   assert(ctx.getImageData(x,180,140,46).data.some(Boolean),'missing grounded standard '+directionName[dir]);
   assert.equal(draw(2.73),still,'flutter after fall '+directionName[dir])
  }
 }
 const horse=cast.find(a=>a.role==='horse');
 for(let dir=0;dir<8;dir++){
  // Ordinary riders leave the saddle. The last cel has no upright
  // silhouette, and neither half of the pair can drift on a repeat draw.
  const struck={...horse,fall:true,flight:true},fall=new Set();
  const pose={state:'fall',variant:0,frame:0,frames:8};
  for(;pose.frame<8;pose.frame++){
   fall.add(render(struck,pose,dir));
   assert(c.getImageData(38,139,148,18).data.some(Boolean),'floating horse '+directionName[dir]);
  }
  assert.equal(fall.size,8,'mounted fall '+directionName[dir]);
  assert(!c.getImageData(0,0,224,87).data.some(Boolean),'rider still upright '+directionName[dir]);
  pose.frame=7;
  const down=hash(canvas);
  assert.equal(render(struck,pose,dir),down);
  assert.notEqual(render(horse,pose,dir),down);
  assert.equal(render(scene.units[1][0],pose,dir),render({...scene.units[1][0],fall:true},pose,dir));
  const planted=new Set();
  for(let variant=0;variant<5;variant++)for(let frame=0;frame<6;frame++){
   render(horse,{state:'idle',variant,frame,frames:6},dir);
   const feet=c.getImageData(78,141,68,6).data;
   assert(feet.some(x=>x!==0));
   planted.add(createHash('sha256').update(feet).digest('hex'));
  }
  assert.equal(planted.size,1,'idle hooves '+directionName[dir]);
 }
 // The horse's legs should have a distinct silhouette for each cel.
 // Rendering all 16 phases also exercises the gold crop rectangles.
 for(const state of ['walk','run'])for(const dir of [0,1,2,3,4]){
  const steps=new Set();
  for(let frame=0;frame<HorseGait.frames;frame++){
   render(scene.units[1][0],{state,frame,variant:0,frames:HorseGait.frames},dir);
   steps.add(createHash('sha256').update(c.getImageData(50,121,124,38).data).digest('hex'));
  }
  assert.equal(steps.size,HorseGait.frames,state+' hoof frames '+directionName[dir]);
 }
 // Hold the command or attack at one frame. The lower legs must still
 // change on a cache hit for the same upper body in every projection.
 for(const actor of [scene.units[1][0],scene.units[8][0],cast.find(a=>a.bearer),cast.find(a=>a.role==='spear')]){
  const state=actor.role==='spear'?'attack':'signal';
  for(let dir=0;dir<8;dir++){
   const steps=new Set();
   for(let foot=0;foot<8;foot++){
    render(actor,{state,variant:0,frame:3,frames:8,gait:1,foot},dir);
    const feet=c.getImageData(40,129,144,29).data;
    steps.add(createHash('sha256').update(feet).digest('hex'));
   }
   assert(steps.size>=4,actor.u.name+' '+actor.role+' frozen steps '+directionName[dir]);
  }
 }
 // Exercise actual depth ordering. Record which drawImage calls put the
 // moving soldier and the same tree on screen before and after crossing.
 function checkDepth(ctx,view){
  art.overview=view.unit*ctx.canvas.width/view.w<=1.53;
  const props=[];
  drawLandscape(ctx,view,art,pixel,0,props);
  const trees=props.filter(p=>p.kind==='tree');
  assert.equal(trees.length,fields.b.terrain.trees.length);
  assert.equal(trees.length,38);
  for(const tree of trees)assert.deepEqual(tree.p,view.point(tree.world));
  const bank=props.find(p=>p.kind==='reeds');
  assert(bank,'Missing grass along a field boundary');
  for(const tree of [trees[11],bank]){
   let plant,retainer;
   tree.scenery({drawImage:image=>plant=image});
   const actor={...scene.agents.find(a=>a.role==='spear'),...tree.world,pace:0,fighting:false};
   const test=new Panorama(art);test.press=[];
   const state={agents:[actor],b:fields.b,shots:[],hits:[],t:0};
   const axis=view.rotated?'x':'y';
   const draw=ctx.drawImage.bind(ctx);
   try{
    for(const side of [-1,1]){
     actor[axis]=tree.world[axis]+side*10;
     const dir=screenBearing(view,actor.face,0);
     drawCrowdFacing({drawImage:image=>retainer=image},art,actor,Motion.pose(actor,0),pixel,dir);
     const order=[];
     ctx.drawImage=(image,...args)=>{
      if(image===plant)order.push('tree');
      if(image===retainer)order.push('soldier');
      draw(image,...args)
     };
     test.draw(ctx,view,state,0,pixel,-1,false);
     assert.deepEqual(order,side<0?['soldier','tree']:['tree','soldier']);
    }
   }finally{ctx.drawImage=draw}
  }
  const bounds=paintedBounds(view,art.paper(pixel,Farmland)),border=[];
  assert(bounds.ox<=0&&bounds.ox+bounds.pw>=view.w-.001);
  queueBorderTrees(art,pixel,bounds,border);
  assert(border.length>0&&border.every(p=>p.kind==='grove'));
 }
 for(const rotated of [false,true]){
  const view=paintView(rotated?390:1280,rotated?675:620,1,0,0,rotated);
  const out=createCanvas(view.w,view.h),ctx=out.getContext('2d');
  checkDepth(ctx,view);
  // A new battle at the exact same scale must replace the cached landscape.
  // The original map has only the prepared painting and its edge silhouettes.
  const bounds=paintedBounds(view,paper);
  ctx.drawImage(paper,bounds.ox,bounds.oy,bounds.pw,bounds.ph);
  const bare=hash(out);
  for(const terrain of [OpenPlain,Farmland,OpenPlain]){
   const props=painter.layers.ground(ctx,view,pixel,0,terrain);
   if(terrain===OpenPlain){
    assert.equal(hash(out),bare);
    assert(props.length&&props.every(p=>p.kind==='grove'));
   }else{
    assert.notEqual(hash(out),bare);
    assert(props.some(p=>p.kind==='tree'));
   }
  }
  const paint=(s=scene)=>{painter.draw(ctx,view,s,s.t,pixel);return hash(out)};
  const still=paint();assert.equal(still,paint());
  assert.equal(painter.layers.flat.view,view);
  assert.equal(still,paint(),'cached ground must match the first render');
  assert.equal(painter.layers.flat.terrain,OpenPlain);
  const rural=paint(fields);
  assert.equal(painter.layers.flat.terrain,Farmland);
  assert.notEqual(rural,still);
  assert.equal(paint(fields),rural);
  assert.equal(paint(),still,'farmland leaked into the original map');
  for(let i=0;i<85;i++){b.tick(1/30);scene.update(1/30)}
  assert.notEqual(still,paint());
  assert(art.cacheBytes<=52*1024*1024);
 }
 console.log(pixel?'群像図':'金屏風','288 unique cels, '+cast.length+' figures × 8 directions, planted hooves, landscape and portrait depth passed');
}
