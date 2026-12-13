// Optional browser regression test. Install Playwright and its Chromium, then
// run node tests/watch-ui.cjs [path-to-single-file-build].
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390},deviceScaleFactor:2});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(30000);
  const file=process.argv[2]||path.join(__dirname,'../index.html');
  await page.goto(pathToFileURL(path.resolve(file)).href);
  await page.waitForFunction(()=>typeof company!=='undefined'&&company&&phase==='running');
  const start=()=>page.tap('#opening [data-action=watch]');
  const checkOverview=async()=>assert(await page.evaluate(()=>{
   const v=currentCamera();
   const sheet=art.paper(pixel,sim.terrain),paper=paintedBounds(v,sheet);
   const sameScale=Math.abs(paper.pw/sheet.width-paper.ph/sheet.height)<1e-8;
   const fits=[{x:0,y:0},{x:MAXX,y:MAXY}].every(corner=>{
    const p=v.point(corner);return p.x>=0&&p.x<=fw&&p.y>=0&&p.y<=fh
   });
   return sameScale&&fits&&v.overview&&v.pw===fw&&v.ph===fh&&v.ox===0&&v.oy===0&&v.rotated===(fh>fw)
  }),'Gold screen must show the entire battlefield');
  const phoneLayout=async locked=>{
   await page.waitForFunction(locked=>sideways===locked&&fw===844&&fh===390,locked);
   assert(await page.evaluate(()=>{
    const v=currentCamera(),a=v.point({x:0,y:0}),b=v.point({x:MAXX,y:0});
    return !v.rotated&&a.x<b.x&&a.y===b.y
   }),'Both armies must stay left/right on a phone');
   await checkOverview();
  };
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
  const isPlain=()=>page.evaluate(()=>sim.terrain===OpenPlain);
  assert(await isPlain(),'Title must show the original map');
  const injury='#filmBar [data-action=injury]';
  assert.equal(await page.textContent(injury),'負傷・詳細');
  await page.tap(injury);
  assert.equal(await page.evaluate(()=>art.injuryLevel),0);
  assert.equal(await page.textContent(injury),'負傷・なし');
  await start();
  assert(await isPlain(),'Spectating from title must start on the original map');
  await phoneLayout(false);
  await page.tap('#watchPause');
  await page.tap(injury);
  assert.deepEqual(await page.evaluate(()=>[art.injuryLevel,phase]),[1,'paused']);
  assert.equal(await page.textContent(injury),'負傷・出血');
  // Compare both styles at the same instant. A cold sprite cache can
  // otherwise hide the controls between taps on slow software renderers.
  const pausedAt=await page.evaluate(()=>sim.t);
  const flags='#filmBar [data-action=flags]';
  assert.equal(await page.textContent(flags),'旗・絵巻');
  await page.tap(flags);
  assert.equal(await page.evaluate(()=>art.historicFlags),true);
  assert.equal(await page.textContent(flags),'旗・考証');
  await page.tap(flags);
  assert.equal(await page.evaluate(()=>art.historicFlags),false);
  assert.equal(await page.getAttribute('#mist','aria-pressed'),'false');
  await page.tap('#mist');
  assert.equal(await page.evaluate(()=>art.mist),true);
  await page.tap('#filmBar [data-action=art]');
  assert.equal(await page.isHidden('#mist'),true);
  assert(await page.evaluate(()=>currentCamera().pw>fw),'群像図 should still follow the action');
  await page.tap('#filmBar [data-action=art]');
  assert.equal(await page.getAttribute('#mist','aria-pressed'),'true');
  await checkOverview();
  await page.tap('#mist');
  assert.equal(await page.evaluate(()=>art.mist),false);
  assert.equal(await page.evaluate(()=>sim.t),pausedAt);
  await page.tap('#watchPause');
  const home='#watchBar [data-action=title]';
  await wake(home);
  await page.tap(home);
  assert.equal(await page.evaluate(()=>screenMode),'title');
  await start();
  await wake('#filmBar [data-action=sound]');
  const result=await finish();
  const label=result===0?'引き分け':result===1?'東軍勝利':'西軍勝利';
  assert.equal(await page.textContent('#modalTitle'),label);
  for(const side of ['W','E']){
   await page.tap('#contents [data-action=army'+side+']');
   assert(await page.evaluate(s=>sim.units.filter(u=>u.side===s).every(u=>
    document.querySelector('.roster[data-id="'+u.id+'"]').textContent.includes(u.outcome)),side==='E'?1:-1));
   await page.tap('#contents [data-action=result]');
   assert.equal(await page.textContent('#modalTitle'),label)
  }
  await page.tap('#close');
  await page.tap('#start');
  assert.equal(await page.textContent('#modalTitle'),label);

  // Locked portrait has the same logical dimensions as a landscape phone.
  const persisted=await page.evaluate(()=>{
   try{return localStorage.getItem(injuryKey)==='1'}catch{return false}
  });
  await page.setViewportSize({width:390,height:844});
  await page.reload();
  await page.waitForFunction(()=>typeof company!=='undefined'&&company&&phase==='running');
  await start();
  await phoneLayout(true);
  const seed=await page.evaluate(()=>sim.seed);
  assert(Number.isInteger(seed));
  assert.equal(await page.evaluate(()=>art.injuryLevel),persisted?1:2);
  await page.tap('#joinNow');
  await page.tap('[data-action=menu]');
  await page.tap('#contents [data-action=injury]');
  assert.equal(await page.textContent(injury),persisted?'負傷・詳細':'負傷・なし');
  assert.equal(await page.evaluate(()=>dlg.open),true);
  await page.tap('#close');
  for(const [side,id,mix] of [['east',1,'槍35%・騎馬30%'],['west',9,'槍35%・鉄砲30%']]){
   await page.tap('#'+side);
   assert.equal(await page.textContent('.roster[data-id="'+id+'"] small'),mix);
   assert(await page.evaluate(()=>$('paper').scrollWidth<=$('paper').clientWidth+1));
   assert.equal(await page.locator('.sectorHeading').count(),side==='east'?3:4);
   if(side==='west'){
    for(const id of [26,27]){
     const row=page.locator('.roster[data-id="'+id+'"]');
     assert(await row.isDisabled());assert.match(await row.textContent(),/不参戦/)
    }
   }
   await page.tap('#close');
  }
  // Tap empty ground through the inverse of the clockwise UI turn.
  await page.tap('#nameToggle');
  await page.tap('#cmd-move');
  const spot=await page.evaluate(()=>{
   const r=field.getBoundingClientRect(),p=projected({x:85,y:360});
   return [r.right-p.y,r.top+p.x]
  });
  await page.touchscreen.tap(...spot);
  assert(await page.evaluate(()=>chooseUnit().order==='move'&&dist(chooseUnit().goal,{x:85,y:360})<4));
  await page.tap('#cmd-auto');
  await page.tap('#nameToggle');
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
  await phoneLayout(false);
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
  const fields='[data-map=fields]',plain='[data-map=plain]',confirm='[data-action=reset]';
  assert.equal(await page.getAttribute(plain,'aria-pressed'),'true');
  await page.click(fields);
  await page.click('#close');
  assert(await isPlain(),'Cancelling the setup changed the current map');
  await page.click('#sideBadge');
  await page.click(fields);
  await page.click(confirm);
  assert(await page.evaluate(()=>sim.terrain===Farmland));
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
   assert.equal(await page.evaluate(()=>sim.terrain.kind(chooseUnit().goal)),kind);
   await moveTo(553,125);
   const route=await page.evaluate(()=>{
    const u=chooseUnit();
    return {via:u.via,goal:u.goal,order:u.order,legs:u.afterVia.length}
   });
   assert.equal(route.order,'move');
   assert(route.legs>0&&Math.hypot(route.via.x-x,route.via.y-y)<3);
   assert(Math.hypot(route.goal.x-553,route.goal.y-125)<3);
   await page.click('#cmd-auto');
  }
  await page.keyboard.press('v');
  await checkOverview();
  assert.equal(await isPlain(),false,'Observation replaced the active map');
  await page.keyboard.press('Escape');
  await page.click('[data-action=menu]');
  await page.click('#contents [data-action=sides]');
  assert.equal(await page.getAttribute(fields,'aria-pressed'),'true');
  await page.click(plain);
  await page.click(confirm);
  assert(await isPlain());
  if(await page.getAttribute('#nameToggle','aria-pressed')==='true')await page.click('#nameToggle');
  // Select a newly added company from the roster. It uses a surname seal
  // instead of any of the historical portraits in the original catalogue.
  await page.click('#east');
  await page.click('.roster[data-id="11"]');
  assert.equal(await page.textContent('#name'),'細川 忠興');
  assert.equal(await page.evaluate(()=>getComputedStyle($('bust').firstElementChild,'::before').content),'"細川"');
  await page.click('#cmd-guard');
  assert(await page.evaluate(()=>chooseUnit().id===11&&chooseUnit().order==='guard'));
  await page.click('#cmd-auto');
  await page.keyboard.press('1');
  assert(await page.evaluate(()=>chooseUnit()===sim.me));
  // Use a real hitbox in the Matsuo position. The old waypoint is now
  // on the battle line, with no neutral company stationed there.
  const rider=await page.evaluate(()=>{
   const p=projected(company.units[10][0]);
   return [p.x+field.getBoundingClientRect().left,p.y+field.getBoundingClientRect().top-5];
  });
  await page.mouse.click(...rider);
  assert.equal(await page.textContent('#modalTitle'),'小早川秀秋');
  assert(await page.evaluate(()=>$('contents').textContent.includes(fmt(sim.units[10].hp))&&
    $('contents').textContent.includes(fmt(sim.units.filter(u=>!u.side).reduce((n,u)=>n+u.hp,0)))));
  await page.click('#close');
  await page.click('#cmd-move');
  // An unoccupied point along the old road must still allow direct travel.
  assert(await page.evaluate(()=>{
   const spot={x:390,y:391},p=projected(spot);
   return Farmland.kind(spot)==='road'&&pickedUnit(p.x,p.y)===-1
  }));
  await moveTo(390,391);
  assert(await page.evaluate(()=>chooseUnit().order==='move'&&!chooseUnit().via&&
    Math.hypot(chooseUnit().goal.x-390,chooseUnit().goal.y-391)<3));
  await moveTo(553,125);
  assert(await page.evaluate(()=>chooseUnit().order==='move'&&!chooseUnit().via&&chooseUnit().path.length===1));
  await page.click('#zoom [data-action=plus]');
  await page.click('#zoom [data-action=plus]');
  const scaled=await getView();
  for(const [width,height] of [[970,905],[1280,600],[390,844]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(w=>fw===w&&fw===field.clientWidth&&fh===field.clientHeight,width===390?height:width);
   const resized=await getView();
   assert.equal(resized.scale,scaled.scale);
   assert(Math.hypot(resized.focus.x-scaled.focus.x,resized.focus.y-scaled.focus.y)<.001);
  }
  // A finger held through a turn must not submit a destination on release.
  await page.mouse.move(175,385);await page.mouse.down();
  assert(await page.evaluate(()=>!!held&&pointers.size===1));
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>!sideways);
  assert(await page.evaluate(()=>!held&&!pinch&&!pointers.size));
  await page.mouse.up();
  assert.deepEqual(errors,[]);
  console.log('watch UI OK');
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
