// 関ヶ原合戦 — simulation in battlefield coordinates (1500 by 650).
const E=1,W=-1,MAXX=1500,MAXY=650,clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clans=['西軍','中立','東軍'],army=s=>clans[s+1],nameOf=id=>ROSTER[id][0].replace(' ','');
const ROSTER=[
// Name, initial side, men, x, y, speed, power, spirit
 ['徳川 家康',E,12000,1320,330,15,1.0,92],
 ['井伊 直政',E,5000,910,214,25,1.19,94],
 ['福島 正則',E,6000,960,428,22,1.07,88],
 ['黒田 長政',E,5500,1150,128,21,1.04,86],
 ['本多 忠勝',E,3500,1210,514,24,1.21,98],
 ['石田 三成',W,9000,180,330,16,1.02,92],
 ['島 左近',W,4000,590,214,22,1.28,96],
 ['宇喜多 秀家',W,10000,540,428,19,1.00,90],
 ['大谷 吉継',W,3500,290,514,19,1.16,98],
 ['島津 義弘',W,5500,350,128,22,1.10,94],
 ['小早川 秀秋',0,8000,750,548,22,1.06,80]
];
function clock(t){
 const m=480+Math.floor(t*2);
 return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
}
function general(s){return s===E?0:5}
class Battle{
 constructor(side=E,difficulty=1){
  this.side=side;this.difficulty=difficulty;this.t=0;this.log=[];this.events=[];this.winner=null;this.reason='';this.pact=false;this.wave=0;
  this.units=ROSTER.map(([name,s,men,x,y,speed,power,morale],id)=>({id,name:name.replace(' ',''),side:s,cap:men,hp:men,x,y,speed,power,morale,
   leader:id===0||id===5,order:'auto',goal:null,cool:0,buff:0,moving:false,contact:false,facing:-s||1,engaged:-1,recover:0,damage:0}));
 }
 get me(){return this.units[general(this.side)]}
 get foe(){return this.units[general(-this.side)]}
 total(s){return this.units.reduce((a,u)=>a+(s===u.side?Math.round(u.hp):0),0)}
 note(msg,kind='news',id=-1){let event={msg,kind,id,time:clock(this.t)};this.log.unshift(event);this.events.push(event)}
 order(u,type,goal=null){
  if(this.winner!==null||!u||!u.hp||u.side!==this.side)return false;
  if(type==='buff'){
   if(u.cool>0)return false;
   u.buff=18;u.cool=58;u.morale=Math.min(100,u.morale+24);this.note(u.name+'隊を鼓舞。士気と戦力が上昇！','buff',u.id);return true;
  }
  if(type==='attack'&&(!goal||goal.side!==-u.side||!goal.hp))return false;
  if(type==='move'&&(!goal||!isFinite(goal.x)||!isFinite(goal.y)))return false;
  u.order=type;u.goal=goal;u.moving=false;
  if(type==='move'){goal.x=clamp(goal.x,72,MAXX-72);goal.y=clamp(goal.y,90,MAXY-55)}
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
   u.side=s;u.facing=-s;this.note('小早川秀秋、'+army(s)+'に加勢！','join',10);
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
   if(u.order==='attack'&&!u.goal.hp){u.order='auto';u.goal=null}
   let target=null,range=72;
   const guard=u.order==='guard'||(u.order==='auto'&&u.leader&&this.t<110);
   if(u.order==='move'){target=u.goal;range=3}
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
   u.moving=false;
   if(target){
    let d=dist(u,target);
    if(d>range){
     let step=Math.min(d-range,dt*u.speed*(dn<98?.48:1)*(u.buff?1.18:1));
     u.x+=step*(target.x-u.x)/d;u.y+=step*(target.y-u.y)/d;
     u.moving=true;if(Math.abs(target.x-u.x)>8)u.facing=Math.sign(target.x-u.x);
    }else if(u.order==='move'){
     u.order='guard';u.goal=null;this.note(u.name+'隊、指定地に到着。守備に移行。','arrive',u.id)
    }
   }
   let enemy=u.order==='attack'&&dist(u,u.goal)<100?u.goal:near;
   let fighting=dist(u,enemy)<100;
   if(fighting){
    if(!u.contact&&u.side===this.side)this.note(u.name+'隊、'+enemy.name+'隊と交戦。','battle',u.id);
    if(!u.moving)u.facing=Math.sign(enemy.x-u.x)||u.facing;
    let mult=u.side===this.side?1:[.77,1,1.24][this.difficulty];
    const ownGeneral=this.units[general(u.side)];
    const boost=!u.leader&&dist(u,ownGeneral)<220?1.16:1;
    let strength=(24+55*Math.sqrt(u.hp/6000))*u.power*(.56+u.morale*.0055)*boost*mult;
    strength*=u.buff?1.52:1;
    if(u.order==='move')strength*=.58;
    if(u.order==='guard')strength*=.93;
    losses[enemy.id]+=strength*(1+.048*Math.sin(this.t*1.6+u.id*3.4));
    press[enemy.id]++;
    u.engaged=enemy.id;
   }else u.engaged=-1;
   u.contact=fighting;
  }
  for(let i=0;i<live.length;i++){
   let u=live[i];
   for(let j=i+1;j<live.length;j++){
    let v=live[j],d=dist(u,v),limit=u.side===v.side?103:75;
    if(d>=limit)continue;
    let amt=(limit-d)*Math.min(.46,dt*3.4);
    let dx=d?(v.x-u.x)/d:0,dy=d?(v.y-u.y)/d:1;
    let a=u.order==='guard'?.07:v.order==='guard'?.93:.5;
    u.x-=amt*dx*a;u.y-=amt*dy*a;v.x+=amt*dx*(1-a);v.y+=amt*dy*(1-a)
   }
   u.x=clamp(u.x,72,MAXX-72);u.y=clamp(u.y,90,MAXY-55);
   if(dist(u,aliveBefore[i])<.03)u.moving=false;
  }
  for(let u of live){
   let loss=losses[u.id]*dt;
   if(u.order==='guard'||(u.order==='auto'&&u.leader&&this.t<110))loss*=.71;
   if(u.buff)loss*=.90;
   if(loss>0){
    u.damage=loss/dt;
    u.hp=Math.max(0,u.hp-loss);
    u.morale=Math.max(0,u.morale-loss/u.cap*70-Math.max(0,press[u.id]-1)*.38*dt);
   }else if(!u.contact)u.morale=Math.min(100,u.morale+dt*(u.order==='guard'?.82:.08));
   if(u.hp<1||u.morale<=0){
    u.hp=0;u.morale=0;u.moving=false;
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
