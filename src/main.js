let sim,selected,phase='ready',speed=1,pointing=false,audioEnabled=true,audioCtx;
let spectator=false,commandView=null,pendingTerrain=OpenPlain;
let noteUntil=0,hintUntil=0,held=null,last=0,accum=0,lastUI=0,autostart=false,dialogName='',pendingSide=E,pendingDiff=1,waitingForSide=false;
const dlg=$('modal'),commands=[['move','flag','進軍','敵部隊か移動先を指定'],['guard','guard','守備','その場を守り、受ける損害を軽減'],['buff','fan','鼓舞','士気を回復し、18秒間、戦力を強化'],['auto','helm','委任','この部隊を武将の判断に任せる']];
$('orders').innerHTML=commands.map(([k,i,text,tip])=>'<button data-action="'+k+'" title="'+tip+'" id="cmd-'+k+'">'+icon(i)+'<span>'+text+'</span></button>').join('');
const chooseUnit=()=>sim.units[selected];
const sectorNames=['北','中央','南'];

function notify(txt,ms=2300){
 $('notice').textContent=txt;$('notice').classList.add('show');noteUntil=performance.now()+ms
}
function processEvents(){
 for(let e of sim.events){
  let u=sim.units[e.id];
  if(e.kind==='end')continue;
  if(e.kind==='battle')continue;
  if(e.kind==='rout'||e.kind==='news'&&u?.endedAt!=null)floatAt(u,u.outcome,'#ffc5aa');
  if(e.kind==='buff')floatAt(u,'鼓舞');
  if(e.kind!=='arrive')cue(e.kind);
  notify(e.msg,e.kind==='join'?3700:2200);
 }
 sim.events=[];
}
function text(id,v){const el=$(id);if(el.textContent!==v)el.textContent=v}
function setHint(msg,ms=0){
 const span=$('hint').querySelector('span');if(span.textContent!==msg)span.textContent=msg;
 $('hint').hidden=!msg;
 hintUntil=ms?performance.now()+ms:0
}
function guide(){
 let u=chooseUnit();
 if(pointing)setHint(compact?'敵か移動先を指定':'敵部隊か移動先を指定　／　右クリックで取消');
 else if(u.order==='move'&&!u.via&&sim.march.waypoint(u.goal))setHint(compact?'次の行き先を指定できます':'続けて敵か行き先を指定すると、ここを経由します');
 else if(phase==='ready')setHint(compact?'味方を選び、敵を指定':'味方の兵を選び、敵か行き先を指定');
 else if(phase==='paused')setHint(compact?'一時停止中':'一時停止中　｜　部隊に命令を出せます');
 else if(phase==='ended')setHint('合戦終了');
 else if(u.order==='attack')setHint(u.name+'隊　対　'+u.goal.name+'隊');
 else setHint('');
}
function setupGame(side=E,diff=1,observe=false,terrain=OpenPlain){
 silence(true);orchestra=new FieldSound(sample);sim=new Battle(side,diff,Math.floor(Math.random()*2**32),terrain);selected=general(side);phase='ready';pointing=false;speed=1;fx=[];accum=0;
 spectator=observe;
 if(!spectator)sim.note(army(side)+'を指揮。敵大将・'+sim.foe.name+'の撃破を目指せ。');
 sim.events=[];noteUntil=0;$('notice').classList.remove('show');$('inspect').style.display='none';
 buildMarkers();select(selected,false);switchPhase();setSpeed(1);guide();
 if(screenMode!=='title')draw(performance.now()/1000)
}
function setSpeed(n){
 speed=n;for(const b of $('speeds').children){b.classList.toggle('current',+b.dataset.speed===n);b.setAttribute('aria-pressed',+b.dataset.speed===n)}
}
function switchPhase(){
 dirty=true;nextFrame=0;
 let play=phase==='running';
 if(!play)showBar();
 $('start').innerHTML=icon(play?'pause':phase==='ended'?'log':'play')+({ready:'開戦',running:'一時停止',paused:'再開',ended:'戦績'})[phase];
 $('start').classList.toggle('playing',play);
 text('watchPause',play?'一時停止':'再開'); updateSound();
 $('sideBadge').innerHTML=army(sim.side)+(phase==='ready'?icon('swap'):'');
 $('sideBadge').title=phase==='ready'?'陣営・戦場・難易度を変更':'自軍の部隊一覧';
 $('sideBadge').setAttribute('aria-label',$('sideBadge').title);
 text('goal',sim.foe.name+'を撃破せよ');guide();refreshHUD();
}
function togglePlay(){
 if(screenMode==="title"){newBattle();return}
 if(phase==='ended'){openPanel('result');return}
 if(phase==='running')phase='paused';
 else{
  if(phase==='ready'){sim.note('両軍、関ヶ原にて開戦！');sim.events=[];cue('start');notify('開戦　　'+army(sim.side)+'、いざ出陣！',1500)}
  phase='running'
 }
 last=performance.now();switchPhase()
}
function select(id,locate=false){
 dirty=true;
 let u=sim.units[id];if(!u.hp||u.inactive||u.side!==sim.side)return;
 selected=id;pointing=false;
 $('bust').firstElementChild.style.cssText=portrait(id);
 $('info').className=faction(u.side);text('name',BATTLE_ROSTER[id][0]);
 if(locate&&scale>1)centerOn(u);
 guide();refreshHUD()
}
// Use the same intent in the command strip, roster and pointer details.
// Last tick's AI plan must not cover a manual order or the final result.
function unitStatus(u,detail=false){
 if(phase==='ended'||!inField(u))return u.outcome;
 if(u.order==='attack')return detail&&u.goal?u.goal.name+'隊へ攻撃':'攻撃中';
 if(u.order==='move')return '進軍中';
 if(u.order==='guard')return u.contact?'守備・交戦中':'守備中';
 if(u.order==='auto'&&u.maneuverName?.trim())return u.maneuverName;
 if(u.retreating)return '後退中';
 if(u.contact)return detail?sim.units[u.engaged].name+'隊と交戦':'交戦中';
 if(sim.breakout&&u.id===9)return '南東へ離脱中';
 if(sim.breakout&&u.id===1&&u.assigned===9)return '島津隊を追撃';
 if(!u.moving)return '待機中';
 if(u.leader&&!u.flanking)return '本陣を移動中';
 if(detail&&u.assigned>=0)return sim.units[u.assigned].name+'隊へ'+(u.flanking?'側撃':'進軍');
 return '進軍中'
}
function opponentDetail(u){
 if(phase==='ended'||u.order!=='auto'||!inField(u))return '';
 const v=sim.units[u.contact?u.engaged:u.assigned];
 if(!v||!inField(v)||v.side===u.side)return '';
 return (u.contact?'交戦相手　':'担当の敵　')+v.name+'隊　'
}
function refreshHUD(){
 let u=chooseUnit();
 text('time',clock(sim.t));
 text('hourName',['辰の刻','巳の刻','午の刻','未の刻','申の刻'][Math.floor((sim.t+30)/60)]);text('eastSum',fmt(sim.total(E)));text('westSum',fmt(sim.total(W)));
 text('count',fmt(u.hp));text('spirit',Math.round(u.morale)+'');
 $('hp').style.transform='scaleX('+u.hp/u.cap+')';$('morale').style.transform='scaleX('+u.morale/100+')';
 let status=unitStatus(u,true);
 if(inField(u)&&phase!=='ended'){
  if(u.buff>0)status+='  ·  鼓舞 '+Math.ceil(u.buff)+'秒';
  if(pointing)status='命令先を選択'
 }
 const ground=sim.terrain.kind(u);
 const title=ground==='plain'?rankShare(u.troops,u.troops.main):groundNames[ground].split('・')[0];
 text('order',sectorNames[u.sector]+'　'+title+'　'+status);
 $('order').title=opponentDetail(u)+groundNames[ground]+'　'+Troops.roles.map(r=>Troops.names[r]+' '+Math.round(u.troops.mix[r]*100)+'%').join('　');
 for(const b of $('orders').children){
  let k=b.dataset.action;let active=pointing?k==='move':k===u.order||k==='move'&&u.order==='attack'||k==='buff'&&u.buff>0;
  b.classList.toggle('active',active);b.setAttribute('aria-pressed',active);
  b.disabled=(k==='buff'&&u.cool>0)||phase==='ended';
  if(k==='buff')b.lastElementChild.textContent=u.cool?Math.ceil(u.cool)+'秒':'鼓舞'
 }
 field.style.cursor=pointing?'crosshair':scale>1?'grab':'default'
}
function sendOrder(key,target){
 dirty=true;
 let u=chooseUnit();if(!sim.order(u,key,target))return;
 pointing=false;processEvents();
 if(key!=='buff'){
  const line={auto:'武将に指揮を委ねました',guard:'この位置を守ります',move:'指定地へ進軍',attack:(target?.name||'')+'隊に攻撃'};
  const via=u.via?'　'+groundNames[sim.terrain.kind(u.via)].split('・')[0]+'経由':'';
  const ground=key==='move'?'　'+groundNames[sim.terrain.kind(u.goal)]:'';
  notify(u.name+'隊　'+line[key]+via+ground,1550);cue(key==='attack'?'move':key)
 }
 guide();refreshHUD()
}
function clickUnit(id){
 let u=sim.units[id];if(!u.hp||phase==='ended')return;
 if(u.inactive){notify(u.name+'隊は南宮山に留まり、参戦しません。');return}
 if(u.side===0){openPanel('pact');return}
 if(u.side===sim.side){select(id);cue('click')}
 else sendOrder('attack',u)
}
const rankLabels={spear:'槍',sword:'刀',horse:'騎馬',bow:'弓',gun:'鉄砲'};
function rankShare(troops,role){
 return rankLabels[role]+Math.round(troops.mix[role]*100)+'%';
}
function rosterMix(troops){
 const ranked=Troops.roles.slice().sort((a,b)=>troops.mix[b]-troops.mix[a]);
 return ranked.slice(0,2).map(role=>rankShare(troops,role)).join('・');
}
function listUnits(s){
 const armyUnits=sim.units.filter(u=>u.side===s);
 function entry(u){
  const available=inField(u);
  return `<button class="menuEntry roster ${faction(s)}" data-action="roster" data-id="${u.id}" ${available?'':'disabled'}>
    <span class="portrait" aria-hidden="true" style="${portrait(u.id)}"></span>
    <span>${u.name}${u.leader?'　大将':''}<br><small>${rosterMix(u.troops)}</small></span>
    <span>${available?fmt(u.hp)+' 人<br>士気 '+Math.round(u.morale)+'　':u.endedAt?clock(u.endedAt)+'　':''}${unitStatus(u)}</span>
   </button>`
 }
 return [...sectorNames,'南宮山'].map((name,index)=>{
  const group=armyUnits.filter(u=>(u.inactive?3:u.sector)===index);
  if(!group.length)return '';
  const total=index===3?'総兵力に含まず':fmt(group.reduce((n,u)=>n+Math.round(u.hp),0))+' 人';
  return `<h3 class="sectorHeading">${name}<small>${total}</small></h3>`+
   group.map(entry).join('')
 }).join('')
}
function menuButton(key,label,i=''){return '<button class="menuEntry" data-action="'+key+'">'+(i?icon(i):'')+label+'</button>'}
function major(key,label){return '<button class="primary" data-action="'+key+'">'+label+'</button>'}
function openPanel(key,portraitId=0){
 if(!dlg.open){autostart=phase==='running';dlg.showModal();updateSound()}
 dialogName=key;$('inspect').style.display='none';
 let html='',title='';dlg.classList.toggle('gallery',key==='gallery');
 if(key==='help'){
  title='遊び方';
  html=`<h3>一　合戦に勝つには</h3><p>敵大将を敗走させるか、その部隊を壊滅させれば勝利。16時まで決着がつかなければ、残存兵力の多い軍が勝ちます。開戦前は下の陣営名から陣営・戦場・難易度を選べます。</p>
   <h3>二　武将に命令する</h3><p>味方の兵や部隊名を選び、敵を押すと攻撃、地面を押すと移動します。開戦前や一時停止中にも指示できます。各隊は委任で始まります。上の兵力を押すと、担当戦区ごとに各隊の行動と士気を確認できます。合戦後は「戦績」で両軍の部隊ごとの結末を見られます。</p>
   <p><b>進軍</b>　敵か目的地を指定。到着後は守備。<br><b>守備</b>　現在地に留まり、受ける損害を軽減。<br><b>鼓舞</b>　士気を24回復し、18秒間戦力を強化。再使用は58秒後。<br><b>委任</b>　選択した武将の判断で部隊を動かします。</p>
   <h3>三　勝機をつかむ</h3><p>委任中は北・中央・南に分かれて戦います。前列が敵を受け止め、空いたところに後列が入ります。相手が崩れた隊は隣の戦区へ回り込みます。</p>
   <p>損害が重なると士気が下がり、部隊は後退します。側面を突かれたり、近くの味方が敗走したりすると、まだ兵が残っていても隊が崩れます。士気が低い味方には「鼓舞」を使いましょう。</p>
   <h3>四　委任中の戦況</h3><p><b>8時</b>　井伊・松平両隊が福島隊の脇から先陣を切ります。島津隊は攻められるまで静観します。<br><b>11時</b>　徳川家康が本陣を前に進めます。<br><b>正午</b>　松尾山の小早川隊と脇坂・朽木・小川・赤座の各隊が東軍に加わります。正午までに小早川隊を押すと、自軍に引き入れる密約を結べます。<br><b>終盤</b>　西軍が崩れると、島津隊は南東へ離脱を図り、井伊隊が追います。南宮山の毛利・吉川両隊は最後まで参戦せず、兵力の集計からも外れます。</p>
   <h3>五　兵種と地形</h3><p>各隊の槍足軽・刀武者・騎馬武者・弓足軽・鉄砲足軽の割合は異なります。弓と鉄砲は射程に入ると自動で攻撃し、進軍の移動中は休止します。弓が当たると移動が鈍り、鉄砲の一斉射後は自隊の移動が少し遅くなります。</p>
   <p>「原野」では一面の平地を自由に移動できます。「田畑と街道」では、幅の広い街道で速く進み、水田・小川・坂では足が遅くなります。林では視界が狭まり、岩と柵は自動で迂回します。「進軍」を押して街道か小川を選び、続けて敵か行き先を指定すると、先に選んだ場所を経由します。</p>
   <h3>六　動く屏風を楽しむ</h3><p>「軍議」から「兵種と武将の図鑑」を開き、兵の動作と武将の号令をコマ送りで鑑賞できます。「武将の肖像」では11人の絵の全体と出典を確認できます。肖像のない武将には名字の印を表示します。</p>
   <p>「群像図」「金屏風」で画風を切り替えられます。「旗・絵巻」を押すと、旗印を史料や伝承に基づく考証版に切り替えられます。表題や観戦画面の「負傷」と軍議の「負傷描写」で、なし・出血のみ・詳細（出血と部位の切断）を切り替えられます。金屏風の観戦では、左上の「金雲」で雲を消せます。「部隊名」を消しても兵を直接選べます。「絵巻で観戦」または V キーで観戦します。金屏風は戦場全体を映し、群像図は戦況を自動追尾します。Esc キーで指揮に戻ります。</p>
   <p class="minor">戦場はピンチ操作やホイール、＋で拡大し、ドラッグで移動。上部の兵力で部隊一覧を、左下で戦況を確認できます。スペースで開戦・一時停止、数字の1〜5で自軍の主な5隊を選択、Q・W・E・Rで順に進軍・守備・鼓舞・委任、Escで指定を取り消します。</p>
   <p class="minor">音量は「軍議」で調整できます。M キーで消音・解除。F キーで描画速度を表示します。<br>兵数・布陣・地形・参戦条件はゲーム用に調整しています。</p>`+major('close','戦場に戻る')
 }else if(key==='menu'){
  title='軍議';
  html='<p class="center">'+army(sim.side)+'　'+sim.me.name+'　／　難易度　'+['初級','標準','上級'][sim.difficulty]+'</p>'+volumeForm()+menuButton('sides',phase==='ready'?'陣営・難易度を選ぶ':'新しい合戦を始める','swap')+menuButton('army','自軍の部隊一覧','helm')+menuButton('history','戦況記録','log')+menuButton('help','遊び方','book')+menuButton('sprites','兵種と武将の図鑑','helm')+menuButton('flags',flagLabel())+menuButton('injury','')+menuButton('portraits','武将の肖像','book')+menuButton('gallery','元の屏風絵を鑑賞','fit')+menuButton('credits','音の出典','sound')+menuButton('backTitle','表題に戻る','play')+(document.fullscreenEnabled?menuButton('fullscreen',document.fullscreenElement?'全画面を解除':'全画面表示','fit'):'')+major('close','戦場に戻る')
 }else if(key==='credits'){
  title='音の出典';
  html='<h3>音楽</h3><p>「龍太鼓」　伊藤ケイスケ<br>OpenTracks　トラック2（ループ版）</p><h3>合戦と筆の音</h3><p>VSQ plus+<br>法螺貝、銅鑼、鬨の声、戦場の雰囲気、筆の音。各音源を編集し、太鼓や遠くのざわめきと組み合わせています。</p><p class="minor">© VSQ　vsq.co.jp/plus/　音源の権利は各制作者に帰属します。素材そのものの再配布はお控えください。</p><h3>蹄、足音、交戦の音</h3><p>OpenGameArt.org　／　CC0 素材を編集</p><p class="minor">蹄　Horse gallop on different surfaces より grass、ground、muffled（congusbongus 編、StephenSaldanha、D4XX、MrFizzywig）<br>足音　Footsteps Leather, Cloth, Armor（HaelDB）<br>交戦　20 Sword Sound Effects（StarNinjas）</p><p class="minor">ゲーム内の音源の抽出、他の用途への転用、再配布を禁じます。この利用条件をお守りください。</p>'+major('menu','軍議に戻る')
 }else if(key==='backTitle'){
  title='表題に戻る';html='<p>現在の合戦を終了し、表題画面に戻ります。</p>'+major('title','合戦を終了')+menuButton('close','戦場に戻る')
 }else if(key==='pact'){
  title='小早川秀秋';
  const unable=sim.me.hp<=2000;
  html=`<div class="portrait resultPic" style="${portrait(10)}"></div>
   <p class="center">松尾山　小早川隊　${fmt(sim.units[10].hp)} 人<br>脇坂・朽木・小川・赤座を含めて計 ${fmt(sim.total(0))} 人</p>`;
  if(sim.pact)html+='<p>密約が成立しました。正午に5隊が'+army(sim.side)+'に合流し、各隊の士気が15上がります。</p>';
  else html+='<p>'+(sim.side===W?'正午に5隊が東軍に加わります。密約を結べば、5隊を西軍に引き入れられます。':'密約を結ばなくても、正午に5隊が東軍に加わります。')+'</p><p>密約を結ぶと、参戦時に5隊の士気がそれぞれ15上がります。使者を守るため、'+sim.me.name+'隊から2,000人が戦場を離れます。</p>'+(unable?'<p>大将の兵力が不足しています。</p>':major('pact','密約を結ぶ　−2,000人'));
  html+=menuButton('close',sim.pact?'戦場に戻る':'今は見送る')
 }else if(key==='army'||key==='armyE'||key==='armyW'){
  const s=key==='army'?sim.side:key==='armyE'?E:W;
  title=army(s)+(phase==='ended'?'の戦績':'の布陣');html='<p class="center">総兵力　'+fmt(sim.total(s))+' 人</p>'+listUnits(s);
  if(phase==='ended')html+=menuButton('result','戦績に戻る');
  else if(s!==sim.side&&phase==='ready')html+=major(s===W?'pickW':'pickE',army(s)+'を指揮する');
  else html+='<p class="minor">'+(s===sim.side?'武将名を押すと、その部隊を選択します。':'武将名を押すと、敵の位置を確認できます。')+'</p>';
 }else if(key==='sides'){
  title='陣営を選択';pendingSide=sim.side;pendingDiff=sim.difficulty;pendingTerrain=sim.terrain;
  html='<div class="options">'+[W,E].map(s=>'<button class="choice lord '+faction(s)+(s===pendingSide?' chosen':'')+'" data-action="setSide" data-side="'+s+'"><span class="portrait" style="'+portrait(general(s))+'"></span>'+army(s)+'<small>'+nameOf(general(s))+'</small></button>').join('')+'</div>';
  html+='<h3>戦場</h3><div class="options">'+[[OpenPlain,'plain','原野'],[Farmland,'fields','田畑と街道']].map(([terrain,id,label])=>{
   const selected=terrain===pendingTerrain;
   return '<button class="choice'+(selected?' chosen':'')+'" data-action="setMap" data-map="'+id+'" aria-pressed="'+selected+'">'+label+'</button>'
  }).join('')+'</div>';
  html+='<h3>難易度</h3><div class="options">'+['初級','標準','上級'].map((d,i)=>'<button class="choice '+(i===pendingDiff?'chosen':'')+'" data-action="setDiff" data-diff="'+i+'">'+d+'</button>').join('')+'</div><p class="minor">'+(sim.t>0?'今の合戦を終え、選んだ陣営で最初から始めます。':'味方の兵を選び、行き先を指定します。準備が整ったら「開戦」を押してください。')+'</p>'+major('reset','この布陣で始める');
 }else if(key==='history'){
  title='戦況記録';
  html=sim.log.map(e=>'<div class="log"><b>'+e.time+'</b><span>'+e.msg+'</span></div>').join('')+major('close','戦場に戻る')
 }else if(key==='result'){
  title=sim.winner===0?'引き分け':spectator?army(sim.winner)+'勝利':sim.side===sim.winner?'勝利':'敗北';
  const broken=sim.units.filter(u=>u.outcome==='敗走'||u.outcome==='壊滅');
  const firstTime=Math.min(...broken.map(u=>u.endedAt));
  html=`<div class="portrait resultPic" style="${portrait(general(sim.winner||sim.side))}"></div>
   <p class="center">${clock(sim.t)}　${sim.reason}${sim.winner?'<br>'+army(sim.winner)+'が関ヶ原を制しました。':''}</p>`;
  for(const u of broken)if(u.endedAt===firstTime){
   html+=`<div class="log"><b>${clock(firstTime)}</b> ${sectorNames[sectorAt(u.y)]}で${u.name}隊が最初に${u.outcome}</div>`
  }
  html+='<div class="options">'+[W,E].map(s=>menuButton(s===W?'armyW':'armyE',
   '<span>'+army(s)+'の戦績<br>残存 '+fmt(sim.total(s))+' 人</span>')).join('')+'</div>'+
   major('resetSame','もう一度遊ぶ')+menuButton('sides','陣営・戦場・難易度を変更')+menuButton('history','戦況を振り返る');
 }else if(key==='sprites'){
  title='兵種と武将の図鑑';html=SpriteGallery.html()+major('close','戦場に戻る')
 }else if(key==='portraits'){
  title='武将の肖像';html=Portraits.html()
 }else if(key==='gallery'){
  title='関ヶ原合戦図屏風';html='<div id="artView"><img src="'+document.getElementById('art').src+'" alt="関ヶ原合戦図屏風" draggable="false"></div><p class="minor center">絵を押すと拡大・縮小できます。拡大中はスクロールで移動できます。</p>'
 }
 text('modalTitle',title);$('contents').innerHTML=html;
 if(key==='menu')showInjury();
 if(key==='portraits')Portraits.mount($('contents'),portraitId);
 if(key==='sprites')SpriteGallery.mount($('contents'),art,pixel);
 $('paper').scrollTop=0;$('close').focus({preventScroll:true})
}
function closePanel(){
 dirty=true;dlg.close();dialogName='';last=performance.now();autostart=false;updateSound();
}
function reset(s,d,terrain=sim.terrain){phase='ready';closePanel();resetScore();setMode('play');setupGame(s,d,false,terrain)}
function flagLabel(){return art.historicFlags?'旗・考証':'旗・絵巻'}
const injuryKey='sekigahara.injuryLevel';
const injuryNames=['なし','出血のみ','出血と部位の切断'];
function savedInjury(){
 try{
  const value=localStorage.getItem(injuryKey);
  if(value!==null&&/^[012]$/.test(value))return Number(value)
 }catch{} // Storage can be unavailable when opening the standalone file.
 return 2
}
function showInjury(){
 const n=art.injuryLevel,next=injuryNames[(n+1)%3];
 for(const button of document.querySelectorAll('[data-action=injury]')){
  button.disabled=false;
  button.textContent=button.classList.contains('menuEntry')?'負傷描写　'+injuryNames[n]:
   '負傷・'+['なし','出血','詳細'][n];
  button.title='負傷描写は「'+injuryNames[n]+'」。押すと「'+next+'」に切り替えます';
  button.setAttribute('aria-label',button.textContent+'。'+button.title)
 }
}
function action(k,b){
 if(k==='watch'){watchGame();return}
 if(['setSide','setDiff','setMap','army','help','menu','history','credits'].includes(k))cue('click');
 if(k==='new'){newBattle();cue('click');return}
 if(k==='injury'){
  art.injuryLevel=(art.injuryLevel+1)%3;
  try{localStorage.setItem(injuryKey,String(art.injuryLevel))}catch{}
  showInjury();dirty=true;return
 }
 if(k==='flags'){
  art.historicFlags=!art.historicFlags;
  for(const button of document.querySelectorAll('[data-action=flags]')){
   button.textContent=flagLabel();
   button.title=art.historicFlags?'旗印を絵巻版に戻す':'旗印を考証版に切り替える'
  }
  dirty=true;return
 }
 if(k==='mist'){
  art.mist=!art.mist;b.setAttribute('aria-pressed',art.mist);
  dirty=true;return
 }
 if(k==='art'){pixel=!pixel;paintMode();return}
 if(k==='names'){namesVisible=!namesVisible;tokenLayer.classList.toggle('noNames',!namesVisible);b.setAttribute('aria-pressed',namesVisible);draw(performance.now()/1000);return}
 if(k==='watchPause'){togglePlay();return}
 if(k==='title'){if(dlg.open)closePanel();titleScreen();return}
 if(k==='resumeGame'){returnToGame();return}
 if(k==='close')closePanel();
 else if(k==='start')togglePlay();
 else if(k==='speed'){setSpeed(+b.dataset.speed);cue('click')}
 else if(k==='move'){pointing=!pointing;guide();refreshHUD();cue('click')}
 else if(['guard','buff','auto'].includes(k))sendOrder(k);
 else if(k==='locate'){if(scale===1)zoomAt(2.6);centerOn(chooseUnit())}
 else if(k==='sound'){
  audioEnabled=!audioEnabled;setToggle();soundStart();updateSound();cue('click');notify('音声　'+(audioEnabled?'オン':'オフ'),900)
 }else if(k==='sides'&&b.id==='sideBadge'&&phase!=='ready')openPanel('army');
 else if(k==='minus'||k==='plus'||k==='fit')zoomAt(k==='fit'?1:scale+(k==='plus'?.55:-.55));
 else if(k==='setSide'||k==='setDiff'||k==='setMap'){
  if(k==='setSide')pendingSide=+b.dataset.side;
  else if(k==='setDiff')pendingDiff=+b.dataset.diff;
  else pendingTerrain=b.dataset.map==='fields'?Farmland:OpenPlain;
  for(const el of b.parentNode.children){
   el.classList.toggle('chosen',el===b);
   el.setAttribute('aria-pressed',el===b)
  }
 }else if(k==='reset'){reset(pendingSide,pendingDiff,pendingTerrain);cue('move')}
 else if(k==='resetSame')reset(sim.side,sim.difficulty);
 else if(k==='pickW'||k==='pickE')reset(k==='pickW'?W:E,sim.difficulty);
 else if(k==='pact'){closePanel();sim.negotiate();processEvents();refreshHUD()}
 else if(k==='fullscreen'){
  closePanel();(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('この画面では全画面を利用できません'))
 }else if(k==='roster'){
  let u=sim.units[+b.dataset.id];closePanel();
  if(u.side===sim.side)select(u.id,true);
  else {if(scale<=1.02)zoomAt(1.5);centerOn(u);notify(u.name+'隊　兵力 '+fmt(u.hp))}
 }else if(k==='portraits')openPanel(k,Number(b.dataset.id||0));
 else openPanel(k)
}
dlg.addEventListener('cancel',e=>{e.preventDefault();closePanel()});
document.addEventListener('pointerdown',soundStart,{passive:true});
document.addEventListener('keydown',soundStart,{capture:true});
document.addEventListener('click',e=>{
 // A touch may retarget its compatibility click to a just-revealed button.
 // Keyboard activation (detail 0) never belongs to the wake-up gesture.
 if(wakeTap&&e.detail){wakeTap=false;return}
 if(e.target===dlg){closePanel();return}
 if(e.target.closest('#artView img')){e.target.classList.toggle('large');return}
 let b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.action)action(b.dataset.action,b);
 else if(b.classList.contains('unit')&&e.detail===0)clickUnit(+b.dataset.id);
});
function pos(e){
 const r=field.getBoundingClientRect();
 return sideways?{x:e.clientY-r.top,y:r.right-e.clientX}:{x:e.clientX-r.left,y:e.clientY-r.top}
}
const pointers=new Map();
let pinch=null;
field.addEventListener('pointerdown',e=>{
 if(screenMode!=='play'||e.button!==0||e.target.closest('.mapBtn'))return;
 let p=pos(e);pointers.set(e.pointerId,p);
 field.setPointerCapture(e.pointerId);
 if(pointers.size>1){
  let [a,b]=Array.from(pointers.values());
  pinch={s:scale,d:dist(a,b)||1,x:(a.x+b.x)/2,y:(a.y+b.y)/2,ox,oy};held=null;return
 }
 held={...p,sx:ox,sy:oy,id:e.target.closest('.unit')?.dataset.id,moved:false};
 $('inspect').style.display='none'
});
field.addEventListener('pointermove',e=>{
 if(screenMode!=='play')return;
 const p=pos(e);
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,p);
 if(pinch&&pointers.size>=2){
  let [a,b]=Array.from(pointers.values()),s=clamp(pinch.s*dist(a,b)/pinch.d,1,5);
  setView(s,(a.x+b.x)/2-(pinch.x-pinch.ox)*s/pinch.s,(a.y+b.y)/2-(pinch.y-pinch.oy)*s/pinch.s);return
 }
 if(held){
  if(dist(p,held)>7)held.moved=true;
  if(held.moved&&scale>1)setView(scale,held.sx+p.x-held.x,held.sy+p.y-held.y)
 }else if(e.pointerType==='mouse'){
  const tip=$('inspect'),b=e.target.closest('.unit'),pick=b?+b.dataset.id:pickedUnit(p.x,p.y);
  if(e.target.closest('.mapBtn')){tip.style.display='none';return}
  let label;
  if(pick<0){
   const ground=sim.terrain.kind(unproject(p.x,p.y));
   if(ground==='plain'){tip.style.display='none';return}
   label=groundNames[ground]
  }else{
   const u=sim.units[pick];
   if(u.inactive)label='南宮山　'+u.name+'隊　不参戦';
   else if(!u.side)label=u.name+'隊　'+fmt(u.hp)+'人　'+(sim.pact?'正午に自軍へ加勢':'小早川秀秋と交渉');
   else label=(phase==='ended'?'':u.side===sim.side?'選択　':'攻撃　')+sectorNames[u.sector]+'　'+u.name+'隊　'+
    unitStatus(u)+'　'+opponentDetail(u)+fmt(u.hp)+'人　士気 '+Math.round(u.morale)+'　'+rosterMix(u.troops);
  }
  if(tip.textContent!==label||tip.style.display!=='block'||tip.stageWidth!==fw){
   tip.textContent=label;tip.style.display='block';tip.stageWidth=fw;
   tip.w=tip.offsetWidth;tip.h=tip.offsetHeight
  }
  tip.style.left=clamp(p.x+14,4,fw-tip.w-4)+'px';tip.style.top=clamp(p.y+26,0,fh-tip.h-2)+'px'
 }
});
field.addEventListener('pointerleave',()=>{$('inspect').style.display='none'});
field.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);pinch=null;held=null});
field.addEventListener('pointerup',e=>{
 pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;
 let h=held;held=null;if(screenMode!=='play'||!h||h.moved||e.button!==0||phase==='ended'||dlg.open)return;
 if(h.id!=null)clickUnit(+h.id);
 else{
  const destination=unproject(h.x,h.y);
  const waypoint=pointing&&sim.march.waypoint(sim.terrain.snap(destination));
  const pick=waypoint?-1:pickedUnit(h.x,h.y);
  if(pick!==-1)clickUnit(pick);else sendOrder('move',destination)
 }
});
field.addEventListener('wheel',e=>{if(screenMode!=='play')return;e.preventDefault();const p=pos(e);zoomAt(scale*(e.deltaY>0?.86:1.16),p.x,p.y)},{passive:false});
field.addEventListener('contextmenu',e=>{e.preventDefault();pointing=false;guide();refreshHUD()});
document.addEventListener('keydown',e=>{
 if(e.repeat||dlg.open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(!company)return;
 if(e.code==='KeyF'){toggleFps();return}
 if(e.code==='KeyM'){action('sound');return}
 if(e.key==='Enter'&&e.target.closest('button'))return;
 if(e.key==='Escape'&&screenMode==='watch'){returnToGame();return}
 if(screenMode==='title'&&(e.key==='Enter'||e.code==='Space')){e.preventDefault();newBattle();return}
 if(screenMode==='title')return;
 if(e.key==='Escape'){pointing=false;guide();refreshHUD();return}
 if(e.code==='Space'){e.preventDefault();soundStart();togglePlay();return}
 if(e.key.toLowerCase()==='v'){if(screenMode==='watch')returnToGame();else watchGame();return}
 if(screenMode!=='play')return;
 if(e.key==='?')openPanel('help');
 if(phase==='ended')return;
 if(/^[1-5]$/.test(e.key))select(general(sim.side)+Number(e.key)-1,true);
 if(e.key.toLowerCase()==='q')action('move');
 if(e.key.toLowerCase()==='w')sendOrder('guard');
 if(e.key.toLowerCase()==='e')sendOrder('buff');
 if(e.key.toLowerCase()==='r')sendOrder('auto');
});
document.addEventListener('visibilitychange',()=>{
 fpsSince=0;dirty=true;
 if(document.hidden&&phase==='running'&&screenMode!=='title'){phase='paused';switchPhase()}
 last=performance.now()
});
function clearGesture(){
 pointers.clear();held=null;pinch=null
}
function fitViewport(){
 clearGesture();
 if(company){resizeStage(screenMode==='play'?view:null);guide()}
}
window.addEventListener('resize',fitViewport);
// Insets and browser bars can settle after the orientation resize event.
if(window.ResizeObserver)new ResizeObserver(()=>{
 if(fw!==field.clientWidth||fh!==field.clientHeight)fitViewport()
}).observe(field);

let unlocked=false,wakeTap=false,barIdle=0;
function showBar(){
 if(screenMode==='watch'){barIdle=0;gameEl.classList.remove('calm')}
}
window.addEventListener('pointermove',showBar);
window.addEventListener('pointerdown',e=>{
 if(e.isPrimary)wakeTap=screenMode==='watch'&&gameEl.classList.contains('calm');
 unlocked=true;showBar()
});
window.addEventListener('keydown',()=>{unlocked=true;showBar()},{capture:true});
document.addEventListener('visibilitychange',()=>{last=performance.now();updateSound()});
function setMode(mode){
 if(mode==='watch')commandView=screenMode==='play'?view:null;
 const restore=screenMode==='watch'&&mode==='play'?commandView:null;
 if(mode!=='watch')commandView=null;
 screenMode=mode;
 gameEl.className=mode==='play'?'':mode==='watch'?'film':'film opening';
 $('inspect').style.display='none';$('notice').classList.remove('show');
 clearGesture();showBar();resizeStage(restore);updateSound()
}
function paintMode(){
 $('mist').hidden=pixel;
 $('watchLive').title=pixel?'戦況を自動追尾':'戦場全体を観戦';
 for(const b of document.querySelectorAll('.artButton')){b.textContent=pixel?'群像図':'金屏風';b.title=pixel?'金屏風に切り替える':'群像図に切り替える'}
 draw(performance.now()/1000)
}
function advance(){
 sim.tick(1/30);company.update(1/30)
}
function titleScreen(){
 setMode('title');filmClock=0;setupGame();
 for(let j=0;j<202;j++)advance();
 phase='running';sim.events=[];last=performance.now();accum=0;
 draw(last/1000)
}
function newBattle(){
 if(!company)return;
 resetScore();setMode('play');setupGame(E,1);openPanel('sides')
}
function watchGame(){
 if(!company)return;
 const fromTitle=screenMode==='title';
 if(phase==='ended'){openPanel('result');return}
 if(fromTitle){resetScore();setupGame(E,1,true)}
 company.resumeShot=!fromTitle&&(sim.t>2||speed!==1);company.lens=null;setMode('watch');filmClock=0;
 text('joinNow',fromTitle?'指揮を執る':'指揮に戻る');
 if(phase!=='running')togglePlay();else updateSound();
 draw(performance.now()/1000);
 // Building the first landscape can be expensive on software renderers.
 // Count the visible time after painting, not the time spent preparing it.
 last=performance.now();showBar()
}
function returnToGame(){
 spectator=false;
 setMode('play');if(phase==='running')phase='paused';switchPhase();guide();last=performance.now();draw(last/1000)
}

const fpsLabel=$('fps');
let fpsSince=0,fpsCount=0,nextFrame=0;
function toggleFps(){
 fpsLabel.hidden=!fpsLabel.hidden;fpsSince=0;
 fpsLabel.textContent='FPS'
}
function present(now){
 if(dlg.open||document.hidden){fpsSince=0;return}
 const live=phase==='running';
 const active=live||held||pinch||fx.length;
 const idle=phase==='ready'&&!reduced;
 if(!fpsLabel.hidden){
  if(!fpsSince){fpsSince=now;fpsCount=0}
  if(now-fpsSince>=1000){
   fpsLabel.textContent=Math.round(fpsCount*1000/(now-fpsSince))+' FPS';
   fpsSince=now;fpsCount=0
  }
 }
 if(!dirty&&!active&&!idle)return;
 const period=1000/(active||dirty?60:15);
 // Carry the fractional deadline over refreshes such as 90 and 144 Hz.
 // Never replay skipped renders after a long frame or a background tab.
 if(!dirty&&now+.5<nextFrame)return;
 nextFrame=dirty||now-nextFrame>=period?now+period:nextFrame+period;
 dirty=false;
 draw(now*.001,live?clamp(accum*30,0,1):1);
 if(!fpsLabel.hidden)fpsCount++
}
function loop(now){
 let dt=Math.min(.32,Math.max(0,(now-last)*.001));last=now;
 if(!dlg.open&&phase==='running'&&!document.hidden){
  if(screenMode==='watch'&&barIdle<2.9){
   barIdle+=dt;
   if(barIdle>=2.9)gameEl.classList.add('calm')
  }
  const front=screenMode==='title',previousTime=sim.t;
  if(screenMode!=='play')filmClock+=dt;
  accum+=dt*(front?.85:speed);
  while(accum>=1/30&&sim.winner===null){advance();accum-=1/30}
  if(front){
   sim.events.length=0;
   if(sim.t>51)titleScreen()
  }else{
   if(sim.events.length)processEvents();
   if(sim.winner!==null){
    phase='ended';setMode('play');draw(now*.001);switchPhase();cue(spectator||sim.winner===sim.side?'win':'lose');openPanel('result')
   }else if(!chooseUnit().hp){
    const u=chooseUnit();select(sim.me.id,true);notify(u.name+'隊が'+u.outcome+'。大将に戻りました。')
   }
   if(phase==='running'&&audioCtx&&audioEnabled&&seLevel)orchestra.tick(dt,company,currentCamera(),previousTime);
   if(now-lastUI>110){refreshHUD();guide();lastUI=now}
  }
 }
 if(noteUntil&&now>=noteUntil){$('notice').classList.remove('show');noteUntil=0}
 if(hintUntil&&now>=hintUntil)guide();
 present(now);
 requestAnimationFrame(loop)
}
async function ready(){
 const images={};for(const k of ['silk','field','mistnorth','mistbanks','mistfront'])images[k]=$('asset-'+k);
 // Preload the banner and caption faces before caching any canvas text.
 const type=document.fonts?.load?['400 16px Sen','700 16px Sen','400 28px Yuji']
  .map(face=>document.fonts.load(face,'関ヶ原')):[];
 await Promise.all([...Object.values(images).map(a=>a.decode()),Promise.allSettled(type)]);
 art=new Workshop(images,makeCanvas);painter=new Panorama(art);
 art.injuryLevel=savedInjury();showInjury();
 setToggle();titleScreen();requestAnimationFrame(loop)
}
ready().catch(e=>{console.error(e);document.querySelector('.startChoices').textContent='画像を読み込めませんでした。ブラウザで開き直してください。'})
