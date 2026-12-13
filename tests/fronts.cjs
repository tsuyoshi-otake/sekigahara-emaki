// node tests/fronts.cjs > docs/fronts.md
// --quick skips Procession and therefore omits density. --json emits the data.
// --baseline ../basefront measures the earlier 11-company snapshot (5057d06).
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const {parseArgs}=require('node:util');
const hz=30,radius=150,separation=110;
const names=['北','中央','南'];
const zone=y=>y<230?0:y<450?1:2;
const average=rows=>rows.reduce((sum,v)=>sum+v,0)/rows.length;
const percent=f=>(100*f).toFixed(1)+'%';

// Each pair counts once. Merge connected components, not just near neighbours
// of the first point. Even a long chain of close contacts is ONE location.
function locations(units){
 const pending=[];
 for(const u of units){
  if(!u.contact||!u.hp)continue;
  for(const id of u.contacts){
   const v=units[id];
   if(!v.hp||!u.side||u.side!==-v.side||id<u.id&&v.contact&&v.contacts.includes(u.id))continue;
   pending.push({x:(u.x+v.x)/2,y:(u.y+v.y)/2});
  }
 }
 const sites=[];
 while(pending.length){
  const group=[pending.pop()];
  for(const p of group)for(let i=pending.length-1;i>=0;i--){
   const q=pending[i];
   if((p.x-q.x)**2+(p.y-q.y)**2<=separation**2)group.push(pending.splice(i,1)[0]);
  }
  const x=average(group.map(p=>p.x)),y=average(group.map(p=>p.y));
  sites.push({x,y,zone:names[zone(y)]});
 }
 return sites.sort((a,b)=>a.y-b.y);
}
const spread=sites=>new Set(sites.map(p=>p.zone)).size===3;

// Work in world coordinates, independent of frame interpolation and camera.
// A second centroid uses only companies that have left reserve at least once.
function density(agents,entered){
 let x=0,y=0,n=0;
 for(const a of agents){
  if(a.flight||!a.life||entered&&!entered[a.u.id])continue;
  x+=a.x;y+=a.y;n++;
 }
 if(!n)return null;
 x/=n;y/=n;
 assert(Number.isFinite(x+y));
 let inside=0;
 for(const a of agents){
  if(a.flight||!a.life||entered&&!entered[a.u.id])continue;
  if((a.x-x)**2+(a.y-y)**2<=radius**2)inside++;
 }
 return {x,y,n,inside,ratio:inside/n};
}

function measure(game,index,{quick,fields,baseline}){
 const {E,Battle,Procession,OpenPlain,Farmland,army}=game;
 const seed=createHash('sha256').update('sekigahara-'+index).digest().readUInt32BE();
 const battle=new Battle(E,1,seed,fields?Farmland:OpenPlain);
 const units=battle.units,scene=quick?null:new Procession(battle);
 // Pre-change builds tracked one primary contact per company, with no
 // assigned sectors. Use the opening y band only as a comparison reference.
 if(baseline)for(const u of units){
  assert.equal(u.contacts,undefined);
  u.sector=zone(u.y);u.contacts=[];u.outcome='健在';
 }
 const stats=units.map(u=>({name:u.name,sector:names[u.sector],alive:0,home:0}));
 const entered=units.map(()=>false),samples=[],first=[];
 let step=0;
 function record(){
  samples.push({sites:locations(units),all:scene&&density(scene.agents),engaged:scene&&density(scene.agents,entered)});
 }
 record();
 while(battle.winner===null){
  // Count the full interval starting in this sector, including the interval
  // before a company leaves the field. A transfer never rewrites its home.
  for(const u of units)if(u.hp>0){
   const s=stats[u.id];
   s.alive++;
   if(names[zone(u.y)]===s.sector)s.home++;
  }
  battle.tick(1/hz);
  if(scene)scene.update(1/hz);
  assert(++step<=hz*240+1,'battle ran beyond sunset');
  for(const u of units){
   if(baseline){
    u.contacts=u.contact?[u.engaged]:[];
    if(!u.hp)u.outcome='敗走';
   }
   if(!u.inactive&&u.side&&(u.moving||u.contact||u.damage))entered[u.id]=true;
   if((!first.length||first[0].step===step)&&(u.outcome==='壊滅'||u.outcome==='敗走')){
    first.push({step,zone:names[zone(u.y)],name:u.name,outcome:u.outcome});
   }
  }
  record();
 }
 for(const u of units){
  const s=stats[u.id];
  assert(s.sector&&s.alive&&['健在','壊滅','敗走','離脱','不参戦'].includes(u.outcome),u.name+' 結末または戦区が未定義');
  s.outcome=u.outcome;s.ratio=s.home/s.alive;
 }
 const midStep=Math.round(step/2),mid=samples[midStep];
 const middle=samples.slice(Math.ceil(step/4),Math.floor(3*step/4)+1);
 const peak=key=>Math.max(...samples.map(row=>row[key]?.ratio??0));
 return {trial:index+1,seed,step,winner:battle.winner?army(battle.winner):'引分',midStep,sites:mid.sites,
  coverage:average(middle.map(s=>Number(spread(s.sites)))),first,units:stats,
  densities:quick?null:[0,20*hz/step,.25,.5,.75,1].map(frac=>{
   const {all,engaged}=samples[Math.min(step,Math.round(step*frac))];
   return {all,engaged};
  }),peaks:quick?null:{all:peak('all'),engaged:peak('engaged')}};
}

function table(header,rows){
 const line=cells=>'| '+cells.join(' | ')+' |';
 return [line(header),line(header.map(()=>'---')),...rows.map(line)].join('\n');
}
function report(runs,opt){
 const secs=tick=>(tick/hz).toFixed(1);
 const pass=runs.filter(r=>spread(r.sites)).length;
 const victories=side=>runs.filter(r=>r.winner===side).length;
 const blocks=[
 '# 関ヶ原合戦　戦線の検証'+(opt.baseline?'（変更前）':''),
 ...(opt.baseline?['変更前の 5057d06 は各隊の交戦相手を1隊ずつ記録していた。戦区の指定がないため、開戦時にいた戦区を基準に滞在率を計算した。部隊数や初期配置が異なるため、比較は戦場全体の分布を対象とする。']:[]),
 '標準難度・'+(opt.fields?'田畑と街道':'原野')+'・自動観戦。手動の命令と密約は使わず、毎秒30回の更新で決着まで追った。',
 '**'+runs.length+'戦中'+pass+'戦**で、各試合の折り返し時点に北・中央・南のすべてで交戦を確認した。東軍'+victories('東軍')+'勝、西軍'+victories('西軍')+'勝、引き分け'+victories('引分')+'戦。',
 '## 交戦の分布と最初の崩れ',
 '時刻は開戦からの経過秒。中盤は各試合の実際の長さの半分に最も近い更新時点とした。持続率は試合の25～75％の時間帯で、3戦区すべてが同時に交戦していた割合。崩れは最初の壊滅または敗走が起きた地点で判定し、同時ならすべて記した。',
 '交戦中の敵味方の隊の中心を結び、中点を1組につき1点とした。距離が'+separation+'以下の中点は鎖状につながるものもまとめて1か所とし、各か所の平均座標を示す。遠距離攻撃だけの隊は数えない。座標は左上が原点の1500 × 650で、上が北。北は y < 230、中央は 230 ≦ y < 450、南は y ≧ 450。',
 table(['戦','勝者','決着（秒）','中盤（秒）','交戦数','中盤の交戦位置（x, y）','持続率','最初の崩れ（秒）'],
 runs.map(r=>[r.trial,r.winner,secs(r.step),secs(r.midStep),r.sites.length,
  r.sites.map(p=>p.zone+'('+Math.round(p.x)+', '+Math.round(p.y)+')').join('　')||'なし',percent(r.coverage),
  r.first.map(f=>f.zone+'・'+f.name+' '+f.outcome+' '+secs(f.step)).join('、')||'なし']))];
 if(!opt.quick){
  blocks.push('## 兵の密集度',
   '各兵の描画用の位置を毎回更新し、全員の座標の平均から半径'+radius+'以内にいる人数を全員の人数で割った。武将・旗手・待機・不参戦の兵も各1人として数え、倒れた兵と隊列を離れて敗走中の兵は除いた。20秒の欄は開戦からの経過時間、25～75%の欄は各試合の進行度に対応し、最大値は全更新時点から求めた。',
   '「行動隊」は、未参戦の隊で数値が低く見えないか確かめるため、一度でも移動・接敵・被害のあった参戦隊だけで重心から計算し直したもの。',
   table(['戦','開始','20秒','25%','50%','75%','終了','最大','中盤の人数（円内／全員）','中盤の重心（x, y）','行動隊の中盤'],
    runs.map(r=>{
     const {all,engaged}=r.densities[3];
     return [r.trial,...r.densities.map(d=>d.all?percent(d.all.ratio):'―'),percent(r.peaks.all),
      all.inside+'／'+all.n,Math.round(all.x)+', '+Math.round(all.y),engaged?percent(engaged.ratio):'―'];
    }).concat([['平均',...[0,1,2,3,4,5].map(i=>percent(average(runs.map(r=>r.densities[i].all.ratio)))),
     percent(average(runs.map(r=>r.peaks.all))),'―','―',percent(average(runs.map(r=>r.densities[3].engaged.ratio)))]])));
 }
 const code={健在:'健',敗走:'敗',壊滅:'壊',離脱:'離',不参戦:'待'};
 blocks.push('## 各隊の担当戦区への滞在率と結末',
  '開戦から各隊の退場または終戦まで、隊の中心が当初の担当戦区にあった時間を集計した。待機中も含め、敵の敗走後の援軍移動や追撃で戦区を離れた時間も分母に含む。',
  '各欄は滞在率（%）と結末を表す。健＝健在、敗＝敗走、壊＝壊滅、離＝離脱、待＝不参戦。',
  table(['戦区','隊',...runs.map(r=>'第'+r.trial+'戦'),'平均'],
   runs[0].units.map((u,i)=>[u.sector,u.name,...runs.map(r=>(100*r.units[i].ratio).toFixed(1)+code[r.units[i].outcome]),percent(average(runs.map(r=>r.units[i].ratio)))])),
  '## 再現方法',
  '乱数の初期値は既存の勝率テストと同じ手順で、各戦の通し番号から1を引いた値を `sekigahara-` に続けて SHA-256 を取り、先頭4バイトを符号なしのビッグエンディアンとして読み取った。',
  ...(opt.baseline?['事前に変更前のコミットを `../basefront` に展開し、変更後のリポジトリから実行する。']:[]),
  '`node tests/fronts.cjs --start '+opt.start+' --count '+runs.length+(opt.quick?' --quick':'')+(opt.fields?' --fields':'')+(opt.baseline?' --baseline ../basefront':'')+'`',
  '初期値は第'+runs[0].trial+'戦から順に '+runs.map(r=>r.seed).join('、')+'。');
 return blocks.join('\n\n');
}

async function main(){
 const {values:opt}=parseArgs({options:{start:{type:'string',default:'0'},count:{type:'string',default:'10'},
  baseline:{type:'string'},jobs:{type:'string',default:'5'},json:{type:'boolean'},quick:{type:'boolean'},fields:{type:'boolean'}}});
 for(const arg of ['start','count','jobs'])assert(Number.isSafeInteger(+opt[arg])&&+opt[arg]>=(arg==='start'?0:1),arg);
 const root=opt.baseline?path.resolve(opt.baseline):path.join(__dirname,'..');
 const read=file=>fs.readFileSync(path.join(root,file),'utf8');
 const files=[...read('index.html').matchAll(/<script src="(src\/[^"]+)"><\/script>/g)].map(m=>m[1]);
 const source=files.slice(0,files.indexOf('src/draw.js')).map(read).join('\n');
 const jobs=Math.min(+opt.jobs,+opt.count),runs=[];
 await Promise.all(Array.from({length:jobs},(_,i)=>new Promise((resolve,reject)=>{
  const worker=new Worker(__filename,{workerData:{source,opt,i,jobs}});
  worker.on('message',result=>{
   runs.push(result);
   console.error('第'+result.trial+'戦',result.winner,'中盤',result.sites.map(p=>p.zone).join('・')||'交戦なし');
  });
  worker.on('error',reject);
  worker.on('exit',code=>code?reject(new Error('worker '+code)):resolve());
 })));
 assert.equal(runs.length,+opt.count);
 runs.sort((a,b)=>a.trial-b.trial);
 console.log(opt.json?JSON.stringify(runs,null,2):report(runs,opt));
 if(!opt.baseline&&!runs.every(r=>spread(r.sites)))process.exitCode=1;
}
if(isMainThread)main();
else{
 const {source,opt,i,jobs}=workerData;
 const game=Function(source+'\nreturn {Battle,Procession,E,OpenPlain,Farmland,army}')();
 for(let n=i;n<+opt.count;n+=jobs)
  parentPort.postMessage(measure(game,n+Number(opt.start),opt));
}
