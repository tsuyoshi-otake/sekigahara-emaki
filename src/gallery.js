// The gallery reuses the battlefield cels, but has its own clock and camera.
const SpriteGallery=(()=>{
 const groups=[
  ['兵種',[['bow','弓足軽',3],['gun','鉄砲足軽',9],['horse','騎馬武者',1],
           ['spear','槍足軽',6],['sword','刀武者',2]]],
  ['支援',[['flag','旗手',5],['runner','使番',3],['drum','陣太鼓',1]]],
  ['武将',ROSTER.map(([name],id)=>['lord',name,id])]
 ];
 const entries=groups.flatMap(([,items])=>items);
 const labels={
  bow:{
   idle:['休め','遠くを見る','振り返る','腰を落とす'],
   attack:['立ち姿の一射','膝をついた一射','空を仰ぐ一射'],
   react:['身をすくめる','よろける','後ろへ跳ぶ']
  },
  gun:{
   idle:['直立','膝をついて待つ','肩をほぐす','横の兵を見る'],
   attack:['立ち姿の発砲','膝をついた発砲','身を引く発砲'],
   react:['伏せる','後ずさる','煙を払う']
  },
  horse:{
   idle:['首を下げる','耳を動かす','尾を振る','鼻を鳴らす','乗り手の振り返り'],
   attack:['突進','すれ違いの一撃','馬上の振り下ろし','反転攻撃'],
   react:['急停止','いななき','体勢を崩す']
  },
  spear:{
   idle:['直立','重心を移す','見回し'],
   attack:['踏み込み','迎え撃ち','押し返し'],
   react:['踏ん張る','のけぞる','膝をつく']
  },
  sword:{
   idle:['仁王立ち','肩回し','低い姿勢'],
   attack:['斬り下ろし','横薙ぎ','走り込み'],
   react:['身をかわす','ひるむ','尻もち']
  }
 };
 const signals={lord:'号令',flag:'旗を掲げる',runner:'一礼',drum:'太鼓を打つ'};
 const moves={walk:'歩く',run:'駆ける',stop:'止まる',turn:'振り向く',brace:'構える',retreat:'退く',fall:'倒れる',rally:'再集合'};
 const panes={idle:'待機',attack:'攻撃',react:'反応',signal:'所作',move:'進退'};
 function clipsFor(role,pane,mounted){
  if(pane==='move')return Object.entries(moves).map(([state,label])=>({
   state,label,variant:0,frames:mounted&&(state==='walk'||state==='run')?HorseGait.frames:8
  }));
  if(pane==='signal')return [
   {state:'signal',label:signals[role],variant:0,frames:8},
   {state:'idle',label:'待機',variant:0,frames:role==='lord'?6:4}
  ];
  const [count,frames]=Motion.clips[role][pane];
  return Array.from({length:count},(_,variant)=>({state:pane,label:labels[role][pane][variant],variant,frames}));
 }
 const css=`
 #modal:has(.sg){width:816px}
 .sg{display:grid;grid-template-columns:minmax(0,1.28fr) minmax(0,1fr);gap:20px;color:#322214;color-scheme:light}
 .sg button:not(.portrait),.sg select{border:1px solid #886737a6;background:#fff2cf3d;min-height:39px;font:inherit;color:inherit;cursor:pointer}
 .sg button:not(.portrait):hover,.sg select:hover{background:#af7b3530;filter:none}
 .sg :focus-visible{outline:2px solid #174562;outline-offset:1px}
 .sg button:not(.portrait)[aria-pressed=true]{color:#fff6de;background:#882c1d;border-color:#6c1b10;box-shadow:inset 0 0 0 2px #882c1d,inset 0 0 0 3px #efc38795}
 .sg-pick,.sg-playback{display:grid;align-items:center;gap:7px;grid-template-columns:42px minmax(0,1fr) 42px}
 .sg-pick button{font:22px var(--serif)}
 .sg .sg-person{width:100%;padding:0 6px;text-align:center;font-size:18px;font-weight:700;letter-spacing:.1em}
 .sg-stage{position:relative;margin:10px 0;border:1px solid #866637;outline:1px solid #f4d898;outline-offset:-4px}
 .sg-view{width:100%;height:auto;display:block}
 .sg .sg-stage .portrait{padding:0;right:auto;min-height:0;position:absolute;top:6%;left:4%;width:16%;aspect-ratio:1;border-radius:50%;border:1px solid #583915;box-shadow:0 0 0 2px #f2d595}
 .sg-stage .portrait[hidden]{display:none}
 .sg-stage button[data-sg]{position:absolute;top:6%;right:4%;padding:0 10px;color:#fff0d1;background:#211910de;border:1px solid #f1d298;min-height:33px;font-size:14px}
 .sg-stage button[data-sg]:hover{background:#612418}
 .sg-playback{grid-template-columns:42px minmax(0,1fr) 4.5em;gap:12px}
 .sg-playback .icon{width:18px;height:18px}
 .sg-range{width:100%;height:32px;accent-color:#8d2d1b;margin:0;cursor:pointer}
 .sg-count{text-align:right;font:14px var(--serif);font-variant-numeric:tabular-nums;white-space:nowrap}
 .sg-directions{display:grid;gap:5px;grid-template-columns:repeat(4,minmax(0,1fr));margin-top:12px}
 .sg .sg-directions button{font-size:15px;gap:5px;min-height:43px;white-space:nowrap;transition:none}
 .sg-directions svg{width:18px;height:18px;stroke:currentColor;stroke-width:1.6;fill:none;stroke-linecap:round;stroke-linejoin:round}
 .sg-insignia:not([hidden]){display:grid;grid-template-columns:52px minmax(0,1fr);gap:10px;border-top:1px solid #90683e80;margin-top:15px;padding-top:14px}
 .sg-insignia canvas{width:100%;margin-top:6px}
 .sg-insignia dl,.sg-insignia dd{margin:0}
 .sg-insignia dl{font-size:14px;line-height:1.62}
 .sg-insignia dt{color:#842718;font-weight:700;letter-spacing:.12em;margin-bottom:2px}
 .sg-insignia dd+dt{margin-top:9px}
 .sg-panes,.sg-clips{display:grid;gap:5px}
 .sg-panes{grid-auto-flow:column;grid-auto-columns:1fr}
 .sg-clips{margin-top:10px}
 .sg-clips button{padding:0 14px;justify-content:space-between;min-height:43px}
 .sg-clips small{font:12px var(--serif)}
 .sg-clips.sg-move{grid-template-columns:1fr 1fr}
 .sg-move button{justify-content:center}
 .sg-move small{display:none}
 @container viewport (max-width:735px){
  .sg{gap:12px;font-size:14px}
  .sg .sg-directions button{font-size:14px;gap:2px}
  .sg-directions svg{width:16px;height:16px}
  .sg-clips button{padding:0 8px;min-height:38px}
 }
 @container viewport ((max-width:580px) and (min-height:510px)) or (max-width:490px){
  .sg{grid-template-columns:minmax(0,1fr)}
  .sg-clips{grid-template-columns:1fr 1fr}
  .sg-clips button{justify-content:center;padding:0 2px}
  .sg-clips small{display:none}
  #modal:has(.sg) #modalTitle{letter-spacing:.08em;font-size:20px}
  #modal:has(.sg) #modalTitle:before,#modal:has(.sg) #modalTitle:after{display:none}
 }
 @container viewport (orientation:landscape) and (max-height:570px){
  .sg{gap:12px;font-size:14px}
  .sg button,.sg select{min-height:32px}
  .sg .sg-person{font-size:16px}
  .sg-stage,.sg-clips{margin-block:6px}
  .sg-stage{width:min(100%,48cqh);margin-inline:auto}
  .sg-playback{gap:6px}
  .sg-directions{margin-top:6px}
  .sg .sg-directions button{min-height:34px}
  #modal:has(.sg) #paper{padding-block:10px}
  #modal:has(.sg) #close{top:5px}
 }
 `;
 function html(){
  let index=0;
  const options=groups.map(([group,items])=>`<optgroup label="${group}">`+
   items.map(([,name])=>`<option value="${index++}">${name}</option>`).join('')+'</optgroup>').join('');
  return `<style>${css}</style><div class="sg">
   <div>
    <div class="sg-pick">
     <button data-sg="prev" aria-label="前の人物">‹</button>
     <select class="sg-person" aria-label="兵種・支援・武将">${options}</select>
     <button data-sg="next" aria-label="次の人物">›</button>
    </div>
    <div class="sg-stage">
     <canvas class="sg-view" width="880" height="476" role="img"></canvas>
     <button class="portrait" data-action="portraits" aria-label="武将の肖像と出典を見る" hidden></button>
     <button data-sg="style"></button>
    </div>
    <div class="sg-playback">
     <button data-sg="play"></button>
     <input type="range" class="sg-range" aria-label="表示するコマ" min="1" step="1" value="1">
     <span class="sg-count" aria-hidden="true"></span>
    </div>
    <div class="sg-directions" role="group" aria-label="人物の向き">
     ${directionName.map((label,i)=>`<button data-dir="${i}" aria-label="${label}向き" aria-pressed="${i===2}">
      <svg viewBox="0 0 20 20" aria-hidden="true"><path transform="rotate(${i*45} 10 10)" d="M10 18V2M4 8L10 2L16 8"/></svg>${label}
     </button>`).join('')}
    </div>
   </div>
   <div>
    <div class="sg-panes" role="group" aria-label="動作の種類"></div>
    <div class="sg-clips" role="group" aria-label="動作"></div>
    <div class="sg-insignia" hidden>
     <canvas width="176" height="396" role="img"></canvas>
     <dl><dt>旗印（考証）</dt><dd class="sg-standard"></dd><dt>甲冑</dt><dd class="sg-armor"></dd></dl>
    </div>
   </div>
  </div>`;
 }
 function paint(c,art,a,m,pixel,dir){
  const {role,rider}=a;
  const scale=rider?6:role==='flag'?4.25:role==='sword'||role==='spear'?7.8:8.7;
  c.save();
  c.imageSmoothingEnabled=true;
  const paper=art.paper(pixel);
  const bounds=paintedBounds({pw:880,ph:476,ox:0,oy:0},paper);
  c.drawImage(paper,bounds.ox,bounds.oy,bounds.pw,bounds.ph);
  const shade=c.createRadialGradient(432,242,52,432,242,490);
  shade.addColorStop(0,pixel?'#f7e3bb3b':'#ffe8ac36');
  shade.addColorStop(.64,'#c7955106');shade.addColorStop(1,'#482e2363');
  c.fillStyle=shade;c.fillRect(0,0,880,476);
  const face=directionFace(dir);
  c.translate(440,414);
  c.scale(scale*face,scale);
  if(!a.lord&&m.state==='fall')drawFallBase(c,art,a,m,pixel,face,dir);
  else if(a.horse&&!riderInk.inCamp(a,m.state))drawMountShadow(c,dir);
  else oval(c,'#58391545',0,.7,rider?26:11,rider?3:1.7);
  if(role==='flag'&&m.state!=='fall'){
   const lift=m.state==='signal'?Math.sin(Math.PI*m.frame/m.frames):0;
   drawBearerStandard(c,art,a,pixel,face,m.frame,-.17+.17*lift,-1-4*lift)
  }
  drawFacing(c,art,a,m,pixel,dir);
  if(m.state==='attack'&&m.frame>=3&&(role==='gun'||role==='bow')){
   const {x,y,angle}=effectOrigin(role,m.variant,dir),k=m.frame-3;
   c.translate(x,y);c.rotate(angle);
   if(role==='bow'){
    line(c,ink,1,14*k,0,14*k+17,0);poly(c,ink,14*k+16,-1,14*k+20,0,14*k+16,1)
   }else{
    c.rotate(-angle);
    drawGunSmoke(c,art,angle,k*.25,m.variant,face,!reduced)
   }
  }
  c.restore()
 }
 function mount(contents,battleArt,pixel){
  const art=new Workshop(battleArt.img,battleArt.make);
  art.historicFlags=battleArt.historicFlags;art.detail=6;art.limit=12*1024*1024;
  const root=contents.querySelector('.sg'),find=sel=>root.querySelector(sel);
  const person=find('.sg-person'),view=find('.sg-view'),ctx=view.getContext('2d');
  const range=find('.sg-range'),count=find('.sg-count'),portraitEl=find('.portrait');
  const play=find('[data-sg=play]'),style=find('[data-sg=style]');
  const notes=find('.sg-insignia'),flag=notes.querySelector('canvas');
  let dir=2,actor,pane='attack',clips,current,playing=!reduced,raf=0,last=0;
  function render(){
   actor.fall=!actor.lord&&current.state==='fall';
   paint(ctx,art,actor,current,pixel,dir);
   view.setAttribute('aria-label',entries[+person.value][1]+'　'+current.label+'　'+directionName[dir]+'向き');
   range.value=current.frame+1;
   count.textContent=(current.frame+1)+' / '+current.frames+' コマ'
  }
  function showInsignia(){
   notes.hidden=!actor.lord;
   if(!actor.lord)return;
   const id=actor.u.id,c=flag.getContext('2d');
   flag.setAttribute('aria-label',entries[+person.value][1]+'隊の旗印');
   // The cited examples show the researched set even in classic mode.
   art.historicFlags=true;
   flag.height=id===0?626:396;
   c.save();c.translate(139,366);c.scale(4.1,4.1);
   drawCel(c,art.banner(id,0,0,pixel,false),-32,-84,51,90);c.restore();
   if(id===0){
    c.save();c.translate(85,616);c.scale(2.76,2.76);
    drawCel(c,art.banner(id,0,2,pixel,false),-32,-84,51,90);c.restore()
   }
   art.historicFlags=battleArt.historicFlags;
   find('.sg-standard').textContent=standardNotes[id];
   find('.sg-armor').textContent=armorNotes[id]
  }
  function tick(now){
   raf=0;
   if(!playing||!root.isConnected||!dlg.open)return;
   const delay=current.state==='idle'?300:current.state==='attack'?110:
    current.frames===HorseGait.frames?(current.state==='walk'?78:61):155;
   if(now-last>=delay){
    current.frame=(current.frame+1)%current.frames;
    last=now;render();
    if(actor.role==='gun'&&current.state==='attack'&&current.frame===3)sample('report0',.45)
   }
   raf=requestAnimationFrame(tick)
  }
  function setPlaying(enabled){
   playing=enabled;
   play.innerHTML=icon(playing?'pause':'play');
   play.setAttribute('aria-label',playing?'一時停止':'再生');
   if(playing&&!raf){last=performance.now();raf=requestAnimationFrame(tick)}
  }
  function setStyle(enabled){
   pixel=enabled;
   style.textContent=pixel?'群像図':'金屏風';
   style.setAttribute('aria-label',pixel?'金屏風に切り替える':'群像図に切り替える');
  }
  function chooseClip(index){
   current={...clips[index],frame:0};last=performance.now();
   for(const btn of root.querySelectorAll('[data-clip]'))btn.setAttribute('aria-pressed',+btn.dataset.clip===index);
   range.max=current.frames;
   render()
  }
  function choosePane(name){
   pane=name;
   actor.u.moving=pane==='move';
   for(const btn of root.querySelectorAll('[data-pane]'))btn.setAttribute('aria-pressed',btn.dataset.pane===name);
   clips=clipsFor(actor.role,name,actor.horse);
   const list=find('.sg-clips');
   list.classList.toggle('sg-move',name==='move');
   list.innerHTML=clips.map((m,i)=>`<button data-clip="${i}">${m.label}<small>${m.frames}コマ</small></button>`).join('');
   chooseClip(0)
  }
  function choosePerson(index){
   person.value=(index+entries.length)%entries.length;
   const [role,,id]=entries[+person.value],lord=role==='lord';
   // Use a fresh unit at home so a camp pose is available even after a rout.
   const u={id,x:ROSTER[id][3],y:ROSTER[id][4]};
   actor={role,lord,u,i:lord?0:3,rider:lord||role==='horse',horse:role==='horse'||lord&&id!==8};
   portraitEl.hidden=!lord;
   if(lord){portraitEl.style.cssText=portrait(id);portraitEl.dataset.id=id}
   showInsignia();
   const available=labels[role]?['idle','attack','react','move']:['signal','move'];
   find('.sg-panes').innerHTML=available.map(k=>`<button data-pane="${k}">${panes[k]}</button>`).join('');
   choosePane(available.includes(pane)?pane:available[0])
  }
  root.addEventListener('click',e=>{
   const button=e.target.closest('button');if(!button)return;
   const d=button.dataset;
   if(d.dir!==undefined){
    dir=+d.dir;
    for(const b of root.querySelectorAll('[data-dir]'))b.setAttribute('aria-pressed',b===button);
    render()
   }else if(d.pane)choosePane(d.pane);
   else if(d.clip!==undefined)chooseClip(+d.clip);
   else if(d.sg==='next'||d.sg==='prev')choosePerson(+person.value+(d.sg==='next'?1:-1));
   else if(d.sg==='style'){setStyle(!pixel);showInsignia();render()}
   else if(d.sg==='play')setPlaying(!playing)
  });
  person.addEventListener('change',()=>choosePerson(+person.value));
  range.addEventListener('input',()=>{
   setPlaying(false);current.frame=+range.value-1;render()
  });
  choosePerson(0);setStyle(pixel);setPlaying(playing)
 }
 return {html,mount}
})();
