// Optional native Canvas2D smoke test, invoked with node tests/run.js --render.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const hash=canvas=>createHash('sha256').update(canvas.data()).digest('hex');
const art=new Workshop(images,createCanvas);
const b=new Battle(),scene=new Procession(b),painter=new Panorama(art);
const canvas=createCanvas(224,170),c=canvas.getContext('2d');
c.translate(112,145);c.scale(2,2);
for(const pixel of [true,false]){
 const frames=new Set(),signals=new Set();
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
   for(let variant=0;variant<count;variant++)for(let frame=0;frame<len;frame++)
    frames.add(render(actor,{state,variant,frame,frames:len}));
  }
 }
 assert.equal(frames.size,288);
 for(const group of scene.units)signals.add(render(group[0],{state:'signal',frame:4,frames:8,variant:0}));
 assert.equal(signals.size,11);
 for(const rotated of [false,true]){
  const view=paintView(rotated?390:1280,rotated?675:620,1,0,0,rotated);
  const out=createCanvas(view.w,view.h),ctx=out.getContext('2d');
  const paint=()=>{painter.draw(ctx,view,scene,scene.t,pixel);return hash(out)};
  const still=paint();assert.equal(still,paint());
  for(let i=0;i<85;i++){b.tick(1/30);scene.update(1/30)}
  assert.notEqual(still,paint());
  assert(art.cacheBytes<=52*1024*1024);
 }
 console.log(pixel?'群像図':'金屏風','288 unique cels, 11 distinct lords, landscape and portrait frames passed');
}
