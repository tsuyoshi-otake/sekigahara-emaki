// On obstruction, route the *whole* footprint around other formations.
// The open-field AI does not pathfind every tick. Explicit marches and the
// withdrawal keep a short-lived route, rechecking each step against live units.
const detour=(()=>{
 function route(b,u,goal,bounds,padding=0,exact=false){
  const field=b.terrain,boxes=[];
  const lo=Math.max(90,bounds?.[0]??90),hi=Math.min(MAXY-55,bounds?.[1]??MAXY-55);
  if(exact&&(goal.x<72||goal.x>MAXX-72||goal.y<lo||goal.y>hi||
     u.y<lo||u.y>hi||!field.passable(goal)))return null;
  for(const v of b.units)if(v!==u&&v.hp){
   const rx=u.depth+v.depth+5,ry=u.width+v.width+4;
   // A company asking for a way around a blocker can already be touching
   // it. Extra clearance must not trap that company inside its starting box.
   const pad=padding>0?clamp(Math.max(Math.abs(v.x-u.x)-rx,Math.abs(v.y-u.y)-ry),0,padding):0;
   if(exact){
    if(v.y+ry+pad<lo||v.y-ry-pad>hi)continue;
    if(Math.abs(v.x-goal.x)<rx+pad-1e-6&&Math.abs(v.y-goal.y)<ry+pad-1e-6)return null;
   }
   boxes.push({x:v.x,y:v.y,rx:rx+pad,ry:ry+pad});
  }
  // Separating axes of a segment and a box: x, y, and the segment normal.
  // Bounding-box edges are legal, so a blocked column can turn in place.
  function clear(a,z){
   const x=z.x-a.x,y=z.y-a.y;
   for(const q of boxes){
    const dx=q.x-a.x,dy=q.y-a.y;
    if(Math.abs(dx-x*.5)>=q.rx+Math.abs(x)*.5-1e-6||
       Math.abs(dy-y*.5)>=q.ry+Math.abs(y)*.5-1e-6)continue;
    if(Math.abs(dx*y-dy*x)<q.rx*Math.abs(y)+q.ry*Math.abs(x)-1e-6)return false;
   }
   return field.clear(a,z)
  }
  if(clear(u,goal))return [goal];
  const points=[u,goal];
  function add(x,y){
   if(x<72||x>MAXX-72||y<lo||y>hi||!field.passable({x,y}))return;
   if(boxes.some(q=>Math.abs(x-q.x)<q.rx&&Math.abs(y-q.y)<q.ry))return;
   points.push({x,y});
  }
  for(const q of boxes){
   for(const sx of [-1,1])for(const sy of [-1,1]){
    add(q.x+sx*(q.rx+2),q.y+sy*(q.ry+2));
    // A column can be held exactly between two others at a shared
    // waypoint. Preserve the legal tangent through a gap with no slack.
    if(!exact&&(u.order==='move'||u.via))add(q.x+sx*q.rx,q.y+sy*q.ry);
   }
   // For a destination inside another company (including an ordered
   // attack), include the nearest point on each of its four edges.
   if(Math.abs(q.x-goal.x)<q.rx&&Math.abs(q.y-goal.y)<q.ry){
    for(const s of [-1,1]){
     add(q.x+s*q.rx,goal.y);
     add(goal.x,q.y+s*q.ry);
    }
   }
  }
  for(const area of field.features||[]){
   if(area.kind!=='rock'&&area.kind!=='fence')continue;
   for(const p of area.points)for(const s of [-4,4])add(p.x+s,p.y+s);
  }
  // Find the shortest visible sequence of corners. A temporarily sealed
  // passage stops the march at the closest reachable corner until it reopens.
  const n=points.length,closed=new Uint8Array(n),parent=new Int16Array(n);
  const cost=new Float64Array(n).fill(Infinity),remain=points.map(p=>dist(p,goal));
  cost[0]=0;
  let best=0;
  for(;;){
   let i=-1,score=Infinity;
   for(let j=0;j<n;j++)if(!closed[j]&&cost[j]+remain[j]<score){
    score=cost[j]+remain[j];i=j
   }
   if(i<0)break;
   closed[i]=1;
   if(remain[i]<remain[best])best=i;
   if(i===1)break;
   for(let j=1;j<n;j++)if(!closed[j]){
    const through=cost[i]+dist(points[i],points[j]);
    if(through<cost[j]&&clear(points[i],points[j])){parent[j]=i;cost[j]=through}
   }
  }
  if(exact&&!closed[1])return null;
  const path=[];
  for(let i=exact?1:best;i;i=parent[i])path.push(points[i]);
  return path.reverse()
 }
 function step(b,u,goal,dt,clip,speed){
  // If a friendly column has already settled over a shared waypoint,
  // honour it at the nearest open edge instead of crossing the guard.
  if(u.via&&b.units.some(v=>{
   if(v===u||!v.hp||v.side!==u.side||v.order!=='guard')return false;
   const dx=u.depth+v.depth+5-Math.abs(v.x-goal.x);
   const dy=u.width+v.width+4-Math.abs(v.y-goal.y);
   return dx>0&&dy>0&&dist(u,goal)<=Math.min(dx,dy)+3;
  })){
   u.via=null;u.path=[];u.detouring=null;
   return;
  }
  let plan=u.detouring;
  if(!plan||b.t>=plan.until||dist(plan.goal,goal)>12){
   // At a shared landmark one company yields sideways, freeing the axis
   // for the one with priority. Both continue to honour their waypoint.
   let end=goal;
   if(u.via){
    const other=b.units.find(v=>v.hp&&v.id<u.id&&v.via&&dist(v.via,goal)<8&&
      v.side===u.side&&Math.abs(v.x-goal.x)<u.depth+v.depth+5&&
      Math.abs(v.y-goal.y)<u.width+v.width+4);
    if(other){
     const side=goal.y>MAXY/2?-1:1;
     end=b.terrain.snap({x:u.x,y:goal.y+side*(u.width+other.width+16)})
    }
   }
   const path=route(b,u,end);
   plan=u.detouring={path,goal:{x:goal.x,y:goal.y},until:b.t+(path.length?2:.55)};
  }
  const next=plan.path[0];
  if(!next)return;
  const d=dist(u,next),k=Math.min(1,speed*dt/(d||1));
  const x=u.x+(next.x-u.x)*k,y=u.y+(next.y-u.y)*k;
  clip(b,u,x,y);
  if(Math.abs(x-u.x)+Math.abs(y-u.y)>.001)plan.until=Math.min(plan.until,b.t+.2);
  if(dist(u,next)<.01)plan.path.shift();
  if(dist(u,goal)<=3||!plan.path.length)u.detouring=null;
 }
 // Automatic reinforcements need a reachable fighting position. Never
 // return the partial route used for a moving, obstructed manual order.
 step.route=(b,u,goal,bounds,padding=0)=>route(b,u,goal,bounds,padding,true);
 return step
})();
