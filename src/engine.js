// 関ヶ原合戦 — simulation in battlefield coordinates (1500 by 650).
const E=1,W=-1,MAXX=1500,MAXY=650,clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clans=['西軍','中立','東軍'],army=s=>clans[s+1],nameOf=id=>BATTLE_ROSTER[id][0].replace(' ','');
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
  this.units=deploy(this);this.westStart=this.total(W);this.firstContact=null;this.breakout=false;
  this.losses=new Float64Array(this.units.length);
  this.flanks=new Uint8Array(this.units.length);
 }
 get me(){return this.units[general(this.side)]}
 get foe(){return this.units[general(-this.side)]}
 total(s){return this.units.reduce((a,u)=>a+(s===u.side&&!u.inactive?Math.round(u.hp):0),0)}
 note(msg,kind='news',id=-1){let event={msg,kind,id,time:clock(this.t)};this.log.unshift(event);this.events.push(event)}
 order(u,type,goal=null){
  if(this.winner!==null||!u||!inField(u)||u.side!==this.side)return false;
  if(type==='buff'){
   if(u.cool>0)return false;
   u.signalAt=this.t;u.signal=type;u.buff=18;u.cool=58;u.morale=Math.min(100,u.morale+24);this.note(u.name+'隊を鼓舞。士気と戦力が上昇！','buff',u.id);return true;
  }
  if(type==='attack'&&(!goal||this.units[goal.id]!==goal||goal.side!==-u.side||!inField(goal)))return false;
  if(type==='move'&&(!goal||!Number.isFinite(goal.x)||!Number.isFinite(goal.y)))return false;
  if(!['attack','move','guard','auto'].includes(type))return false;
  u.signalAt=this.t;u.signal=type;
  const via=u.order==='move'&&(type==='move'||type==='attack')&&this.march.waypoint(u.goal);
  u.via=via?{x:u.goal.x,y:u.goal.y}:null;
  Maneuver.reset(u);u.detouring=null;u.order=type;u.goal=type==='move'?this.terrain.snap(goal):goal;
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
 eventsAt(t){
  const units=this.units;
  if(this.wave===0){
   this.wave=1;
   if(units[1].order==='auto'&&units[14].order==='auto')this.note('井伊直政・松平忠吉、福島隊の脇から先陣を切る。','news',1)
  }
  if(t>=90&&this.wave===1){
   this.wave=2;
   if(units[0].order==='auto'){
    this.advanceAt=t;this.note('家康、桃配山から前線近くへ本陣を進める。','news',0)
   }
  }
  if(t>=120&&!units[10].side){
   const side=this.pact?this.side:E;
   for(const id of matsuo){
    const u=units[id];
    u.side=side;u.facing=-side;u.joinAt=u.signalAt=t;u.signal='join';
    if(this.pact)u.morale=Math.min(100,u.morale+15)
   }
   this.note('小早川秀秋、松尾山を下る。脇坂・朽木・小川・赤座も'+army(side)+'に加勢！','join',10)
  }
  const shimazu=units[9];
  if(t>150&&!this.breakout&&shimazu.hp&&shimazu.order==='auto'&&
     [6,7,8,15,21].some(id=>!units[id].hp)&&
     this.total(W)<.67*this.westStart){
   this.breakout=true;this.breakoutAt=t;
   const chase=units[1].hp&&units[1].order==='auto';
   this.note('島津隊、南東へ退き口を開く。'+(chase?'井伊隊が追撃！':''),'escape',9)
  }
  if(this.breakout&&shimazu.hp&&shimazu.x>946&&shimazu.y>558){
   this.remove(shimazu,'離脱')
  }
 }
 remove(u,outcome){
  u.outcome=outcome;u.endedAt=this.t;u.survivors=u.hp;
  u.hp=0;u.moving=u.contact=false;u.engaged=-1;u.contacts.length=0;u.volleys=[];
  this.note(army(u.side)+'・'+u.name+'隊が'+outcome+'。',outcome==='敗走'?'rout':'news',u.id);
  if(outcome==='離脱')return;
  u.morale=0;
  // Shock is transmitted once per broken company, not once per frame.
  for(const v of this.units){
   if(inField(v)&&v.side===u.side&&dist(u,v)<246)
    v.morale=Math.max(0,v.morale-(v.sector===u.sector?7:4))
  }
 }
 fight(u,dt){
  const {units,terrain,losses}=this,enemy=units[u.engaged];
  const defended=u.order==='guard',wait=u.order==='auto'&&this.t<u.departAt;
  const mult=u.side===this.side?1:[.77,1,1.24][this.difficulty];
  const boost=!u.leader&&dist(u,units[general(u.side)])<220?1.12:1;
  // Output is capped by the frontage. Additional opponents share that
  // frontage; they do not multiply a company's ability to inflict losses.
  const files=Math.min(u.width*1.28,14+u.hp*.006);
  let strength=.53*files*u.form*u.power*(.58+u.morale*.005)*boost*mult;
  if(u.buff)strength*=1.52;
  if(u.order==='move'||u.retreating)strength*=.64;
  const foes=[];
  if(enemy)foes.push(enemy);
  const mark=units[u.assigned];
  if(mark&&mark!==enemy)foes.push(mark);
  if((defended||wait)&&!enemy){
   for(const v of units)if(inField(v)&&v.side===-u.side&&
     (defended||v.volleys.some(s=>s.target===u.id)))foes.push(v)
  }
  // When the assigned enemy is engaged, a reserve may cover an exposed
  // friendly file in the same sector, without leaving its own formation.
  if(!enemy&&mark&&u.order==='auto'&&!u.retreating){
   for(const id of u.rivals){
    const v=units[id];
    if(v!==mark&&inField(v)&&v.side===-u.side&&v.contact)foes.push(v)
   }
  }
  Volleys.advance(this,u,foes,strength,losses);
  if(!enemy)return;
  const {spear,sword,horse}=u.troops.mix;
  const kind=terrain.kind(u);
  const mounted=kind==='plain'||kind==='road'?1.26:kind==='forest'?.72:kind==='paddy'||kind==='stream'?.9:1;
  const close=spear+sword*(u.hp<u.cap*.65?1.22:1)+horse*mounted;
  const hit=dt*strength*close*(1+.048*Math.sin(this.t*1.6+u.id*3.4));
  for(const id of u.contacts){
   const v=units[id];
   // A formation caught between two sides has an exposed flank.
   // The relieving column itself is facing its target.
   const flank=u.flanking&&!v.flanking||v.contacts.length>1&&
    (Front.gapY(u,v)>0||u.side*(u.x-v.x)<0);
   if(flank)this.flanks[id]++;
   losses[id]+=hit*(flank?1.24:1)/u.contacts.length;
  }
 }
 resolve(u,dt){
  let loss=this.losses[u.id];
  if(u.order==='guard'||(u.order==='auto'&&this.t<u.departAt))loss*=.76-.18*u.troops.mix.spear;
  if(u.buff)loss*=.9;
  // Only a limited frontage is exposed when multiple attackers converge.
  const extra=Math.max(0,u.contacts.length-1);
  loss/=1+.23*extra;
  u.damage=loss/dt;
  u.hp=Math.max(0,u.hp-loss);
  const shock=this.flanks[u.id]*.165+extra*.04;
  u.morale=clamp(u.morale-loss/u.cap*83-dt*shock,0,100);
  const broken=u.hp<u.cap*.06;
  if(broken||u.morale<=15){
   this.remove(u,broken?'壊滅':'敗走');return
  }
  if(!loss&&!u.contact)u.morale=Math.min(100,u.morale+dt*(u.order==='guard'?.82:.08));
  if(u.retreating&&(u.morale>48||this.t>=u.rallyAt))u.retreating=false;
  if(u.morale<33&&!u.retreating&&this.t>=(u.rallyAt||0)+9){
   u.retreating=true;u.rallyAt=this.t+5;
   this.note(u.name+'隊、隊列を保って後退。','battle',u.id)
  }
 }
 tick(dt){
  if(this.winner!==null)return;
  this.t+=dt;
  if(Math.abs(this.t-Math.round(this.t))<1e-8)this.t=Math.round(this.t);
  this.eventsAt(this.t);
  const live=this.units.filter(inField);
  this.losses.fill(0);this.flanks.fill(0);
  for(const u of live){
   u.cool=Math.max(0,u.cool-dt);u.buff=Math.max(0,u.buff-dt);
   if(u.order==='attack'&&!inField(u.goal)){
    u.detouring=null;u.order='auto';u.goal=null;u.via=null;this.march.cancel(u)
   }
   const target=Front.assign(this,u);
   u.assigned=target?.id??-1;
   Front.march(this,u,target,dt);
   if(u.signalAt<0&&u.order==='auto'&&u.moving&&(u.id===1||u.id===14||u.id===6)){
    u.signalAt=this.t;u.signal=u.id===6?'hold':'advance'
   }
  }
  Front.contacts(this,live);
  for(const u of live)this.fight(u,dt);
  for(const u of live)this.resolve(u,dt);
  if(!this.me.hp&&!this.foe.hp)this.finish(0,'両軍の大将が敗退');
  else if(!this.me.hp||!this.foe.hp){
   const winner=this.me.hp?this.side:-this.side,defeated=this.units[general(-winner)];
   this.finish(winner,defeated.name+'隊が'+defeated.outcome)
  }else if(this.t>=240){
   this.t=240;const diff=this.total(E)-this.total(W);
   this.finish(Math.sign(diff),diff?'日暮れの兵力差で'+army(Math.sign(diff))+'が勝利':'日暮れまで両軍の兵力は互角');
  }
 }
}
