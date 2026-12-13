// node tests/activity.cjs --baseline ../linebase [--fields] [--ranks] [--json]
const fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const {values:opt}=require('node:util').parseArgs({options:{
 baseline:{type:'string',default:'../linebase'},fields:{type:'boolean'},json:{type:'boolean'},ranks:{type:'boolean'}
}});
const hz=30,history=2*hz;
const seeds=Array.from({length:10},(_,i)=>createHash('sha256').update('sekigahara-'+i).digest().readUInt32BE());
function load(root){
 const read=p=>fs.readFileSync(path.join(root,p),'utf8');
 const files=[...read('index.html').matchAll(/<script src="(src\/[^"]+)"><\/script>/g)].map(m=>m[1]);
 const source=files.slice(0,files.indexOf('src/draw.js')).map(read).join('\n');
 const {Battle,E,OpenPlain,Farmland,Procession}=Function(source+'\nreturn {Battle,E,OpenPlain,Farmland,Procession}')();
 return seed=>{
  const b=new Battle(E,1,seed,opt.fields?Farmland:OpenPlain);
  return {b,scene:opt.ranks?new Procession(b):null}
 }
}

// Observe geometry and prior travel, independently of assignment and AI flags.
// Only the faster closer gets credit if both companies move into contact.
function approach(u,v,prior){
 const axis=Math.abs(u.x-v.x)<u.depth+v.depth?'y':'x';
 // A column that has already turned the corner can close along the edge.
 // Compare closing distance in the plane so that it still counts when its
 // last few steps were parallel to that edge. Don't count a stationary pair.
 const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const du=d(prior[u.id],v)-d(u,v),dv=d(prior[v.id],u)-d(u,v);
 if(Math.max(du,dv)<3)return;
 const [a,b]=du>=dv?[u,v]:[v,u];
 // A small recoil can briefly turn a sprite around. Require a rear
 // approach to be behind both the original line and the observed facing.
 if(axis==='x'&&((a.x-b.x)*prior[b.id].facing>=0||(a.x-b.x)*b.side<=0))return;
 return a.name+'→'+b.name+(axis==='y'?'（側）':'（背）');
}
function sample({b,scene}){
 const present=new Set(),fought=new Set();
 let active=0,samples=0;
 const states=b.units.map(u=>({name:u.name,reserve:u.leader||u.id===1,x:u.x,y:u.y,
  low:u.y,high:u.y,eligible:0,idle:0,streak:0,stops:[],seen:new Set(),previous:new Set()}));
 const historyRows=Array.from({length:history},()=>b.units.map(({x,y,facing})=>({x,y,facing})));
 const flanks=[];
 let tick=0;
 function finish(s){
  if(s.streak>5*hz){
   s.idle+=s.streak;
   s.stops.push({from:(tick-s.streak)/hz,to:tick/hz});
  }
  s.streak=0;
 }
 while(b.winner===null){
  b.tick(1/hz);
  if(scene&&tick<60*hz){
   scene.update(1/hz);
   if(tick>=20*hz)for(const a of scene.agents){
    if(!a.u.contact||!a.melee||a.flight)continue;
    samples++;present.add(a);
    if(a.fighting)fought.add(a);
    if(a.fighting||a.gait&&a.pace>2.5)active++;
   }
  }
  const prior=historyRows[tick%history];
  for(const u of b.units){
   const s=states[u.id];
   const released=u.id===9?b.breakout:b.t>=u.departAt;
   const eligible=!!(released&&u.side&&u.hp&&!u.inactive);
   if(eligible){
    s.eligible++;
    s.low=Math.min(s.low,u.y);s.high=Math.max(s.high,u.y);
   }
   if(eligible&&!u.contact&&!u.volleys.some(v=>v.fired)&&Math.hypot(u.x-s.x,u.y-s.y)<3){
    s.streak++;
   }else{
    finish(s);s.x=u.x;s.y=u.y;
   }
   for(const id of u.contacts){
    if(id<=u.id||s.seen.has(id)||s.previous.has(id)||!b.units[id].hp)continue;
    const pair=approach(u,b.units[id],prior);
    if(pair){flanks.push({pair,time:b.t});s.seen.add(id)}
   }
   s.previous.clear();
   for(const id of u.contacts)s.previous.add(id);
  }
  for(const u of b.units){
   const row=prior[u.id];row.x=u.x;row.y=u.y;row.facing=u.facing;
  }
  tick++;
  if(tick>240*hz+1)throw new Error('日暮れ後も未決着');
 }
 const units=states.map(s=>{
  finish(s);
  return {name:s.name,reserve:s.reserve,eligible:s.eligible/hz,idle:s.idle/hz,range:s.high-s.low,stops:s.stops};
 });
 return {seconds:tick/hz,units,contacts:flanks,ranks:{present:present.size,fought:fought.size,active,samples}};
}
const sum=(rows,get)=>rows.reduce((n,row)=>n+get(row),0);
const mean=(rows,get)=>sum(rows,get)/rows.length;
const decimal=n=>n.toFixed(1);
function summary(runs,regular){
 const units=runs.flatMap(r=>r.units).filter(u=>u.eligible&&(!regular||!u.reserve));
 const idle=sum(units,u=>u.idle);
 return [decimal(idle/runs.length),decimal(idle*100/sum(units,u=>u.eligible))+'%',
  decimal(mean(units,u=>u.range))];
}
function table(head,rows){
 const line=cols=>'| '+cols.join(' | ')+' |';
 return [line(head),line(head.map(()=>'---')),...rows.map(line)].join('\n');
}
function report(before,after){
 const rows=[];
 for(const [i,u] of before[0].units.entries()){
  const pair=[before,after].map(r=>r.map(t=>t.units[i]));
  if(!pair.some(run=>run.some(v=>v.eligible)))continue;
  const values=fn=>pair.map(run=>decimal(mean(run,fn))).join(' → ');
  const longest=run=>Math.max(0,...run.flatMap(v=>v.stops.map(p=>p.to-p.from)));
  rows.push([u.name,values(v=>v.idle),pair.map(run=>decimal(longest(run))).join(' → '),values(v=>v.range)]);
 }
 const counts=(r,end=Infinity)=>decimal(mean(r,t=>t.contacts.filter(c=>c.time<end).length));
 return [
 '# 部隊の停止と回り込み',
 '標準難度・'+(opt.fields?'田畑と街道':'原野')+'で自動観戦した。変更前後で同じ10個の初期値を使い、毎秒30回、各隊の中心と交戦を記録した。',
 ...(opt.ranks?[
  '## 前列で戦った兵',
  '開戦20秒から60秒までの接敵中の隊で、近接兵を1人ずつ追跡した。交戦率は対象になった兵のうち期間内に一度でも交戦動作をした兵の割合。活動時間率は、延べ観察時間のうち交戦中または歩行動作中（移動速度2.5超）だった時間の割合。各版の人数は1戦平均、割合は10戦の合計から計算した。',
  table(['版','対象人数','交戦人数','交戦率','活動時間率'],[before,after].map((runs,i)=>{
   const val=k=>sum(runs,r=>r.ranks[k]);
   return [i?'変更後':'変更前',decimal(val('present')/runs.length),decimal(val('fought')/runs.length),
    decimal(100*val('fought')/val('present'))+'%',decimal(100*val('active')/val('samples'))+'%']
  }))
 ]:[]),
 '## 出陣後の停止',
 '出陣可能になってから退場まで、接敵も発射済みの斉射もなく、隊の中心が半径3の範囲内に5秒を超えてとどまった区間を全長で集計した。不参戦の隊と島津の退き口前は除いた。停止には戦術上の待機も含まれるため、本陣2隊と開戦後に一度引く井伊隊を除いた値も載せた。',
 '延べ停止秒は各隊の停止時間の合計を試合数で割った値。停止率は対象時間の総和に対する割合。南北幅は各隊が到達した最北点と最南点の差で、戦場全体の高さは650。',
 table(['対象','版','1戦の延べ停止秒','停止率','1隊の平均南北幅'],[false,true].flatMap(regular=>[before,after].map((runs,i)=>
  [regular?'本陣と井伊を除く':'全隊',i?'変更後':'変更前',...summary(runs,regular)]))),
 '## 隊別の変化',
 '左が変更前、右が変更後。平均は各隊の10戦分で、出番がなかった回は0とした。最長は10戦を通した連続停止時間。',
 table(['隊','平均停止秒','最長停止秒','平均南北幅'],rows),
 '## 実際に側面・背面から接触した組',
 '接敵した際（離れて再び接敵した場合も含む）、直前2秒間の移動で相手の現在位置に3以上近づいた隊を調べた。北辺か南辺で接した場合を「側」、東辺か西辺で相手の基本の向きと2秒前の向きの両方に対して後方から接した場合を「背」とした。辺に沿って回り込んだ場合も含め、両者が動いた場合はより接近した隊を矢印の始点とし、同じ2隊は1戦1回まで数えた。',
 '1戦あたりの平均は変更前'+counts(before)+'組、変更後'+counts(after)+'組。小早川隊の参戦前（開始120秒未満）に絞ると変更前'+counts(before,120)+'組、変更後'+counts(after,120)+'組。',
 table(['戦','変更前の組数','変更後の組数','変更後の組み合わせ'],after.map((r,i)=>
  [i+1,before[i].contacts.length,r.contacts.length,r.contacts.map(c=>c.pair).join('、')||'なし'])),
 '## 再現方法',
 '変更前のコミット caa220e を `../linebase` に展開し、変更後のリポジトリで `node tests/activity.cjs --baseline ../linebase'+(opt.fields?' --fields':'')+(opt.ranks?' --ranks':'')+'` を実行する。`tests/fronts.cjs` の第1～10戦と同じ初期値を使う。`--json` で全停止区間の開始と終了を秒単位で出力する。'
 ].join('\n\n');
}
const oldGame=load(path.resolve(opt.baseline)),newGame=load(path.join(__dirname,'..'));
const run=game=>seeds.map(seed=>sample(game(seed)));
const before=run(oldGame),after=run(newGame);
console.log(opt.json?JSON.stringify({seeds,before,after}):report(before,after));
