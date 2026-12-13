// Optional browser regression test. Install Playwright and its Chromium, then
// run node tests/watch-ui.cjs [path-to-single-file-build].
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},deviceScaleFactor:2});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(10000);
  const file=process.argv[2]||path.join(__dirname,'../index.html');
  await page.goto(pathToFileURL(path.resolve(file)).href);
  await page.waitForFunction(()=>typeof company!=='undefined'&&company&&phase==='running');
  const start=()=>page.tap('#opening [data-action=watch]');
  const checkOverview=async()=>assert(await page.evaluate(()=>{
   const v=currentCamera();
   return v.overview&&v.pw===fw&&v.ph===fh&&v.ox===0&&v.oy===0&&v.rotated===(fh>fw)
  }),'Gold screen must show the entire battlefield');
  const getView=()=>page.evaluate(()=>({scale,ox,oy,focus:unproject(fw/2,fh/2)}));
  const wake=async selector=>{
   await page.waitForFunction(()=>getComputedStyle($('watchBar')).opacity==='0');
   const {x,y,width,height}=await page.locator(selector).boundingBox();
   await page.touchscreen.tap(x+width/2,y+height/2);
   await page.waitForFunction(()=>getComputedStyle($('watchBar')).opacity==='1');
   assert.deepEqual(await page.evaluate(()=>[screenMode,phase,audioEnabled]),['watch','running',true]);
  };
  // Skip the intervening renders, but use the game's fixed steps to resolve
  // the actual battle. The ordinary frame loop still presents the result.
  const finish=async()=>{
   const winner=await page.evaluate(()=>{
    while(sim.winner===null&&sim.t<250){
     advance();
     if(sim.events.length)processEvents()
    }
    return sim.winner
   });
   assert.notEqual(winner,null);
   await page.waitForSelector('#modal[open]');
   return winner;
  };
  await start();
  await checkOverview();
  const flags='#filmBar [data-action=flags]';
  assert.equal(await page.textContent(flags),'旗・絵巻');
  await page.tap(flags);
  assert.equal(await page.evaluate(()=>art.historicFlags),true);
  assert.equal(await page.textContent(flags),'旗・考証');
  await page.tap(flags);
  assert.equal(await page.evaluate(()=>art.historicFlags),false);
  await page.tap('#mist');
  assert.equal(await page.evaluate(()=>art.mist),false);
  await page.tap('#filmBar [data-action=art]');
  assert.equal(await page.isHidden('#mist'),true);
  assert(await page.evaluate(()=>currentCamera().pw>fw),'群像図 should still follow the action');
  await page.tap('#filmBar [data-action=art]');
  assert.equal(await page.getAttribute('#mist','aria-pressed'),'false');
  await checkOverview();
  await page.tap('#mist');
  assert.equal(await page.evaluate(()=>art.mist),true);
  const home='#watchBar [data-action=title]';
  await wake(home);
  await page.tap(home);
  assert.equal(await page.evaluate(()=>screenMode),'title');
  await start();
  await wake('#filmBar [data-action=sound]');
  const result=await finish();
  const label=result===0?'引き分け':result===1?'東軍勝利':'西軍勝利';
  assert.equal(await page.textContent('#modalTitle'),label);
  await page.tap('#close');
  await page.tap('#start');
  assert.equal(await page.textContent('#modalTitle'),label);

  await page.reload();
  await page.waitForFunction(()=>typeof company!=='undefined'&&company&&phase==='running');
  await start();
  const seed=await page.evaluate(()=>sim.seed);
  assert(Number.isInteger(seed));
  await page.tap('#joinNow');
  for(const [side,id,mix] of [['east',1,'槍35%・騎馬30%'],['west',9,'槍35%・鉄砲30%']]){
   await page.tap('#'+side);
   assert.equal(await page.textContent('.roster[data-id="'+id+'"] small'),mix);
   assert(await page.evaluate(()=>$('paper').scrollWidth<=$('paper').clientWidth+1));
   await page.tap('#close');
  }
  await page.tap('#zoom [data-action=plus]');
  await page.tap('#zoom [data-action=plus]');
  await page.mouse.move(163,410);
  await page.mouse.down();
  await page.mouse.move(208,449);
  await page.mouse.up();
  const before=await getView();
  assert.equal(before.scale,2.1);
  await page.tap('#cmd-buff');
  await page.keyboard.press('v');
  await page.tap('#watchPause');
  await checkOverview();
  await page.keyboard.press('f');
  await page.waitForFunction(()=>$('fps').textContent==='0 FPS');
  assert.deepEqual(await page.evaluate(()=>[phase,screenMode,fx.length]),['paused','watch',0]);
  await page.keyboard.press('Escape');
  assert.deepEqual(await getView(),before);

  await page.keyboard.press('v');
  await page.setViewportSize({width:844,height:390});
  // Pause after rotation to keep the controls visible on slow software
  // renderers. The running, auto-hidden bars are exercised by wake() above.
  await page.keyboard.press('Space');
  assert.equal(await page.evaluate(()=>phase),'paused');
  await checkOverview();
  await page.tap('#joinNow');
  assert.equal(await page.evaluate(()=>sim.seed),seed,'switching views restarted the opening');
  const after=await getView();
  assert.equal(after.scale,before.scale);
  assert(Math.hypot(after.focus.x-before.focus.x,after.focus.y-before.focus.y)<.001);
  await page.keyboard.press('v');
  const played=await finish();
  assert.equal(await page.textContent('#modalTitle'),played===0?'引き分け':played===1?'勝利':'敗北');
  // Select a painted waypoint and a final destination using real pointer
  // events. The route must retain the clicked point after projection.
  await page.setViewportSize({width:1380,height:776});
  await page.reload();
  await page.waitForFunction(()=>typeof company!=='undefined'&&company&&phase==='running');
  await page.click('#opening [data-action=new]');
  await page.click('#close');
  await page.click('#nameToggle');
  const moveTo=async(x,y)=>{
   const coords=await page.evaluate(point=>{
    const p=projected(point),rect=field.getBoundingClientRect();
    return [p.x+rect.left,p.y+rect.top]
   },{x,y});
   await page.mouse.click(...coords);
  };
  for(const [x,y,kind] of [[746,447,'road'],[234,532,'stream']]){
   await page.click('#cmd-move');
   await moveTo(x,y);
   assert.equal(await page.evaluate(()=>Terrain.kind(chooseUnit().goal)),kind);
   await moveTo(750,214);
   const route=await page.evaluate(()=>{
    const u=chooseUnit();
    return {via:u.via,goal:u.goal,order:u.order,legs:u.afterVia.length}
   });
   assert.equal(route.order,'move');
   assert(route.legs>0&&Math.hypot(route.via.x-x,route.via.y-y)<3);
   assert(Math.hypot(route.goal.x-750,route.goal.y-214)<3);
   await page.click('#cmd-auto');
  }
  assert.deepEqual(errors,[]);
  console.log('watch UI OK');
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
