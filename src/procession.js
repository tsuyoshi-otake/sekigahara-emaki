// A retainer is visual, not an independent damage source. Every move,
// including pursuit, separation, fleeing and message delivery, obeys the map.
// A one-cell border lets the same nine-cell query work at the map edges.
const depthScale=fraction=>clamp(.81+fraction*.32,.79,1.2);
const crowdCell=28,crowdRow=Math.ceil(MAXX/crowdCell)+2;
class Procession{
 constructor(battle){
  this.b=battle;this.t=battle.t;this.agents=[];this.units=[];this.match=0;
  this.hits=[];this.shots=[];this.fallen=[];this.r=seeded(16351);
  this.lastMarch=battle.units.map(()=>-10);
  this.files=[];this.fronts=[];this.frontIndex=new FrontIndex();this.firingRanks=new WeakMap();
  const r=this.r;
  for(const u of battle.units){
   const group=[];
   // Crowd impulses are local to the space available to each actor.
   const spacing=clamp(Math.sqrt(4*u.depth*u.width/u.troops.list.length)/16,.55,.9);
   this.units.push(group);
   const slot=companySlots(u,r);
   for(const [i,role] of u.troops.list.entries()){
    const lord=role==='lord',rider=lord||role==='horse',bearer=role==='flag';
    const horse=role==='horse'||lord&&u.id!==8; // Yoshitsugu travels in a litter.
    const ranged=role==='gun'||role==='bow';
    const melee=!lord&&(rider||role==='spear'||role==='sword');
    const {depth,dy,variant,row,file,pitch}=slot(role,i);
    const pos=this.b.terrain.placeActor({x:u.x+u.facing*depth,y:u.y+dy},rider);
    const a={u,i,key:this.agents.length,role,depth,dy,row,file,pitch,seed:r()*12,...pos,face:u.facing,
     duty:0,peel:0,closing:false,rider,horse,bearer,lord,ranged,melee,spacing,size:figureRatio*(lord?(horse?.72:1.04):(rider?.66:.73)+r()*.105),
     variant,tint:u.id===10?8:(u.side===E?4:0)+(i+u.id)%4,
     cadence:.80+r()*.39,shock:0,reaction:0,vx:0,vy:0,charge:r(),foe:null,walk:r()*10,
     travelX:0,travelY:0,pace:0,stride:0,gait:0,life:1,flight:false,run:0,fall:false,stopAt:-10,turnAt:-10,bowAt:-10,
     volley:null,variantIndex:i,signalAt:-10,dispatch:null};
    group.push(a);this.agents.push(a);
   }
   this.files.push(lineFiles(group))
  }
  // Settle the initial spacing offscreen. A company that has not received a
  // movement order should look the same immediately before and after the bell.
  this.remaining=this.units.map(group=>group.length);
  this.grid=Array.from({length:crowdRow*(Math.ceil(MAXY/crowdCell)+2)},()=>[]);
  for(let i=0;i<9;i++){
   this.clearGrid();
   for(const a of this.agents)this.separate(a);
   for(const a of this.agents)this.resolve(a,1/30,true);
  }
  for(const a of this.agents){a.restX=a.x;a.restY=a.y}
 }
 // Anchor and contact decide the line. Brief changes of direction during
 // a push do not turn whole files around, or swap the rear with the front.
 trackFront(u){
  const enemy=this.b.units[u.engaged],vertical=rankAxis(u,enemy);
  const facing=enemy&&u.contact&&!vertical?Math.sign(enemy.x-u.x)||u.facing:u.facing;
  const f=this.fronts[u.id];
  if(!f||u.side!==f.side||u.order==='move'||u.via){
   this.fronts[u.id]={side:u.side,vertical,facing};return
  }
  if(f.turn!==facing||f.axis!==vertical){f.turn=facing;f.axis=vertical;f.turnAt=this.t}
  if(this.t-f.turnAt>=.13){f.facing=facing;f.vertical=vertical}
 }
 matchFighters(){
  const grid=this.frontIndex,terrain=this.b.terrain;
  grid.rebuild(this.agents);
  for(const a of this.agents)a.load=0;
  for(const a of this.agents){
   if(a.flight||!inField(a.u))continue;
   if(a.melee){
    // Assign a local animation partner only. The partner's position never
    // steers this soldier and cannot pull a reserve into the fighting line.
    a.foe=a.row===0&&!a.closing&&a.u.contact?grid.nearest(a,terrain,40,true):null;
    if(a.foe)a.foe.load++;
   }else if(a.ranged)a.threat=grid.nearest(a,terrain,80)
  }
 }
 rearRank(a,x,y){
  const {u,threat}=a;
  if(!threat||threat.flight)return {x,y};
  // If a flank opens, step out of danger inside the company. Measure
  // clearance from the slot, not the moving feet, to avoid oscillation.
  const d=dist(a,threat)||1,dx=(a.x-threat.x)/d,dy=(a.y-threat.y)/d;
  const gap=(x-threat.x)*dx+(y-threat.y)*dy;
  const back=clamp((a.role==='bow'?67:59)-gap,0,u.depth*.6);
  return {x:clamp(x+back*dx,u.x-u.depth,u.x+u.depth),
          y:clamp(y+back*dy,u.y-u.width,u.y+u.width)}
 }
 dispatch(a){
  const u=a.u;
  if(a.signalAt!==u.signalAt){
   a.signalAt=u.signalAt;
   const goal=u.goal;
   if(goal)a.dispatch={x:goal.x,y:goal.y};
   else if(u.signal==='join')a.dispatch={x:u.x,y:u.y-85};
   else if(u.signal==='buff'||u.signal==='guard'){
    const allies=this.b.units.filter(v=>v!==u&&v.hp&&v.side===u.side);
    allies.sort((p,q)=>dist(p,u)-dist(q,u));
    const other=allies[a.i===2?0:1]||allies[0];
    a.dispatch=other?{x:other.x,y:other.y}:null;
   }else a.dispatch=null;
   if(a.dispatch)a.dispatch=this.b.terrain.placeActor(a.dispatch,false);
  }
  if(a.dispatch&&dist(a,a.dispatch)<7){a.dispatch=null;a.bowAt=this.t}
  if(this.t-a.bowAt<.75)return a;
  return a.dispatch;
 }
 // A formation's centre may be empty. Distribute a volley among visible
 // soldiers, then freeze each endpoint at release so arrows never home in.
 aim(a,v){
  const rank=this.units[v.target].filter(b=>!b.flight&&!b.lord);
  if(!rank.length)return this.b.units[v.target];
  const start=(a.key+a.variantIndex)%rank.length;
  const peers=this.units[a.u.id];
  for(let i=0;i<rank.length;i++){
   const b=rank[(start+i)%rank.length];
   if(!peers.some(p=>p.volley===v&&p.aimedAt===b))return b
  }
  return rank[start]
 }
 // A turning column can be completely hemmed in. Represent the same combat
 // event once from a free supporting file fighting the same opponent.
 cover(u,v){
  const enemy=this.b.units[v.target];
  for(const ally of this.b.units){
   if(ally===u||!inField(ally)||ally.side!==u.side||ally.order!=='auto'||
      (ally.assigned!==enemy.id&&!ally.contacts.includes(enemy.id))||ally.retreating||
      dist(u,ally)>255||dist(ally,enemy)>Volleys.range(v.role)||
      !this.b.terrain.visible(ally,enemy))continue;
   for(const a of this.units[ally.id]){
    if(a.role!==v.role||a.flight||a.cover||a.volley||a.shock||
       this.frontIndex.nearest(a,this.b.terrain,45))continue;
    a.cover=v;
    return new Set([a])
   }
  }
  return new Set()
 }
 volleys(a){
  if(!a.ranged)return;
  if(a.cover&&(this.t-a.cover.start>=.8||a.u.order!=='auto'))a.cover=null;
  const v=a.cover||a.u.volleys.find(v=>v.role===a.role&&!v.cancelled);
  let file=v&&this.firingRanks.get(v);
  if(v&&!file){
   file=firingRank(this,v,a.u);this.firingRanks.set(v,file)
  }
  if(!file?.has(a)){
   a.volley=null;a.mark=null;a.aimedAt=null;a.release=null;return
  }
  if(v.fired&&a.volley===v&&(!a.fired||this.t-v.launch>.1&&this.t-v.start<.8)){
   const blocked=this.frontIndex.nearest(a,this.b.terrain,45);
   if(blocked){
    file.delete(a);a.threat=blocked;a.volley=null;a.mark=null;a.aimedAt=null;a.release=null;
    return
   }
  }
  if(a.volley!==v){
   a.volley=v;a.variantIndex++;a.fired=false;a.release=null;
   a.aimedAt=this.aim(a,v)
  }
  if(a.fired)return;
  if(a.aimedAt.flight)a.aimedAt=this.aim(a,v);
  a.mark=a.aimedAt;
  if(!v.fired)return;
  a.fired=true;a.release={x:a.x,y:a.y};
  a.mark={x:a.mark.x,y:a.mark.y};
  this.shots.push({a,role:a.role,variant:a.variantIndex%3,start:v.launch,impact:v.impact,
   ...a.release,face:a.face,end:a.mark,event:v});
 }
 impacts(group){
  // Score is per company. A visible miss must not make a distant soldier
  // flinch, and only one reaction can be shown per soldier on this tick.
  for(const shot of this.shots){
   if(!shot.event.hit||shot.event.target!==group[0].u.id||shot.resolved)continue;
   shot.resolved=true;
   let nearest=null,best=18**2;
   for(const a of group){
    if(a.flight||a.lord)continue;
    const d=(a.x-shot.end.x)**2+(a.y-shot.end.y)**2;
    if(d<best){best=d;nearest=a}
   }
   if(!nearest||nearest.hitAt===this.t)continue;
   shot.struck=nearest;
   ImpactInk.record(nearest,shot,this.t);
   nearest.shock=1;nearest.reaction++;nearest.hitAt=this.t
  }
 }
 // Rank visible blows ahead of proximity. Only inspect nearby enemies
 // when a loss actually occurs, never for every soldier on every frame.
 blow(a){
  if(a.hitAt===this.t)return 6;
  if(a.shock>0)return 4+a.shock;
  if(a.fighting&&a.foe&&!a.foe.flight)return 3;
  if(!a.u.contact||a.row!==0)return 0;
  const b=this.frontIndex.nearest(a,this.b.terrain,42);
  return b?2-dist(a,b)/42:.1
 }
 retire(u){
  const group=this.units[u.id];
  if(u.rangedHitAt===this.t)this.impacts(group);
  // At minimum the unit still represents its lord and both ranged ranks.
  const keep=u.hp>0?Math.max(3,Math.ceil(group.length*Math.pow(u.hp/u.cap,.78))):0;
  if(this.remaining[u.id]<=keep)return;
  // Damage and volleys are computed for a whole company. Keep a visible
  // representative of each firing rank while there is room beside the lord.
  const reserve={bow:0,gun:0,front:0};
  for(const a of group)if(!a.flight){
   if(a.ranged)reserve[a.role]++;
   if(a.melee)reserve.front++;
  }
  // During a rout only the last directly struck soldier can fall.
  // The commander and the rest of the survivors withdraw together.
  let finalBlow=!keep;
  const transferred=u===this.b.me&&this.b.pact&&!this.pactSeen;
  if(transferred)this.pactSeen=true;
  while(this.remaining[u.id]>keep){
   // Keep the commander as the unit anchor until a rout. Prefer the soldier
   // struck in the current exchange over an arbitrary member of the rear rank.
   let victim=null,best=-1;
   for(const a of group){
    if(a.flight||a.lord&&keep)continue;
    if(a.ranged&&keep>=3&&reserve[a.role]===1)continue;
    if(a.melee&&keep>=4&&reserve.front===1)continue;
    const score=keep||finalBlow?this.blow(a):0;
    if(score>=best){best=score;victim=a}
   }
   const a=victim;
   this.remaining[u.id]--;
   if(a.ranged)reserve[a.role]--;
   if(a.melee)reserve.front--;
   a.flight=true;a.foe=null;a.volley=null;a.fighting=false;
   if(transferred||u.outcome==='離脱'||!u.damage||!best||a.lord)continue;
   if(!keep&&(!finalBlow||best<4))continue;
   finalBlow=false;
   a.fall=true;a.vx=a.vy=a.pace=a.stride=a.gait=0;
   // Only a recently observed cutting gesture can produce a loose piece.
   if(a.lastImpact?.kind==='cut'&&this.t-a.lastImpact.time<.37&&
      (a.role==='spear'||a.role==='sword')){
    const choice=a.seed%1;
    if(choice<.24)a.injury=choice<.08?'head':'arm'
   }
   if(!a.shock){
    a.shock=1;a.reaction++;
    this.hits.push({time:this.t,x:a.x,y:a.y,seed:a.key,dustOnly:true})
   }
  }
  if(keep)for(const file of this.files[u.id])dressFile(file);
 }
 destination(a,dt){
  const {u,foe}=a,sign=u.side||1;
  const front=this.fronts[u.id]||u,contact=u.contact;
  const engaged=a.fighting;
  a.fighting=false;
  if(a.flight){
   if(a.fall)return a;
   if(u.outcome==='離脱'){a.face=1;return {x:1480,y:612}}
   a.face=sign;
   if(u.id===9&&!a.lord&&a.depth<0&&a.run>.45&&a.run<1.05)return a;
   return {x:sign===1?1480:20,y:clamp(a.y+sn(a.seed)*80,56,612)};
  }
  if(a.role==='runner'){
   const dest=this.dispatch(a);
   if(dest)return dest;
  }
  const facing=front.facing;
  const axis=u.order==='move'||u.via?0:front.vertical??rankAxis(u,this.b.units[u.engaged]);
  let depth=a.depth,dy=a.dy;
  if(a.peel||a.closing){
   const along=axis?(a.y-u.y)*axis*u.depth/u.width:(a.x-u.x)*facing;
   if(a.closing&&depth-along<=Math.max(5,a.pitch*.55))a.closing=false;
   if(a.peel){
    if(along-depth<=4)a.peel=0;
    else dy=clamp(dy+a.peel*Math.min(9,(along-depth)*.7),2-u.width,u.width-2);
   }
  }
  if(a.row===0&&!a.closing&&contact&&foe&&!foe.flight&&exposedTo(foe,a)&&u.order!=='move'&&
     u.contacts.includes(foe.u.id)&&this.b.terrain.clear(a,foe)){
   const gap=(a.rider?17:9)+(foe.rider?17:9);
   const dir=Math.sign(foe.x-a.x)||a.face;
   if(Math.abs(foe.x-a.x)>7)a.face=dir;
   const d=dist(a,foe);
   if(d<gap+(engaged?18:14)){
    a.fighting=true;
    const before=a.charge;
    a.charge+=dt*(.58+a.cadence*.28);
    // Do not deal a second visual blow after this fighter has recoiled,
    // or put a fighter into recoil on the very frame of their own strike.
    if(!a.shock&&foe.struckAt!==this.t&&foe.shock<.9&&foe.u.damage>0&&
       Math.floor(before-.4)!==Math.floor(a.charge-.4)){
     a.struckAt=this.t;
     ImpactInk.melee(foe,a,this.t);
     foe.shock=1;foe.reaction++;
     this.hits.push({time:this.t,x:(a.x+foe.x)*.5,y:(a.y+foe.y)*.5-10,seed:a.key});
    }
   }
  }
  if(a.fighting)depth+=3*sn(a.charge*TAU-.95);
  if(contact&&a.bearer)depth=Math.min(depth,0);
  const since=this.t-u.signalAt;
  if(u.id===3&&a.lord&&this.t-a.turnAt<.32)return a;
  if(u.id===4&&a.lord&&since<.62&&!contact)return a;
  if(u.id===10&&u.signal==='join'&&!a.lord&&since<clamp((80-depth)/160,0,1))return a;
  if(a.ranged&&a.volley&&!a.volley.cancelled&&this.t-a.volley.start<.8){
   const target=this.b.units[a.volley.target];
   a.face=Math.sign(target.x-a.x)||facing;
   return a;
  }
  let x=u.x+(axis?dy*u.depth/u.width:depth*facing);
  let y=u.y+(axis?axis*depth*u.width/u.depth:dy);
  const marching=u.order==='move'||u.via;
  if(a.ranged&&!marching)({x,y}=this.rearRank(a,x,y));
  return {x:clamp(x,20,1480),y:clamp(y,56,612)};
 }
 move(a,goal,dt){
  const next=this.b.terrain.step(a,goal,a.rider);
  const d=dist(a,next),dx=next.x-a.x,dy=next.y-a.y;
  const velocity=(a.role==='runner'?104:a.rider?89:61)*(a.flight?1.22:1);
  const speed=Math.min(d/dt,d*(a.fighting?6:3.6),velocity*a.cadence*this.b.terrain.speed(a,a.rider));
  if(!a.fighting&&!a.flight&&!a.foe){
   if(Math.abs(dx)>7&&speed>10)a.face=Math.sign(dx);
   else if(!a.volley||this.t-a.volley.start>=.8)a.face=a.prevFace;
  }
  const push=a.shock*a.face*23;
  const blend=1-Math.exp(-dt*14);
  a.vx=lerp(a.vx,(d?dx*speed/d:0)-push,blend);
  a.vy=lerp(a.vy,d?dy*speed/d:0,blend);
  const q={x:clamp(a.x+a.vx*dt,20,1480),y:clamp(a.y+a.vy*dt,56,612)};
  const pos=this.b.terrain.moveActor(a,q);
  if(pos===a){a.vx=0;a.vy=0}
  else{a.x=pos.x;a.y=pos.y}
 }
 clearGrid(){
  for(const bin of this.grid)if(bin.length)bin.length=0;
 }
 // Accumulate contacts against a single set of predicted locations. Moving
 // an actor during the pair loop lets later collisions undo earlier pushes.
 resolve(a,dt,placing=false){
  if(a.standing){a.travelX=a.travelY=0;return}
  // Each additional overlapping neighbour contributes progressively less.
  // Limit the combined shove and ease changes in velocity, not screen pixels.
  let x=a.x,y=a.y;
  if(a.neighbours&&!a.flight){
   const k=Math.min(.28,dt*8,.86/a.neighbours,dt*95/(Math.hypot(a.pushX,a.pushY)||1));
   x+=a.pushX*k;y+=a.pushY*k;
  }
  const start=placing?a:{x:a.prevX,y:a.prevY,key:a.key,rider:a.rider};
  if(!placing){
   const k=1-Math.exp(-dt*12);
   x=lerp(start.x+a.travelX,x,k);y=lerp(start.y+a.travelY,y,k);
  }
  // Recheck the complete step against rocks, fences and trunks.
  const p=this.b.terrain.moveActor(start,{x:clamp(x,20,1480),y:clamp(y,56,612)});
  if(!placing){a.travelX=p.x-start.x;a.travelY=p.y-start.y}
  a.x=p.x;a.y=p.y;
 }
 separate(a){
  a.pushX=a.pushY=a.neighbours=0;
  const cell=(Math.floor(a.y/crowdCell)+1)*crowdRow+Math.floor(a.x/crowdCell)+1;
  for(let row=cell-crowdRow;row<=cell+crowdRow;row+=crowdRow)for(let i=row-1;i<=row+1;i++){
   const bin=this.grid[i];
   for(const b of bin){
    if(a.standing&&b.standing)continue;
    const dx=a.x-b.x,dy=(a.y-b.y)*1.2,dd=dx*dx+dy*dy;
    const req=(a.rider?13:7.5)*a.spacing+(b.rider?13:7.5)*b.spacing;
    if(dd>=req*req||dd<.0001)continue;
    const q=Math.sqrt(dd),p=(req-q)/q;
    const x=dx*p,y=dy*p/1.2;
    const weight=Math.min(1,(req-q)*.2);
    a.pushX+=x;a.pushY+=y;a.neighbours+=weight;
    b.pushX-=x;b.pushY-=y;b.neighbours+=weight;
   }
  }
  this.grid[cell].push(a);
 }
 update(dt){
  this.t=this.b.t;this.match-=dt;
  for(const u of this.b.units)this.trackFront(u);
  if(this.match<=0){this.match=.24;this.matchFighters()}
  const t=this.t;this.clearGrid();
  for(const u of this.b.units){
   if(u.moving||u.contact)this.lastMarch[u.id]=t;
   if(u.contact)this.fronts[u.id].holdUntil=t+.35;
   this.retire(u);
   if(u.contact&&u.hp&&u.order!=='move'&&!u.via)relieveFile(this.files[u.id],this.fronts[u.id],t,dt);
   // A flank can close on every selected file during the wind-up. If so,
   // check the remaining ranks once at release, before any actor moves.
   // The substitute uses the same event, pose clock and impact time.
   for(const v of u.volleys){
    if(!v.fired||v.cancelled||Math.abs(t-v.launch)>=dt*.5)continue;
    const file=this.firingRanks.get(v);
    if(file&&![...file].some(a=>!a.flight&&!this.frontIndex.nearest(a,this.b.terrain,45))){
     const relief=firingRank(this,v,u);
     this.firingRanks.set(v,relief.size?relief:this.cover(u,v));
    }
   }
  }
  for(const a of this.agents){
   if(!a.life)continue;
   const {u}=a;
   a.prevX=a.x;a.prevY=a.y;a.prevFace=a.face;
   if(a.flight){
    a.run+=dt;
    if(a.fall){
     // Recoil and collapse have finished by one second. Retain the
     // original actor and its facing, but retire it from the moving cast.
     if(a.run>=1){a.life=0;this.fallen.push(a)}
     continue
    }
    a.life=clamp(1-(a.run-2.5)*.5,0,1)
   }
   a.shock=Math.max(0,a.shock-dt*2.8);
   if(!a.flight)this.volleys(a);
   const goal=this.destination(a,dt);
   // Let the rear ranks catch up after a march. Once in place, hold their
   // ground even if a messenger or another company passes through the file.
   const errand=a.role==='runner'&&(a.dispatch||a.bowAt>=0&&dist(a,goal)>4);
   // A firing pose has planted feet. Stop both coasting and crowd drift
   // from the first wind-up frame until the recovery starts.
   const planted=a.volley&&!a.volley.cancelled&&t-a.volley.start<.8;
   // The back ranks plant their feet once in place. A newly opened
   // vacancy or a real shift of the line takes them out of this dead band.
   const posted=a.row>0&&!a.peel&&t<this.fronts[u.id].holdUntil&&!a.shock&&dist(a,goal)<(a.standing?5:3.5);
   a.standing=planted||(!a.flight&&!a.fighting&&!errand&&
    (posted||!a.threat&&t-this.lastMarch[u.id]>1.25&&dist(a,u)<215));
   if(a.standing){
    a.vx=a.vy=0;
    if(!a.volley)a.face=u.facing;
   }else this.move(a,goal,dt);
   if(!a.flight)this.separate(a);
  }
  // Use the final displacement, after steering, crowd pressure and terrain.
  // A single bump from rest does not start a step. Sustained sideways or
  // backward movement does, even if it opposes the intended velocity.
  for(const a of this.agents){
   if(!a.life||a.fall)continue;
   this.resolve(a,dt);
   const dx=a.travelX,dy=a.travelY,d=Math.hypot(dx,dy),gait=a.gait;
   a.stride=a.standing?0:lerp(a.stride,d/dt,1-Math.exp(-dt*11));
   if(a.standing||a.stride<.08){
    a.gait=0;
    // Keep the planted point through a series of subpixel crowd nudges.
    // Resetting every tick hides a sustained slide over several seconds.
    if(gait){a.restX=a.x;a.restY=a.y}
   }else if(gait||a.stride>5&&dx*a.vx+dy*a.vy>0||
            Math.hypot(a.x-a.restX,a.y-a.restY)>1.2){
    a.gait=a.stride>(gait===2?23:34)?2:1;
    a.restX=a.x;a.restY=a.y;
   }
   a.pace=a.gait?d/dt:0;
   if(!a.fighting&&!a.flight&&!a.shock&&(!a.volley||t-a.volley.start>=.8)){
    a.face=a.gait&&Math.abs(dx)>.35*Math.abs(dy)&&Math.abs(dx)>.12?Math.sign(dx):a.prevFace;
   }
   if(a.prevFace!==a.face&&t-a.turnAt>.3)a.turnAt=t;
   if(gait&&!a.gait)a.stopAt=t;
   if(a.gait){
    // Ground scale in the default landscape view. Never advance gait
    // from a camera transform, which may change while the game is paused.
    const length=a.horse?HorseGait.cycle(a.gait===2,a.size*depthScale(.123+.823*a.y/MAXY)):a.rider?40*figureRatio:25*figureRatio;
    a.walk+=d/length;
   }
  }
  this.hits=this.hits.filter(h=>t-h.time<.48);
  this.shots=this.shots.filter(h=>h.role==='gun'?t-h.start<gunSmokeTime:t-h.impact<.5);
 }
}
