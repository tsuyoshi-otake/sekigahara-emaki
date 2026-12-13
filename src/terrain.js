// World geometry is shared by movement, sight, path previews and both painting styles.
const Terrain=(()=>{
 const pt=(x,y)=>({x,y});
 const points=pairs=>pairs.map(([x,y])=>pt(x,y));
 const polygon=(kind,pairs)=>({kind,points:points(pairs)});
 const forests=[
  polygon('forest',[[128,181],[243,155],[312,188],[304,252],[216,295],[114,258]]),
  polygon('forest',[[407,202],[451,173],[496,185],[529,239],[491,279],[425,280]]),
  polygon('forest',[[1096,192],[1188,178],[1264,172],[1305,245],[1212,296],[1120,288]])
 ];
 const hill=polygon('hill',[[560,627],[618,534],[700,487],[789,478],[895,523],[943,623]]);
 const fences=[ [342,408], [1065,1125] ].map(([x,r])=>
  polygon('fence',[[x,326],[r,350],[r,362],[x,338]]));
 const rocks=[
  polygon('rock',[[444,471],[463,459],[484,468],[481,488],[452,494]]),
  polygon('rock',[[982,554],[996,532],[1017,537],[1025,555],[1016,567],[993,568]])
 ];
 const river=points([[681,0],[698,58],[724,101],[732,145],[750,185],[750,236],[742,257],
  [720,294],[730,318],[745,342],[762,363]]);
 const bank=(p,s)=>pt(p.x+s*15,p.y);
 const water={kind:'river',points:[...river.map(p=>bank(p,1)),...river.map(p=>bank(p,-1)).reverse()]};
 const crossings=[
  {kind:'bridge',x:750,y:214,halfWidth:34,halfHeight:16},
  {kind:'ford',x:730,y:318,halfWidth:48,halfHeight:24}
 ];
 const decks=crossings.map(({kind,x,y,halfWidth:w,halfHeight:h})=>
  polygon(kind,[[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]]));
 const features=[...forests,hill,water,...decks,...fences,...rocks];
 // Fixed ground contacts for the landscape in either orientation. Trunks
 // affect individual retainers, never a whole company's path or combat.
 const trees=points([
  [235,180],[268,193],[302,197],[162,201],[198,208],[119,235],[232,235],
  [290,248],[153,251],[179,275],[224,289],[446,188],[488,188],[435,222],
  [509,229],[468,231],[424,256],[487,273],[1264,173],[1228,193],[1162,207],
  [1268,214],[1109,221],[1198,223],[1297,236],[1244,252],[1159,262],[1118,268],
  [1215,278],[870,571],[620,592],[892,598],[616,566],[846,605],[657,572],
  [872,590],[670,58],[749,101]
 ]);

 // All collision regions are convex, including the water strips between two bends.
 // Clip every strip at the decks so an entire segment, not just its endpoints,
 // can be tested without skipping a bank or a fence during a fast movement.
 function zone({kind,points}){
  const x=points.map(p=>p.x),y=points.map(p=>p.y);
  const edges=points.map((a,i)=>{
   const b=points[(i+1)%points.length],nx=b.y-a.y,ny=a.x-b.x;
   return {a,nx,ny,d:nx*a.x+ny*a.y};
  });
  return {kind,edges,x0:Math.min(...x),x1:Math.max(...x),y0:Math.min(...y),y1:Math.max(...y)};
 }
 const blocks=[...rocks,...fences].map(zone),soft=[...decks,...forests,hill].map(zone);
 for(let i=1;i<river.length;i++){
  const a=river[i-1],b=river[i],at=y=>pt(a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y),y);
  const cuts=[a.y,b.y];
  for(const c of crossings)for(const y of [c.y-c.halfHeight,c.y+c.halfHeight])
   if(y>a.y&&y<b.y)cuts.push(y);
  cuts.sort((x,y)=>x-y);
  for(let j=1;j<cuts.length;j++){
   const top=cuts[j-1],bottom=cuts[j];
   const onDeck=y=>crossings.some(c=>Math.abs(y-c.y)<=c.halfHeight);
   if(onDeck((top+bottom)/2))continue;
   const u=at(top+(onDeck(top)?1e-6:0)),v=at(bottom-(onDeck(bottom)?1e-6:0));
   blocks.push(zone({kind:'river',points:[bank(u,-1),bank(u,1),bank(v,1),bank(v,-1)]}));
  }
 }
 // A normal step or crowd correction only reaches nearby obstacles. Index
 // their bounding boxes with a full step of padding. Longer paths below
 // still clip against every obstacle, including bends and narrow crossings.
 const cell=40,columns=Math.ceil(MAXX/cell),stride=13;
 const nearby=(bins,p)=>bins[Math.floor(p.y/cell)*columns+Math.floor(p.x/cell)];
 function index(bins,item,x0,y0,x1,y1,pad){
  for(let y=Math.floor((y0-pad)/cell);y<=Math.floor((y1+pad)/cell);y++)
   for(let x=Math.floor((x0-pad)/cell);x<=Math.floor((x1+pad)/cell);x++)
    (bins[y*columns+x]??=[]).push(item);
 }
 const hardCells=[],softCells=[];
 for(const z of blocks)index(hardCells,z,z.x0,z.y0,z.x1,z.y1,stride);
 for(const z of soft)index(softCells,z,z.x0,z.y0,z.x1,z.y1,0);

 function contains(z,x,y){
  if(x<z.x0||x>z.x1||y<z.y0||y>z.y1)return false;
  for(const e of z.edges)if(x*e.nx+y*e.ny>e.d)return false;
  return true;
 }
 // Return the fraction of the segment lying in the zone, or -1 for a miss.
 function span(z,a,b){
  if(a.x<z.x0&&b.x<z.x0||a.x>z.x1&&b.x>z.x1||
     a.y<z.y0&&b.y<z.y0||a.y>z.y1&&b.y>z.y1)return -1;
  let lo=0,hi=1;
  for(const e of z.edges){
   // Match contains()'s rounding at the bank, even for tiny crowd corrections.
   const u=e.d-(a.x*e.nx+a.y*e.ny),v=e.d-(b.x*e.nx+b.y*e.ny);
   if(u<0){
    if(v<0)return -1;
    lo=Math.max(lo,u/(u-v));
   }else if(v<0)hi=Math.min(hi,u/(u-v));
   if(lo>hi)return -1;
  }
  return hi-lo;
 }
 function clear(a,b){
  const short=Math.abs(a.x-b.x)<=stride&&Math.abs(a.y-b.y)<=stride;
  const list=short?nearby(hardCells,a):blocks;
  if(list)for(const z of list)if(span(z,a,b)>=0)return false;
  return true;
 }
 function passable(p){
  const list=nearby(hardCells,p);
  if(list)for(const z of list)if(contains(z,p.x,p.y))return false;
  return true;
 }
 function kind(p){
  const hard=nearby(hardCells,p),floor=nearby(softCells,p);
  if(hard)for(const z of hard)if(contains(z,p.x,p.y))return z.kind;
  if(floor)for(const z of floor)if(contains(z,p.x,p.y))return z.kind;
  return 'plain';
 }
 function visible(a,b,range=220){
  for(const z of blocks)if(z.kind==='rock'&&span(z,a,b)>=0)return false;
  let cover=0;
  for(const z of soft)if(z.kind==='forest')cover+=Math.max(0,span(z,a,b));
  return !cover||dist(a,b)*(1+1.8*cover)<=range;
 }
 // [foot, mounted]. The same rates are used for movement and least-time paths.
 const rates={plain:[1,1.12],forest:[.70,.46],hill:[.8,.72],ford:[.71,.45],bridge:[.94,.88]};
 function speed(p,mounted=false){return rates[kind(p)]?.[mounted?1:0]||0}
 function snap(p,actor=false){
  const x0=actor?20:72,x1=1500-x0,y0=actor?56:90,y1=actor?612:595;
  const x=clamp(p.x,x0,x1),y=clamp(p.y,y0,y1);
  let best=Infinity,result=pt(x,y);
  if(passable(result))return result;
  // Project onto the nearest free edge. Checking all edges handles bends where
  // two adjoining strips share a horizontal seam inside the river.
  function consider(px,py){
   const q=pt(clamp(px,x0,x1),clamp(py,y0,y1)),d=(q.x-x)**2+(q.y-y)**2;
   if(d<best&&passable(q)){result=q;best=d}
  }
  for(const z of blocks){
   if((x-clamp(x,z.x0,z.x1))**2+(y-clamp(y,z.y0,z.y1))**2>=best)continue;
   for(const {a,nx,ny} of z.edges){
    const len2=nx*nx+ny*ny,t=clamp(((y-a.y)*nx-(x-a.x)*ny)/len2,0,1);
    const eps=.05/Math.sqrt(len2);
    consider(a.x-ny*t+nx*eps,a.y+nx*t+ny*eps);
    if(z.kind==='river'&&nx){
     const offset=Math.sign(nx)*.05;
     consider(a.x+offset,a.y);
     // The top of the playable area cuts a diagonal bank. Clamping a
     // perpendicular projection alone can drop the point back into water.
     if(z.y0<y0&&z.y1>=y0)consider(a.x-ny*(y0-a.y)/nx+offset,y0);
    }
   }
  }
  return result;
 }
 function time(a,b,m){
  if(!clear(a,b))return Infinity;
  const base=1/rates.plain[m];
  let unit=base;
  for(const z of soft){
   const extent=span(z,a,b);
   if(extent>0)unit+=extent*(1/rates[z.kind][m]-base);
  }
  return unit*dist(a,b);
 }

 // There are only a few dozen corners. Precompute their shortest-time paths
 // once for each movement type, then connect arbitrary endpoints at query time.
 const nodes=[];
 for(const poly of [...forests,hill,...fences,...rocks]){
  const p=poly.points;
  const cx=p.reduce((s,a)=>s+a.x,0)/p.length,cy=p.reduce((s,a)=>s+a.y,0)/p.length;
  for(const a of p){
   const x=a.x+Math.sign(a.x-cx)*4,y=a.y+Math.sign(a.y-cy)*4;
   if(y<=595&&passable({x,y}))nodes.push(pt(x,y));
  }
 }
 for(const c of crossings){
  for(const s of [-1,1]){
   nodes.push(pt(c.x+s*c.halfWidth,c.y));
   for(const t of [-1,1])nodes.push(pt(c.x+s*c.halfWidth,c.y+t*(c.halfHeight-3)));
  }
 }
 for(const a of river){
  if(a.y<90||crossings.some(c=>Math.abs(a.y-c.y)<c.halfHeight))continue;
  for(const s of [-1,1])nodes.push(pt(a.x+s*19,a.y+(a===river.at(-1)?4:0)));
 }
 const tables=[],n=nodes.length;
 function table(m){
  const costs=nodes.map(a=>Float64Array.from(nodes,b=>time(a,b,m)));
  const next=nodes.map(()=>Int16Array.from(nodes,(_,j)=>j));
  for(let k=0;k<n;k++)for(let i=0;i<n;i++){
   if(!isFinite(costs[i][k]))continue;
   for(let j=0;j<n;j++){
    const t=costs[i][k]+costs[k][j];
    if(t<costs[i][j]){costs[i][j]=t;next[i][j]=next[i][k]}
   }
  }
  return {costs,next};
 }
 function find(a,b,m){
  let best=time(a,b,m),start=-1,end=-1;
  if(best<=dist(a,b)/rates.plain[m]+1e-5)return [b];
  const {costs,next}=tables[m]??=table(m);
  const tail=Float64Array.from(nodes,p=>time(p,b,m));
  for(let i=0;i<n;i++){
   const cost=time(a,nodes[i],m);
   if(cost>=best)continue;
   for(let j=0;j<n;j++){
    const total=cost+costs[i][j]+tail[j];
    if(total+1e-5<best){best=total;start=i;end=j}
   }
  }
  const path=[];
  if(start!==-1)for(let i=start;;i=next[i][end]){
   const q=nodes[i];
   if(dist(a,q)>1e-6&&dist(q,b)>1e-6)path.push(pt(q.x,q.y));
   if(i===end)break;
  }
  path.push(b);
  return path;
 }
 function route(a,b,mounted=false){return find(a,snap(b),mounted?1:0)}

 // Index a trunk in every cell from which an ordinary movement or crowd
 // correction can reach it. Longer displacements still test the full segment.
 const treeCells=[],radius=rider=>rider?9:6.5;
 for(const t of trees)index(treeCells,t,t.x,t.y,t.x,t.y,radius(true)+stride);
 function trunk(p,rider){
  const list=nearby(treeCells,p);
  if(!list)return null;
  const rr=radius(rider)**2;
  for(const t of list)if((t.x-p.x)**2+(t.y-p.y)**2<rr)return t;
  return null;
 }
 function clearOfTrees(p,rider=false){return !trunk(p,rider)}
 function placeActor(p,rider=false){
  const q=snap(p,true),t=trunk(q,rider);
  if(!t)return q;
  const angle=Math.atan2(q.y-t.y,q.x-t.x),r=radius(rider)+.05;
  // Project outwards, trying adjacent directions at a bank or map edge.
  for(const i of [0,1,-1,2,-2,3,-3,4]){
   const a=angle+i*Math.PI/4;
   const pos=pt(t.x+r*Math.cos(a),t.y+r*Math.sin(a));
   if(pos.y>=56&&pos.y<=612&&passable(pos)&&clearOfTrees(pos,rider))return pos;
  }
  return q;
 }
 function hitTree(a,q){
  const dx=q.x-a.x,dy=q.y-a.y,d2=dx*dx+dy*dy;
  const list=d2>stride*stride?trees:nearby(treeCells,a);
  if(!list||!d2)return null;
  let hit=null,first=Infinity;
  const rr=radius(a.rider)**2;
  for(const t of list){
   const x=t.x-a.x,y=t.y-a.y,f=clamp((x*dx+y*dy)/d2,0,1);
   if(f<first&&(x-f*dx)**2+(y-f*dy)**2<rr){hit=t;first=f}
  }
  return hit;
 }
 function moveActor(a,q){
  if(a.x===q.x&&a.y===q.y||!clear(a,q))return a;
  const t=hitTree(a,q);
  if(!t)return q;
  // Slide around the trunk without increasing step length. Pick a stable
  // side on a head-on approach and check the other side if the bank blocks it.
  const x=a.x-t.x,y=a.y-t.y,dx=q.x-a.x,dy=q.y-a.y;
  const cross=x*dy-y*dx;
  let side=Math.abs(cross)<1e-6?(a.key%2?1:-1):Math.sign(cross);
  // Prefer the open side when approaching a trunk beside a map edge or bank.
  const r=radius(a.rider);
  if(x*dx<0&&t.y-r<=60)side=Math.sign(x);
  if(Math.abs(dx)>Math.abs(dy)&&x*dx<0&&t.y+r>=608)side=-Math.sign(x);
  if(y*dy<0&&!passable(pt(t.x-r-4,t.y)))side=-Math.sign(y);
  const k=Math.min(stride,Math.hypot(dx,dy))/Math.hypot(x,y);
  for(const sign of [side,-side]){
   const pos=pt(a.x-sign*k*y,a.y+sign*k*x);
   if(pos.y>=56&&pos.y<=612&&clear(a,pos)&&!hitTree(a,pos))return pos;
  }
  return a;
 }
 const cache=new WeakMap();
 function step(a,goal,mounted=false){
  if(a===goal)return a;
  if(!clearOfTrees(goal,mounted))goal=placeActor(goal,mounted);
  const last=cache.get(a);
  if(last&&last.mounted===mounted&&dist(last.goal,goal)<16){
   // Keep the current bend while sliding around a trunk. Switching to a
   // distant shortcut every other frame can send the actor back and forth.
   while(last.path.length>1&&dist(a,last.path[0])<10&&clear(a,last.path[1]))last.path.shift();
   const next=last.path[0];
   if(last.path.length>1&&dist(a,next)>1&&clear(a,next))return next;
  }
  if(clear(a,goal))return goal;
  const b=snap(goal,true);
  if(clear(a,b))return b;
  const path=find(a,b,mounted?1:0);
  cache.set(a,{goal:pt(goal.x,goal.y),path,mounted});
  return path[0];
 }
 return {features,river,crossings,kind,passable,clear,visible,speed,snap,route,step,
  trees,placeActor,moveActor,clearOfTrees};
})();
