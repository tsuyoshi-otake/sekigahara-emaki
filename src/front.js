// Axis-aligned footprints stay fixed when files turn. Separation is enforced
// before applying a step, so even an advancing reserve cannot push through
// stationary allies. Authority for the front stays with Battle, not the camera.
const Front=(()=>{
 const activeEnemy=(u,v)=>v&&inField(v)&&u.side===-v.side;
 const gapX=(u,v)=>Math.abs(u.x-v.x)-u.depth-v.depth;
 const gapY=(u,v)=>Math.abs(u.y-v.y)-u.width-v.width;
 const touching=(u,v,gap)=>gapX(u,v)<=gap&&gapY(u,v)<=gap&&
    (gapX(u,v)<-5||gapY(u,v)<-5);
 function assign(b,u){
  if(u.order==='attack')return u.goal;
  if(u.order!=='auto'||u.id===9||b.t<u.departAt)return null;
  if(b.breakout&&u.id===1&&b.units[9].hp)return b.units[9];
  // A pact signed by the west reverses the relief column's objectives.
  const list=u.side===W&&matsuo.includes(u.id)?[19,20]:u.rivals;
  for(const id of list){
   const v=b.units[id];
   if(activeEnemy(u,v))return v
  }
  // Once the assigned line breaks, enter the neighbouring sector from
  // the exposed side. Keep the same opponent until it too leaves the field.
  u.flanking=true;
  const old=b.units[u.assigned];
  if(activeEnemy(u,old))return old;
  let best=null,score=Infinity;
  for(const v of b.units){
   if(!activeEnemy(u,v))continue;
   const delta=Math.abs(u.sector-v.sector);
   // The nearest company in an adjacent sector has priority.
   const rank=(delta===1?0:delta===0?1:2)*2000+dist(u,v);
   if(rank<score){score=rank;best=v}
  }
  return best
 }
 function regroup(b,u){
  return u.id===1&&!b.breakout&&b.t>25&&b.t<39&&b.units[2].hp&&b.units[7].hp
 }
 function reserve(b,u){
  return !u.flanking&&(u.id===0&&b.units[2].hp||u.id===5&&b.units[6].hp&&b.units[21].hp)
 }
 function goal(b,u,v){
  if(u.order==='move')return u.goal;
  if(u.order==='attack')return v;
  if(u.order==='guard')return null;
  if(u.id===9){
   if(!b.breakout)return null;
   // Cross the broken line, then leave by the pass west of Nangu.
   return {x:984,y:595}
  }
  if(!v)return null;
  if(u.retreating&&!(b.breakout&&u.id===1))return {x:u.x+u.side*45,y:u.y};
  // Both headquarters support the line from behind it until a gap opens.
  if(reserve(b,u))return u.id===0?{x:960,y:252}:{x:339,y:123};
  if(u.id===1&&b.breakout)return v;
  // After the first rush, Ii yields the centre to Fukushima and reforms
  // behind the same line. Remain available to cover a rout or give chase.
  if(regroup(b,u))return {x:955,y:342};
  if(u.flanking||matsuo.includes(u.id))return v;
  // Dress the first line during the approach, leaving passages for relief.
  const offset=v.width+u.width-12;
  const y=fileLines[u.id]??clamp(u.lane,v.y-offset,v.y+offset);
  const x=fileLines[u.id]&&Math.abs(u.y-y)>1?u.x+clamp(v.x-u.x,-13,13):v.x;
  return {x,y}
 }
 function clip(b,u,x,y){
  let px=clamp(x,72,MAXX-72),py=clamp(y,90,MAXY-55);
  if(u.order==='auto'&&!u.flanking&&!(b.breakout&&(u.id===1||u.id===9))){
   const bounds=Maneuver.limits[u.sector];py=clamp(py,bounds[0],bounds[1])
  }
  for(const v of b.units){
   if(u===v||!v.hp)continue;
   const dx=u.depth+v.depth+5,dy=u.width+v.width+4;
   if(Math.abs(px-v.x)>=dx||Math.abs(py-v.y)>=dy)continue;
   if(Math.abs(u.x-v.x)>=dx-1e-6)px=v.x+Math.sign(u.x-v.x)*dx;
   else if(Math.abs(u.y-v.y)>=dy-1e-6)py=v.y+Math.sign(u.y-v.y)*dy;
   else return; // Only possible with externally injected overlapping positions.
  }
  if(b.terrain.clear(u,{x:px,y:py})){u.x=px;u.y=py}
 }
 function march(b,u,v,dt){
  const oldX=u.x,oldY=u.y;
  let target=goal(b,u,v);
  const manual=u.order==='move'||u.order==='attack';
  const escape=u.id===9&&b.breakout&&u.order==='auto';
  const onLine=u.contact&&u.contacts.some(i=>b.units[i].hp);
  const reform=regroup(b,u);
  const chase=u.id===1&&b.breakout&&v===b.units[9]&&u.order==='auto';
  const bypass=manual||escape||chase;
  const eligible=!bypass&&!onLine&&!reform&&v&&u.order==='auto'&&!u.retreating&&!reserve(b,u);
  u.maneuverName='';
  if(eligible)target=Maneuver.next(b,u,v,target);
  else{
   if(u.approach||u.blockedAt!=null)Maneuver.reset(u);
   if(escape)u.maneuverName='退き口';
   else if(chase)u.maneuverName='追撃';
   else if(u.retreating)u.maneuverName='後退';
   else if(reform)u.maneuverName='隊列を再編';
   else if(v&&reserve(b,u)&&!onLine)u.maneuverName=u.moving?'本陣を前進':'後詰め'
  }
  const speed=(escape?46:chase?35:u.retreating&&!manual?6:u.speed)*
    b.terrain.speed(u,u.troops.mounted)*(u.buff?1.18:1)*(u.slowUntil>b.t?.76:1)*(u.restUntil>b.t?.82:1);
  let blocked=false;
  if(u.order==='guard'||u.order==='auto'&&(!escape&&b.t<u.departAt)){u.moving=false;return}
  if(onLine&&u.order==='attack'&&u.contacts.includes(v.id)&&!u.via){
   u.detouring=null;
  }else if(bypass&&u.detouring&&!(chase&&u.contacts.includes(9))){
   detour(b,u,u.via||target,dt,clip,speed);
   if(!u.detouring)u.path=[];
  }else if(onLine&&!manual&&!escape&&!reform&&!u.retreating&&(!chase||u.contacts.includes(9))){
   // The winner follows only as the loser gives ground. No march into
   // a contacted formation and no permanent drift toward its centre.
   const e=b.units[u.engaged];
   if(e?.hp&&b.t>u.holdUntil){
    const delta=clamp((u.morale-e.morale)*.035+(u.form-e.form)*3+
      Math.sin(.24*b.t+u.id+e.id)*u.side*1.15,-2.6,2.6);
    const move=dt*(delta<0?delta:Math.max(delta,Math.max(gapX(u,e),gapY(u,e))-6));
    if(gapX(u,e)>0)clip(b,u,u.x+Math.sign(e.x-u.x)*move,u.y);
    else clip(b,u,u.x,u.y+Math.sign(e.y-u.y)*move)
   }
  }else if(!manual&&target){
   // Use a straight file over slow ground; only detour at real obstacles.
   const next=b.terrain.clear(u,target)?target:b.terrain.step(u,target,u.troops.mounted);
   const d=dist(u,next);
   if(d>1){
    const k=Math.min(1,dt*speed/d);
    const q=fieldBounds({x:u.x+(next.x-u.x)*k,y:u.y+(next.y-u.y)*k});
    clip(b,u,q.x,q.y);
    blocked=dist(u,q)>.01;
   }
  }else if(manual){
   b.march.step(b,u,target,onLine?0:Infinity,dt);
   const x=u.x,y=u.y;
   u.x=oldX;u.y=oldY;
   clip(b,u,x,y);
   blocked=Math.abs(x-u.x)+Math.abs(y-u.y)>.01;
  }
  if(blocked&&bypass){
   const remaining=dt-Math.hypot(u.x-oldX,u.y-oldY)/speed;
   if(remaining>.001)detour(b,u,u.via||target,remaining,clip,speed);
  }
  const dx=u.x-oldX,dy=u.y-oldY,d=Math.hypot(dx,dy);
  if(eligible)Maneuver.record(b,u,blocked&&d<dt*speed*.25);
  u.moving=d>.003;
  if(u.moving){
   u.dx=dx/d;u.dy=dy/d;
   if(!u.retreating&&Math.abs(u.dx)>.15)u.facing=Math.sign(dx)
  }
 }
 function passingCorner(u,v){
  const p=u.approach;
  return p?.side&&p.target===v.id&&dist(u,p.end)>12&&u.blockedAt==null
 }
 function contacts(b,live){
  for(const u of live)u.contacts.length=0;
  for(let i=0;i<live.length;i++){
   const u=live[i];
   for(let j=i+1;j<live.length;j++){
    const v=live[j];
    if(u.side===v.side||!touching(u,v,u.engaged===v.id||v.engaged===u.id?14:11)||!b.terrain.clear(u,v))continue;
    // Adjacent files may brush at a corner. Do not change engagements
    // unless one is attacking this formation, or the lines have broken.
    if(u.order==='auto'&&v.order==='auto'&&!u.flanking&&!v.flanking&&
       u.assigned!==v.id&&v.assigned!==u.id&&
       !u.rivals.includes(v.id)&&!v.rivals.includes(u.id))continue;
    // Passing the corner is not arrival at a reserved side post. A blocked
    // march still engages immediately, with collision checks on every step.
    if(passingCorner(u,v)||passingCorner(v,u))continue;
    u.contacts.push(v.id);v.contacts.push(u.id)
   }
  }
  for(const u of live){
   const ids=u.contacts;
   if(ids.length&&!u.contact){
    u.holdUntil=b.t+1.5;
    if(!b.firstContact)b.firstContact={time:b.t,id:ids.includes(14)?14:u.id};
    if(b.t-u.signalAt>1){u.signalAt=b.t;u.signal='contact'}
    if(u.side===b.side&&!(b.t-u.lastNotice<12)){
     const other=b.units[ids.includes(u.assigned)?u.assigned:ids[0]];
     const description=gapY(u,other)>0&&u.approach?.target===other.id?'隊の側面へ回り込む。':'隊と交戦。';
     b.note(u.name+'隊、'+other.name+description,'battle',u.id);
     u.lastNotice=b.t
    }
   }
   u.engaged=ids.includes(u.assigned)?u.assigned:ids.includes(u.engaged)?u.engaged:ids[0]??-1;
   u.contact=ids.length>0;
   if(!u.contact&&u.volleys.some(e=>e.extra&&!e.cancelled)&&u.order==='auto'&&!u.moving)
    u.maneuverName='後方から援護';
   if(u.contact&&u.order==='auto'&&!u.retreating&&!regroup(b,u)&&u.id!==9){
    const v=b.units[u.engaged];
    u.maneuverName=gapY(u,v)>0?'側面で交戦':'前列で交戦'
   }
   if(u.contact&&!u.moving)u.facing=Math.sign(b.units[u.engaged].x-u.x)||u.facing
  }
 }
 return {assign,march,contacts,gapX,gapY}
})();
