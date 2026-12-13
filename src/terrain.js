// World geometry is shared by movement, sight, path previews and both painting styles.
// The first screen is open ground right up to the painted margin. Only
// the edge of the playable area is shared with the agricultural landscape.
function fieldBounds(p,actor=false){
 const x0=actor?20:72;
 return {x:clamp(p.x,x0,MAXX-x0),y:clamp(p.y,actor?56:90,actor?612:595)}
}
const OpenPlain=Object.freeze({
 kind:()=>'plain',passable:()=>true,clear:()=>true,visible:()=>true,
 speed:(p,mounted=false)=>mounted?1.12:1,
 snap:fieldBounds,route:(a,b)=>[fieldBounds(b)],step:(a,goal)=>goal,
 placeActor:p=>fieldBounds(p,true),clearOfTrees:()=>true,
 moveActor:(a,q)=>a.x===q.x&&a.y===q.y?a:q
});

const Farmland=(()=>{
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
 // A compressed agricultural basin, not a surveyed cadastral map.
 // Each field group has four corners, clockwise from its rear left.
 const fields=[
  [[355,91],[506,50],[559,87],[395,133]],
  [[520,48],[681,25],[699,65],[570,84]],
  [[571,91],[699,71],[765,126],[648,158]],
  [[711,70],[796,55],[864,92],[776,124]],
  [[891,75],[998,50],[1070,88],[970,115]],
  [[548,305],[642,278],[692,349],[602,374]],
  [[650,275],[741,260],[795,328],[700,347]],
  [[753,258],[840,239],[916,303],[805,326]],
  [[816,336],[926,311],[972,343],[878,381]],
  [[249,474],[359,455],[419,508],[313,548]],
  [[321,554],[423,516],[493,567],[357,612]],
  [[426,513],[533,487],[590,527],[501,562]],
  [[1068,494],[1181,464],[1257,520],[1158,560]],
  [[970,493],[1058,495],[1147,563],[1053,581]]
 ].map(plots=>polygon('paddy',plots));
 // Use the same centerlines and offsets for painted edges, movement and routing.
 const road=points([[16,436],[171,428],[286,410],[391,391],[480,413],[570,447],
  [746,447],[887,457],[1004,433],[1110,401],[1260,393],[1390,415],[1516,428]]);
 const stream=points([[65,460],[120,468],[156,473],[181,494],[213,506],[234,532],
  [246,557],[280,577],[290,598],[328,631],[341,680]]);
 function ribbon(kind,path,dx,dy){
  return path.slice(1).map((b,i)=>{
   const a=path[i];
   return polygon(kind,[[a.x-dx,a.y-dy],[b.x-dx,b.y-dy],[b.x+dx,b.y+dy],[a.x+dx,a.y+dy]])
  });
 }
 const lanes=ribbon('road',road,0,11),brook=ribbon('stream',stream,-5,0);
 const features=[...forests,hill,...fields,...lanes,...brook,...fences,...rocks];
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

 // All regions are convex. Test entire segments so that a movement step
 // cannot skip a thin fence, even when both endpoints are clear.
 function zone({kind,points}){
  const x=points.map(p=>p.x),y=points.map(p=>p.y);
  const edges=points.map((a,i)=>{
   const b=points[(i+1)%points.length],nx=b.y-a.y,ny=a.x-b.x;
   return {a,nx,ny,d:nx*a.x+ny*a.y};
  });
  return {kind,edges,x0:Math.min(...x),x1:Math.max(...x),y0:Math.min(...y),y1:Math.max(...y)};
 }
 const blocks=[...rocks,...fences].map(zone);
 const soft=[...forests,hill,...fields,...lanes,...brook].map(zone);
 // A normal step or crowd correction only reaches nearby obstacles. Index
 // their bounding boxes with a full step of padding. Longer paths below
 // still clip against every obstacle, including narrow fences.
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
   // Match contains()'s rounding on a boundary, even for tiny crowd corrections.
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
 const rates={plain:[1,1.12],forest:[.70,.46],hill:[.8,.72],paddy:[.83,.66],road:[1.1,1.22],stream:[.79,.65]};
 function speed(p,mounted=false){return rates[kind(p)]?.[mounted?1:0]||0}
 function snap(p,actor=false){
  const x0=actor?20:72,x1=1500-x0,y0=actor?56:90,y1=actor?612:595;
  const {x,y}=fieldBounds(p,actor);
  let best=Infinity,result=pt(x,y);
  if(passable(result))return result;
  // Project onto the nearest free edge.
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
   }
  }
  return result;
 }
 function time(a,b,m){
  if(!clear(a,b))return Infinity;
  const base=1/rates.plain[m];
  let unit=base;
  for(const z of soft){
   // A segment exactly on the shared seam belongs to only one strip.
   if(z.kind==='road'&&a.x===z.x1&&b.x===z.x1||z.kind==='stream'&&a.y===z.y1&&b.y===z.y1)continue;
   const extent=span(z,a,b);
   if(extent>0)unit+=extent*(1/rates[z.kind][m]-base);
  }
  return unit*dist(a,b);
 }

 // There are only a few dozen corners. Precompute their shortest-time paths
 // once for each movement type, then connect arbitrary endpoints at query time.
 const nodes=[];
 for(const poly of [...forests,hill,...fields,...fences,...rocks]){
  const p=poly.points;
  const cx=p.reduce((s,a)=>s+a.x,0)/p.length,cy=p.reduce((s,a)=>s+a.y,0)/p.length;
  for(const a of p){
   const x=a.x+Math.sign(a.x-cx)*4,y=a.y+Math.sign(a.y-cy)*4;
   if(y>=90&&y<=595&&passable({x,y}))nodes.push(pt(x,y));
  }
 }
 for(const p of road)if(p.x>=72&&p.x<=1428)nodes.push(p);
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
 // A route using the faster road has to reach at least its outer edge.
 // Reflect one endpoint across that edge to bound the detour from below.
 const north=Math.min(...road.map(p=>p.y))-11,south=Math.max(...road.map(p=>p.y))+11;
 function find(a,b,m){
  let best=time(a,b,m),start=-1,end=-1;
  const dy=a.y<north&&b.y<north?2*north-a.y-b.y:
   a.y>south&&b.y>south?a.y+b.y-2*south:a.y-b.y;
  if(best<=dist(a,b)/rates.plain[m]+1e-5&&best<=Math.hypot(a.x-b.x,dy)/rates.road[m]+1e-5)return [b];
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
  // Project outwards, trying adjacent directions at a fence or map edge.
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
  // side on a head-on approach and check the other side if a fence blocks it.
  const x=a.x-t.x,y=a.y-t.y,dx=q.x-a.x,dy=q.y-a.y;
  const cross=x*dy-y*dx;
  let side=Math.abs(cross)<1e-6?(a.key%2?1:-1):Math.sign(cross);
  // Prefer the open side when approaching a trunk beside a map edge or fence.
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
 return {features,road,stream,kind,passable,clear,visible,speed,snap,route,step,
  trees,placeActor,moveActor,clearOfTrees};
})();
