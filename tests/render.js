// Optional native Canvas2D smoke test, invoked with node tests/run.js --render.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const hash=canvas=>createHash('sha256').update(canvas.data()).digest('hex');
const art=new Workshop(images,createCanvas);
const b=new Battle(),scene=new Procession(b),painter=new Panorama(art);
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
for(const pixel of [true,false]){
 const paper=art.paper(pixel),original=pixel?images.silk:images.field;
 assert.equal(art.paper(pixel),paper);
 const spread=chroma(paper);
 assert(spread>12&&spread<chroma(original)*.85,'Check the colour of the paper');
 const frames=new Set(),signals=new Set(),hooves=new Set();
 for(const role of ['bow','spear','gun','sword']){
  const a=scene.agents.find(a=>a.role===role);
  const outfits=[0,1,2].map(i=>render({...a,i},{state:'idle',variant:0,frame:0,frames:4}));
  assert.equal(new Set(outfits).size,3,role+' clothing variants');
 }
 c.imageSmoothingEnabled=!pixel;
 function render(actor,anim){
  c.clearRect(-56,-72,112,85);
  const draw=actor.rider?drawRider:drawInfantry;
  draw(c,art,actor,anim,pixel);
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
 assert.equal(signals.size,11);
 // Exercise actual depth ordering. Record which drawImage calls put the
 // moving soldier and the same tree on screen before and after crossing.
 function checkDepth(ctx,view){
  const props=[];
  drawLandscape(ctx,view,art,pixel,0,props);
  const trees=props.filter(p=>p.kind==='tree');
  assert.equal(trees.length,Terrain.trees.length);
  assert.equal(trees.length,38);
  for(const tree of trees)assert.deepEqual(tree.p,view.point(tree.world));
  const bank=props.find(p=>p.kind==='reeds');
  assert(bank,'Missing riverbank');
  for(const tree of [trees[11],bank]){
   let plant,retainer;
   tree.scenery({drawImage:image=>plant=image});
   const actor={...scene.agents.find(a=>a.role==='spear'),...tree.world};
   const test=new Panorama(art);test.retainers=[];test.press=[];
   const state={agents:[actor],b,shots:[],hits:[],t:0};
   const axis=view.rotated?'x':'y';
   const draw=ctx.drawImage.bind(ctx);
   try{
    for(const side of [-1,1]){
     actor[axis]=tree.world[axis]+side*10;
     drawInfantry({drawImage:image=>retainer=image},art,actor,Motion.pose(actor,0),pixel);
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
  const paper=paintedBounds(view,pixel),border=[];
  assert(paper.ox<=0&&paper.ox+paper.pw>=view.w-.001);
  queueBorderTrees(art,pixel,paper,border);
  assert(border.length>0&&border.every(p=>p.kind==='grove'));
 }
 for(const rotated of [false,true]){
  const view=paintView(rotated?390:1280,rotated?675:620,1,0,0,rotated);
  const out=createCanvas(view.w,view.h),ctx=out.getContext('2d');
  checkDepth(ctx,view);
  const paint=()=>{painter.draw(ctx,view,scene,scene.t,pixel);return hash(out)};
  const still=paint();assert.equal(still,paint());
  assert.equal(painter.layers.flat.view,view);
  assert.equal(still,paint(),'cached ground must match the first render');
  for(let i=0;i<85;i++){b.tick(1/30);scene.update(1/30)}
  assert.notEqual(still,paint());
  assert(art.cacheBytes<=52*1024*1024);
 }
 console.log(pixel?'群像図':'金屏風','288 unique cels, 11 distinct lords, planted hooves, landscape and portrait depth passed');
}
