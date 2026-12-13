// The sector is a hard limit until the original opponents leave the field.
// Look for *reachable edges*, not just an unoccupied square near the enemy.
const Maneuver=(()=>{
 // Honda, Hosokawa, Tanaka and Terazawa start looking for a place
 // alongside an ally before they run into its rear rank.
 const relief=new Set([4,11,13,18]);
 const limits=[[90,229],[230,449],[450,595]];
 function reset(u){
  u.approach=null;u.blockedAt=null;u.replanAt=0;u.maneuverName=''
 }
 function search(b,u,v){
  const bounds=u.flanking?null:limits[u.sector];
  const dx=u.depth+v.depth+7,dy=u.width+v.width+6;
  const ahead=Math.sign(u.x-v.x)||u.side;
  const near=Math.sign(u.y-v.y)||u.side;
  const goals=[];
  function add(x,y,side){
   if(bounds&&(y<bounds[0]||y>bounds[1]))return;
   if(x<72||x>MAXX-72||y<90||y>595)return;
   // Two relief columns must not reserve the same post.
   for(const w of b.units){
    if(!w.hp||w===u)continue;
    const p=w.side===u.side&&w.approach?w.approach.end:w;
    if(Math.abs(p.x-x)<w.depth+u.depth+5&&Math.abs(p.y-y)<w.width+u.width+4)return
   }
   const point={x,y};
   if(!b.terrain.clear(point,v))return;
   goals.push({point,side,score:dist(u,point)-(side&&v.contact?100:0)})
  }
  for(const s of [near,-near]){
   for(const offset of [0,.52,-.52])add(v.x+ahead*v.depth*offset,v.y+s*dy,true);
   add(v.x+ahead*dx,v.y+s*(v.width+u.width-21),false)
  }
  add(v.x+ahead*dx,v.y,false);
  goals.sort((a,b)=>a.score-b.score);
  for(const g of goals){
   const path=detour.route(b,u,g.point,bounds);
   if(!path)continue;
   let length=0,p=u;
   for(const q of path){length+=dist(p,q);p=q}
   if(length>dist(u,v)+240)continue;
   return {target:v.id,x:v.x,y:v.y,path,end:g.point,side:g.side}
  }
  return null
 }
 function next(b,u,v,target){
  let plan=u.approach;
  if(plan&&(plan.target!==v.id||dist(plan,v)>26)){
   plan=u.approach=null;u.replanAt=0
  }
  const held=u.blockedAt!=null&&b.t-u.blockedAt>.8;
  if(!plan&&b.t>=u.replanAt&&
     (held||u.flanking||v.contact&&relief.has(u.id)&&dist(u,v)<330)){
   plan=u.approach=search(b,u,v);
   u.replanAt=b.t+3.5+.13*(u.id%9);
  }
  if(plan){
   while(plan.path.length&&dist(u,plan.path[0])<1)plan.path.shift();
   if(plan.path.length){
    u.maneuverName=plan.side?'側面へ迂回':'援護に移動';
    return plan.path[0]
   }
   u.approach=null
  }
  if(held)u.maneuverName='後詰め';
  else if(u.flanking)u.maneuverName='援護に移動';
  return target
 }
 function record(b,u,stopped){
  if(!stopped){u.blockedAt=null;return}
  u.blockedAt??=b.t;
  if(u.approach&&b.t-u.blockedAt>.65){
   u.approach=null;u.replanAt=b.t+.2
  }
 }
 return {limits,reset,next,record}
})();
