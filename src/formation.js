// A company is a set of files, not five copies of the same figure.
// Keep the officer and messengers unique, distribute banners across the ranks,
// and leave a gap between the rear ranks and the front line.
const figureRatio=.76;
function companySlots(u,random){
 const list=u.troops.list;
 const files=list.length>=170?13:11;
 const counts={front:0,bow:0,gun:0,flag:0};
 const rows=Math.ceil(list.filter(role=>role==='spear'||role==='sword'||role==='horse').length/files);
 const offset=clamp(u.y,128,540)-u.y;
 const grid=(section,width,pitch)=>{
  const index=counts[section]++,row=Math.floor(index/width);
  const file=(index%width*5)%width;
  return {row,lane:(file-(width-1)*.5+(row%2)*.4)*pitch}
 };
 return (role,i)=>{
  let depth=0,dy=0,variant=0;
  switch(role){
   case 'lord':return {depth,dy,variant};
   case 'runner':depth=-12;dy=i===2?-35:35;break;
   case 'drum':depth=-46;dy=30;break;
   case 'flag':{
    const n=counts.flag++;
    depth=-102+n%4*46;dy=[-15,-69,39,0,64,-40,12,59,-71,30,-45,4][n%12];
    variant=n%3===1?2:n%3===2?1:0;
    break
   }
   case 'bow':
   case 'gun':{
    const {row,lane}=grid(role,files,12);
    depth=(role==='bow'?-99:-53)-row*14;dy=lane;
    break
   }
   default:{
    const {row,lane}=grid('front',files,13.4);
    depth=98-130*row/Math.max(1,rows-1);
    dy=lane;
    break
   }
  }
  return {depth:depth+(random()-.5)*9,dy:dy+offset+(random()-.5)*7,variant}
 }
}

// Reuse fixed spatial bins. The short-range query for a break in the line
// runs again just before an archer or gunner commits to a firing animation.
class FrontIndex{
 constructor(){
  this.cols=Math.ceil(MAXX/64)+4;
  this.bins=Array.from({length:this.cols*(Math.ceil(MAXY/64)+4)},()=>[]);
 }
 cell(a){return ((a.y>>6)+2)*this.cols+(a.x>>6)+2}
 rebuild(actors){
  for(const bin of this.bins)bin.length=0;
  for(const a of actors)if(a.melee&&!a.flight&&a.u.side)this.bins[this.cell(a)].push(a)
 }
 nearest(a,terrain,radius,engaged){
  const c=this.cell(a),n=radius>64?2:1,inc=this.cols;
  let best=radius*radius,result=null;
  for(let line=c-inc*n;line<=c+inc*n;line+=inc)for(let j=line-n;j<=line+n;j++){
   const bin=this.bins[j];
   for(let k=0;k<bin.length;k++){
    const b=bin[k];
    if(b.u.side===a.u.side||b.flight)continue;
    if(engaged!==undefined&&(b.load>=2||b.u.id!==engaged&&b.u.engaged!==a.u.id))continue;
    const dx=a.x-b.x,dy=a.y-b.y;
    let d=dx*dx+dy*dy;
    if(engaged!==undefined){
     if(d>best&&a.foe!==b)continue;
     d=(d+dy*dy)*(a.foe===b?.36:1)
    }
    if(d<best&&terrain.clear(a,b)){result=b;best=d}
   }
  }
  return result
 }
}

// Ease the files back as two companies approach. Without this offset, the
// leading rows would already have marched through one another at contact.
function dressRanks(scene,u,dt){
 const f=scene.fronts[u.id],remaining=scene.remaining[u.id];
 let gap=244;
 if(u.side&&remaining&&u.order!=='move'&&!u.via){
  for(const other of scene.b.units){
   if(!other.hp||other.side!==-u.side)continue;
   const d=dist(u,other);
   if(d<gap&&scene.b.terrain.clear(u,other))gap=d
  }
 }
 const press=clamp(110-gap*.5,0,78);
 const portion=remaining/scene.units[u.id].length;
 f.press=lerp(f.press||0,press,1-Math.exp(-dt*5));
 f.depth=clamp(portion*1.4,.34,1);
 f.frontLine=98-(33+62*(1-portion));
}

// Different files participate on successive beats. A disturbed rank is
// free to move, including during the company's wind-up and recovery.
function firingRank(scene,v,u){
 const actors=scene.units[u.id].filter(a=>a.role===v.role&&!a.flight);
 const mark=new Set();
 const index=Math.floor(v.start*7)+u.id;
 for(let i=0;i<actors.length;i++){
  const a=actors[(i+index)%actors.length];
  const nearby=scene.frontIndex.nearest(a,scene.b.terrain,45);
  if(nearby){a.threat=nearby;continue}
  mark.add(a);
  if(actors.length>5&&mark.size>=Math.min(9,Math.ceil(actors.length*.38)))break
 }
 return mark
}
