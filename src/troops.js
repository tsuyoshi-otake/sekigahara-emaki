// Relative composition of the five fighting ranks, in ROSTER order.
// Split the visible strength deterministically; aides and the lord are counted separately.
const Troops=(()=>{
 const roles=['spear','sword','horse','bow','gun'];
 const names={spear:'槍足軽',sword:'刀武者',horse:'騎馬武者',bow:'弓足軽',gun:'鉄砲足軽'};
 // Twenty shares per company, in role order. All have a spear plurality,
 // with more cavalry under Ii and Honda and more guns under Shimazu.
 const weights=[
  [9,2,1,4,4], [7,2,6,2,3], [9,4,2,3,2], [7,2,2,5,4], [8,2,5,3,2],
  [9,2,1,3,5], [11,2,1,3,3], [9,3,2,4,2], [9,2,1,4,4], [7,2,2,3,6],
  [8,2,3,4,3]
 ];
 function company(id,capacity){
  const size=19+Math.ceil(capacity/625),list=['lord','flag','runner','drum'];
  const mix=Object.fromEntries(roles.map((r,i)=>[r,weights[id][i]/20]));
  const assigned=Object.fromEntries(roles.map(r=>[r,0]));
  // Interleave subgroups so casualties don't remove one entire class first.
  let rank=0;
  while(list.length<size){
   if(list.length===11||list.length===23){list.push('flag');continue}
   if(id===0&&list.length===12){list.push('runner');continue}
   rank++;
   const priority=r=>mix[r]*rank-assigned[r];
   const role=roles.reduce((a,b)=>priority(b)>priority(a)?b:a);
   list.push(role);assigned[role]++;
  }
  const main=roles.reduce((a,b)=>mix[a]>=mix[b]?a:b);
  return {list,mix,main,mounted:mix.horse>=.25};
 }
 return {roles,names,company};
})();

const groundNames={
 plain:'平地', river:'川・通行不可', bridge:'橋・縦列', ford:'浅瀬・減速', forest:'林・視界減少',
 hill:'坂道・減速', fence:'柵・迂回', rock:'岩・迂回'
};

// Orders, projected paths and the AI all use the same walkable coordinates.
const March=(()=>{
 function plan(u,target,now){
  const end=Terrain.snap(target);
  u.path=Terrain.route(u,end,u.troops.mounted);
  u.destination={x:end.x,y:end.y};
  u.nextPlan=now+.5;
 }
 function cancel(u){
  u.path=[];u.destination=null;u.moving=false;
 }
 function displace(u,dx,dy){
  const p={x:clamp(u.x+dx,72,MAXX-72),y:clamp(u.y+dy,90,MAXY-55)};
  if(Terrain.clear(u,p)){u.x=p.x;u.y=p.y}
 }
 function step(b,u,target,dn,dt){
  u.moving=false;
  if(!target){cancel(u);return}
  if(u.via&&dist(u,u.via)<=3){
   u.via=null;plan(u,target,b.t);
  }
  if(u.via){
   if(b.t>=u.nextPlan&&dist(u.afterVia.at(-1),target)>14){
    u.afterVia=Terrain.route(u.via,target,u.troops.mounted);u.nextPlan=b.t+.5;
   }
   target=u.via;
  }
  const toGround=u.order==='move'||!!u.via,range=toGround?3:72;
  // Keep going around an obstacle even when the destination is within reach in a straight line.
  if(dist(u,target)<=range&&Terrain.clear(u,target)){
   cancel(u);
   if(toGround){
    u.order='guard';u.goal=null;u.signalAt=b.t;u.signal='guard';
    b.note(u.name+'隊、指定地に到着。守備に移行。','arrive',u.id);
   }
   return;
  }
  if(!u.destination||!u.path.length||!Terrain.clear(u,u.path[0])||
     (b.t>=u.nextPlan&&dist(u.destination,target)>14))plan(u,target,b.t);
  if(!u.path.length)return;
  const next=u.path[0],d=dist(u,next);
  const {horse}=u.troops.mix;
  const ground=Terrain.kind(u);
  const riding=ground==='plain'?1+.38*horse:1;
  const pace=Terrain.speed(u)*(1-horse)+Terrain.speed(u,true)*horse;
  const slowed=(u.slowUntil>b.t?.76:1)*(u.restUntil>b.t?.82:1);
  const speed=u.speed*pace*riding*slowed*(dn<98?.52:1)*(u.buff?1.18:1);
  const move=Math.min(d,dt*speed);
  if(d>0){
   const dx=(next.x-u.x)/d,dy=(next.y-u.y)/d;
   if(Math.abs(dx)>.15)u.facing=Math.sign(dx);
   u.dx=dx;u.dy=dy;
   displace(u,move*dx,move*dy);
   u.moving=true;
  }
  if(dist(u,next)<.01)u.path.shift();
 }
 function separate(live,dt){
  for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
   const u=live[i],v=live[j],d=dist(u,v),friendly=u.side===v.side;
   if(d>104)continue;
   const narrow=Terrain.kind(u)==='bridge'||Terrain.kind(v)==='bridge';
   const limit=friendly?(narrow?58:96):72;
   if(d>=limit||!Terrain.clear(u,v))continue;
   const dx=d?(v.x-u.x)/d:0,dy=d?(v.y-u.y)/d:1;
   const anchor=a=>a.order==='guard'?5+4*a.troops.mix.spear:1;
   const share=anchor(v)/(anchor(u)+anchor(v));
   // Queue behind an ally travelling the same way. Opposing traffic and
   // stationary guards must leave room for the other file to pass.
   const queue=narrow&&u.dx*v.dx>.4&&u.order!=='guard'&&v.order!=='guard';
   const passing=friendly&&!queue&&(narrow||u.order==='move'||v.order==='move');
   const force=(limit-d)*Math.min(.46,dt*(passing?.12:3.4));
   displace(u,-force*dx*share,-force*dy*share);
   displace(v,force*dx*(1-share),force*dy*(1-share));
  }
 }
 return {plan,cancel,step,separate};
})();

// Volleys are combat events owned by the simulation. Animation only observes them.
// Launch and arrival have separate, single-use transitions, even at 4x or offscreen.
const Volleys=(()=>{
 const types={bow:{range:214,cycle:4.2,flight:.72},gun:{range:176,cycle:6.4,flight:.20}};
 function create(u,t){
  u.volleys=[];
  u.readyAt={bow:t+.16*(u.id%4),gun:t+.7+.13*(u.id%3)};
  u.slowUntil=0;u.restUntil=0;u.signalAt=-10;u.signal='';u.rangedHitAt=-10;
 }
 function advance(b,u,foes,strength,losses){
  const t=b.t;
  u.volleys=u.volleys.filter(v=>t<v.impact+.9&&!v.cancelled);
  for(const role of ['bow','gun']){
   const cfg=types[role],weight=u.troops.mix[role];
   if(t<u.readyAt[role]||!weight||u.order==='move')continue;
   const valid=e=>dist(u,e)<=cfg.range&&Terrain.visible(u,e);
   const enemy=u.order==='attack'&&valid(u.goal)?u.goal:foes.find(valid);
   if(!enemy)continue;
   const launch=t+.30;
   u.volleys.push({role,target:enemy.id,start:t,launch,impact:launch+cfg.flight,
    fired:false,resolved:false,cancelled:false,power:strength*weight*cfg.cycle*(role==='gun'?1.13:.86)});
   u.readyAt[role]=t+cfg.cycle;
  }
  for(const v of u.volleys){
   if(v.resolved)continue;
   const e=b.units[v.target];
   if(!v.fired&&t+1e-8>=v.launch){
    if(!e.hp||u.order==='move'||!Terrain.visible(u,e)||dist(u,e)>types[v.role].range+8){
     v.cancelled=true;continue;
    }
    v.fired=true;v.aim={x:e.x,y:e.y};
    if(v.role==='gun')u.restUntil=t+.85;
   }
   if(v.fired&&t+1e-8>=v.impact){
    v.resolved=true;
    if(!e.hp||dist(e,v.aim)>28)continue;
    v.hit=true;losses[e.id]+=v.power;
    e.rangedHitAt=t;
    if(v.role==='bow')e.slowUntil=t+.85;
   }
  }
 }
 return {create,advance};
})();
