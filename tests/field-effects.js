// Exercise the actual composition of smoke and settled figures. Repeat the
// checks after camera and preference changes, without advancing the battle.
;(()=>{
 const wide=paintView(750,395,1,0,0),vertical=paintView(370,870,1,0,0,true);
 const actor={...scene.agents.find(a=>a.role==='spear'),x:680,y:360,fall:true,run:1,life:0,flight:true};
 ImpactInk.record(actor,{role:'bow',x:500,y:390,end:actor},1);
 const kit=new Workshop(images,createCanvas),test=new Panorama(kit);
 test.press=[];test.retainers=[];test.layers.ground=()=>[];
 const state={b,t:3,agents:[actor],shots:[],hits:[],fallen:[]};
 for(const pixel of [true,false]){
  const sheet=createCanvas(750,395),g=sheet.getContext('2d'),blank=hash(sheet);
  function draw(v=wide){
   g.clearRect(0,0,sheet.width,sheet.height);
   test.draw(g,v,state,state.t,pixel,-1,false);
   return hash(sheet)
  }
  state.fallen=[actor];
  test.bearings.set(actor,{dir:1,rotated:false});
  const body=draw();
  assert.notEqual(body,blank);
  assert.equal(test.hitboxes.length,0);
  state.t+=180;
  assert.equal(draw(),body,'settled body drift or repeated overpainting');
  assert.equal(test.fallen.count,1);
  const image=test.fallen.image;
  const zoom=paintView(750,395,2,-320,-235);
  const close=draw(zoom);
  assert.notEqual(close,blank);assert.notEqual(close,body);
  assert.equal(test.fallen.image,image);
  draw(vertical);
  assert.equal(test.bearings.get(actor).dir,5);
  assert.equal(draw(),body,'turning the display changed the body');
  kit.injuryLevel=0;
  assert.notEqual(draw(),body,'hidden injury still baked into the paper');
  kit.injuryLevel=2;
  assert.equal(draw(),body);
  state.fallen.push({...actor,x:400});
  assert.notEqual(draw(),body);
  state.fallen=[];
  assert.equal(draw(),blank,'restarted battle inherited the previous field');
  const shooter=scene.agents.find(a=>a.role==='gun');
  const shot={a:shooter,role:'gun',x:680,y:360,end:{x:880,y:360},start:0,impact:.20,variant:0};
  state.shots=[shot];
  state.t=.42;const first=draw();
  assert.notEqual(first,blank,'no white smoke');
  shooter.x+=110;
  assert.equal(draw(),first,'smoke followed a moving actor');
  shooter.x-=110;
  state.t=1.6;const later=draw();
  assert.notEqual(later,blank,'smoke vanished at impact');
  assert.notEqual(later,first,'no drift or dispersion');
  state.t=gunSmokeTime;
  assert.equal(draw(),blank);
  shot.role='bow';state.t=1;
  assert.equal(draw(),blank,'arrow left gun smoke');
  state.shots=[]
 }
 console.log('Smoke, drift, grounded figures, projection, visibility and reset passed')
})();
