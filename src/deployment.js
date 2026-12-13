// Simulation strengths and footprints are compressed for the screen. The
// first eleven numbers remain stable for the original portrait catalogue.
// Name, side, strength, home x/y, speed, effectiveness, spirit, half-depth,
// half-frontage, assigned opponents (in order of relief), opening delay.
const ROSTER=[
 ['徳川 家康',E,7350,1340,290,16,1.03,95,89,58,[15,7],90],
 ['井伊 直政',E,2600,1010,341,42,1.09,95,50,20,[7],0],
 ['福島 正則',E,6100,884,390,20,1.04,90,75,25,[7],10],
 ['黒田 長政',E,3600,711,104,19,1.05,87,67,28,[6,5],5],
 ['本多 忠勝',E,1800,1230,412,22,1.17,95,54,20,[7,15],68],
 ['石田 三成',W,9450,168,116,15,1.04,93,86,49,[3,11,12,13],22],
 ['島 左近',W,4600,354,105,16,1.15,95,74,30,[3,11],4],
 ['宇喜多 秀家',W,11300,582,400,18,1.06,93,89,56,[2,1,14,4],11],
 ['大谷 吉継',W,7000,354,529,14,1.09,97,74,44,[19,20],5],
 ['島津 義弘',W,3200,210,242,27,1.16,98,49,26,[],Infinity],
 ['小早川 秀秋',0,4900,149,526,27,1.00,79,66,36,[8],120]
];
const BATTLE_ROSTER=ROSTER.concat([
 ['細川 忠興',E,3100,895,103,20,1.05,87,63,18,[6,5],7],
 ['加藤 嘉明',E,2300,708,185,17,1.02,89,57,21,[21,5],6],
 ['田中 吉政',E,1900,850,201,20,1.03,85,52,16,[21,5],8],
 ['松平 忠吉',E,1900,1050,442,39,1.03,88,48,19,[7],0],
 ['小西 行長',W,5400,566,271,14,1.05,88,72,36,[16,17,18],5],
 ['織田 有楽',E,1600,966,253,18,1.04,86,51,19,[15],6],
 ['古田 重然',E,1200,982,298,19,1.03,88,48,16,[15],8],
 ['寺沢 広高',E,1500,1115,270,20,1.03,87,50,14,[15],6],
 ['藤堂 高虎',E,2700,647,503,20,1.04,91,59,25,[8],8],
 ['京極 高知',E,2300,684,559,20,1.03,90,55,24,[8],9],
 ['蒲生 郷舎',W,3800,350,185,15,1.08,91,68,26,[12,13],3],
 ['脇坂 安治',0,1100,244,452,22,1.02,76,45,18,[8],129],
 ['朽木 元綱',0,600,94,454,24,1.00,74,42,17,[8],129],
 ['小川 祐忠',0,1200,348,450,23,1.01,76,48,19,[8],129],
 ['赤座 直保',0,600,105,594,23,1.01,74,42,17,[8],129],
 ['毛利 秀元',W,9500,1320,550,0,1,90,84,48,[],Infinity],
 ['吉川 広家',W,2600,1142,530,0,1,90,60,34,[],Infinity]
]);
const matsuo=[10,22,23,24,25];
const sectorAt=y=>y<230?0:y<450?1:2;
const inField=u=>u.hp>0&&u.side!==0&&!u.inactive;
// Leave passage for the second line between the files as they deploy.
const fileLines={3:90,6:90,12:198,21:198,15:248,16:234,17:277,7:401};
function deploy(b){
 const random=seeded(b.seed);
 return BATTLE_ROSTER.map(([name,side,cap,x,y,speed,power,morale,depth,width,rivals,delay],id)=>{
  // Separate, repeatable readiness and cohesion draws per company. No roll
  // uses the watched side, camera, frame rate, or the number of rendered men.
  const departAt=delay+(delay>0&&delay<90?random()*3:0);
  const form=.8+.4*random();
  const u={id,name:name.replace(' ',''),side,cap,hp:cap,x,y,speed,power,morale,depth,width,
   form,sector:sectorAt(y),lane:y,rivals,departAt,assigned:-1,flanking:false,contacts:[],
   inactive:id>=26,outcome:id>=26?'不参戦':'健在',retreating:false,
   leader:id===0||id===5,order:'auto',goal:null,cool:0,buff:0,moving:false,contact:false,
   facing:-side||1,engaged:-1,damage:0,troops:Troops.company(id,cap),
   path:[],destination:null,dx:-side||1,dy:0,via:null,joinAt:-10};
  Maneuver.reset(u);Volleys.create(u,0);
  return u
 });
}
