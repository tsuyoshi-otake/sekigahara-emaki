// 関ヶ原合戦 — simulation in battlefield coordinates (1500 by 650).
const E=1,W=-1,MAXX=1500,MAXY=650,clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clans=['西軍','中立','東軍'],army=s=>clans[s+1],nameOf=id=>ROSTER[id][0].replace(' ','');
const ROSTER=[
// Name, initial side, men, x, y, speed, power, spirit
 ['徳川 家康',E,10500,1320,330,15,1.0,92],
 ['井伊 直政',E,5500,890,214,25,1.19,94],
 ['福島 正則',E,6500,960,428,22,1.07,88],
 ['黒田 長政',E,6000,1150,128,21,1.04,86],
 ['本多 忠勝',E,3500,1210,514,24,1.21,98],
 ['石田 三成',W,10500,180,330,16,1.02,92],
 ['島 左近',W,3500,590,214,22,1.28,96],
 ['宇喜多 秀家',W,9500,540,428,19,1.00,90],
 ['大谷 吉継',W,3000,290,514,19,1.16,98],
 ['島津 義弘',W,5500,570,118,22,1.10,94],
 ['小早川 秀秋',0,8000,750,548,22,1.06,80]
];
function clock(t){
 const m=480+Math.floor(t*2);
 return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
}
function general(s){return s===E?0:5}
function seeded(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
class Battle{
 constructor(side=E,difficulty=1,seed=0,terrain=OpenPlain){
  this.terrain=terrain;
  this.march=createMarch(terrain);
  this.seed=seed>>>0;
  this.side=side;this.difficulty=difficulty;this.t=0;this.log=[];this.events=[];this.winner=null;this.reason='';this.pact=false;this.wave=0;
  this.units=ROSTER.map(([name,s,men,x,y,speed,power,morale],id)=>({id,name:name.replace(' ',''),side:s,cap:men,hp:men,x,y,speed,power,morale,
   leader:id===0||id===5,order:'auto',goal:null,cool:0,buff:0,moving:false,contact:false,facing:-s||1,engaged:-1,damage:0,
   troops:Troops.company(id,men),path:[],destination:null,dx:-s||1,dy:0,via:null,joinAt:-10}));
  // On the road map, keep the original spacing between the two vanguards.
  if(terrain===Farmland)this.units[1].x=895;
  this.firstContact=null;
  // Each side fields 21,500 up front. Only the supporting companies
  // stagger their departure. A new order can override this opening delay.
  const random=seeded(this.seed);
  for(const u of this.units){
   u.departAt=u.leader?110:!u.side||u.id===1||u.id===6?0:random()*4;
   Volleys.create(u,0);
  }
 }
 get me(){return this.units[general(this.side)]}
 get foe(){return this.units[general(-this.side)]}
 total(s){return this.units.reduce((a,u)=>a+(s===u.side?Math.round(u.hp):0),0)}
 note(msg,kind='news',id=-1){let event={msg,kind,id,time:clock(this.t)};this.log.unshift(event);this.events.push(event)}
 order(u,type,goal=null){
  if(this.winner!==null||!u||!u.hp||u.side!==this.side)return false;
  if(type==='buff'){
   if(u.cool>0)return false;
   u.signalAt=this.t;u.signal=type;u.buff=18;u.cool=58;u.morale=Math.min(100,u.morale+24);this.note(u.name+'隊を鼓舞。士気と戦力が上昇！','buff',u.id);return true;
  }
  if(type==='attack'&&(!goal||this.units[goal.id]!==goal||goal.side!==-u.side||!goal.hp))return false;
  if(type==='move'&&(!goal||!Number.isFinite(goal.x)||!Number.isFinite(goal.y)))return false;
  if(!['attack','move','guard','auto'].includes(type))return false;
  u.signalAt=this.t;u.signal=type;
  const via=u.order==='move'&&(type==='move'||type==='attack')&&this.march.waypoint(u.goal);
  u.via=via?{x:u.goal.x,y:u.goal.y}:null;
  u.order=type;u.goal=type==='move'?this.terrain.snap(goal):goal;
  this.march.cancel(u);
  if(type==='move'||type==='attack'){
   this.march.plan(u,u.via||u.goal,this.t);
   u.afterVia=u.via?this.terrain.route(u.via,u.goal,u.troops.mounted):[];
  }
  return true;
 }
 negotiate(){
  if(this.pact||this.t>=120||this.me.hp<=2000||this.winner!==null)return false;
  this.pact=true;this.me.hp-=2000;this.note('小早川秀秋と密約を結んだ。正午に参戦。','pact',10);return true;
 }
 finish(side,reason){this.winner=side;this.reason=reason;this.note(reason,'end')}
 tick(dt){
  if(this.winner!==null)return;
  this.t+=dt;
  if(this.t>=120&&this.units[10].side===0){
   let u=this.units[10],s=this.pact?this.side:this.total(E)>=this.total(W)?E:W;
   u.side=s;u.facing=-s;u.joinAt=u.signalAt=this.t;u.signal='join';this.note('小早川秀秋、'+army(s)+'に加勢！','join',10);
  }else if(this.t>=88&&this.wave===0){
   this.wave=1;if(!this.pact)this.note('小早川秀秋が動き出す。密約は正午まで。','alert',10);
  }
  let live=this.units.filter(u=>u.hp>0&&u.side!==0);
  let losses=this.units.map(()=>0),press=this.units.map(()=>0);
  const aliveBefore=live.map(u=>({x:u.x,y:u.y}));
  for(const u of live){
   u.cool=Math.max(0,u.cool-dt);u.buff=Math.max(0,u.buff-dt);
   u.damage=0;
   const foes=live.filter(v=>v.side!==u.side).sort((a,b)=>dist(a,u)-dist(b,u));
   const near=foes[0],dn=dist(u,near);
   if(u.order==='attack'&&!u.goal.hp){u.order='auto';u.goal=null;u.via=null;this.march.cancel(u)}
   let target=null;
   const guard=u.order==='guard'||(u.order==='auto'&&this.t<u.departAt);
   if(u.order==='move'){target=u.goal}
   else if(u.order==='attack')target=u.goal;
   else if(!guard){
    let score=Infinity;
    for(const v of foes){
     const d=dist(u,v);
     let weight=d+(v.leader&&this.t>110?-120:0)-(v.id===u.engaged?42:0);
     if(v.leader&&this.t>190)weight-=350;
     if(v.hp<v.cap*.35)weight-=30;
     if(dist(v,this.units[general(u.side)])<210)weight-=75;
     if(weight<score){score=weight;target=v}
    }
   }
   // In contact, an automatic formation deals with the closest immediate threat.
   if(u.order==='auto'&&dn<97&&!guard)target=near;
   this.march.step(this,u,target,dn,dt);
   // The vanguard acknowledges the advance and the opposing line closes ranks.
   // A player's command always takes precedence over this opening cue.
   if(u.signalAt<0&&u.order==='auto'&&u.moving&&(u.id===1||u.id===6&&dn<174)){
    u.signalAt=this.t;u.signal=u.id===1?'advance':'hold';
   }
  }
  this.march.separate(live,dt);
  for(let i=0;i<live.length;i++){
   const u=live[i];
   if(dist(u,aliveBefore[i])<.03)u.moving=false;
   const foes=live.filter(v=>v.side!==u.side).sort((a,b)=>dist(a,u)-dist(b,u));
   const reach=v=>dist(u,v)<100&&this.terrain.clear(u,v);
   const enemy=u.order==='attack'&&reach(u.goal)?u.goal:foes.find(reach);
   const mult=u.side===this.side?1:[.77,1,1.24][this.difficulty];
   const boost=!u.leader&&dist(u,this.units[general(u.side)])<220?1.16:1;
   let strength=(24+55*Math.sqrt(u.hp/6000))*u.power*(.56+u.morale*.0055)*boost*mult;
   strength*=u.buff?1.52:1;
   if(u.order==='move')strength*=.58;
   if(u.order==='guard')strength*=.93;
   Volleys.advance(this,u,foes,strength,losses);
   if(enemy){
    if(!this.firstContact)this.firstContact={time:this.t,id:u.id};
    if(!u.contact){
     if(u.side===this.side)this.note(u.name+'隊、'+enemy.name+'隊と交戦。','battle',u.id);
     if(this.t-u.signalAt>1){u.signalAt=this.t;u.signal='contact'}
    }
    if(!u.moving)u.facing=Math.sign(enemy.x-u.x)||u.facing;
    const {spear,sword,horse}=u.troops.mix;
    const kind=this.terrain.kind(u);
    const mounted=kind==='plain'||kind==='road'?1.26:kind==='forest'?.72:kind==='paddy'||kind==='stream'?.9:1;
    const close=spear+sword*(u.hp<u.cap*.65?1.22:1)+horse*mounted;
    losses[enemy.id]+=dt*strength*close*(1+.048*Math.sin(this.t*1.6+u.id*3.4));
    press[enemy.id]++;
   }
   u.engaged=enemy?enemy.id:-1;
   u.contact=!!enemy;
  }
  for(let u of live){
   let loss=losses[u.id];
   if(u.order==='guard'||(u.order==='auto'&&this.t<u.departAt))loss*=.76-.18*u.troops.mix.spear;
   if(u.buff)loss*=.90;
   if(loss>0){
    u.damage=loss/dt;
    u.hp=Math.max(0,u.hp-loss);
    u.morale=Math.max(0,u.morale-loss/u.cap*70-Math.max(0,press[u.id]-1)*.38*dt);
   }else if(!u.contact)u.morale=Math.min(100,u.morale+dt*(u.order==='guard'?.82:.08));
   if(u.hp<1||u.morale<=0){
    u.hp=0;u.morale=0;u.moving=false;u.volleys=[];
    this.note(army(u.side)+'・'+u.name+'隊が敗走。','rout',u.id)
   }
  }
  if(!this.me.hp&&!this.foe.hp)this.finish(0,'両軍の大将が敗走');
  else if(!this.me.hp||!this.foe.hp){
   let winner=this.me.hp?this.side:-this.side;
   this.finish(winner,this.units[general(-winner)].name+'隊が敗走');
  }else if(this.t>=240){
   this.t=240;const diff=this.total(E)-this.total(W);
   this.finish(Math.sign(diff),diff?'日暮れの兵力差で'+army(Math.sign(diff))+'が勝利':'日暮れまで両軍の兵力は互角');
  }
 }
}
