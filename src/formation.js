// Each actor has a permanent place in the company's footprint. Ranks are
// counted from the fighting edge, files run along that edge.
const figureRatio=.68;
function companySlots(u,random){
 const {list}=u.troops;
 const files=Math.max(3,Math.round(u.width/6));
 const counts={front:0,bow:0,gun:0,flag:0};
 const rows=Math.ceil(list.filter(role=>role==='spear'||role==='sword'||role==='horse').length/files);
 const pitch=(u.depth*1.27-6)/Math.max(1,rows-1);
 const grid=section=>{
  const n=counts[section]++,row=Math.floor(n/files),file=n%files;
  return {row,file,lane:(file-(files-1)*.5+(row%2?.16:-.16))*2*u.width/files}
 };
 const rear=role=>Math.ceil(list.filter(r=>r===role).length/files);
 const rearRows={gun:rear('gun'),bow:rear('bow')};
 return (role,i)=>{
  let depth=0,dy=0,variant=0,file=-1,row=-1;
  switch(role){
   case 'lord':return {depth,dy,variant,file,row,pitch};
   case 'runner':depth=-u.depth*.22;dy=(i===2?-.62:.62)*u.width;break;
   case 'drum':depth=-u.depth*.42;dy=u.width*.34;break;
   case 'flag':{
    const n=counts.flag++;
    depth=u.depth*(-.78+n%4*.35);dy=u.width*[-.22,-.85,.59,0,.81,-.51,.19,.72][n%8];
    variant=n%3===1?2:n%3===2?1:0;
    break
   }
   case 'bow':
   case 'gun':{
    const slot=grid(role);
    depth=-u.depth*((role==='bow'?.71:.39)+slot.row*.25/Math.max(1,rearRows[role]-1));
    dy=slot.lane;
    break
   }
   default:{
    const slot=grid('front');
    file=slot.file;row=slot.row;
    depth=u.depth-6-pitch*row;dy=slot.lane;
    break
   }
  }
  // Seed once per figure. Small differences in stance stay put while
  // marching and are bounded so even the outer files stay in formation.
  depth=clamp(depth+(random()-.5)*Math.min(10,.9*pitch),3-u.depth,u.depth-3);
  dy=clamp(dy+(random()-.5)*9,2-u.width,u.width-2);
  return {depth,dy,variant,file,row,pitch}
 }
}

// Reuse fixed spatial bins for checking pressure on the rear and animating
// nearby blows. This index never supplies a destination or a company target.
class FrontIndex{
 constructor(){
  this.cols=Math.ceil(MAXX/64)+4;
  this.bins=Array.from({length:this.cols*(Math.ceil(MAXY/64)+4)},()=>[]);
 }
 cell(a){return ((a.y>>6)+2)*this.cols+(a.x>>6)+2}
 rebuild(actors){
  for(const bin of this.bins)bin.length=0;
  for(const a of actors)if(a.melee&&!a.flight&&inField(a.u))this.bins[this.cell(a)].push(a)
 }
 nearest(a,terrain,radius,strike=false){
  const c=this.cell(a),n=radius>64?2:1,inc=this.cols;
  let best=radius*radius,result=null;
  for(let line=c-inc*n;line<=c+inc*n;line+=inc)for(let j=line-n;j<=line+n;j++){
   const bin=this.bins[j];
   for(let k=0;k<bin.length;k++){
    const b=bin[k];
    if(b.u.side===a.u.side||b.flight)continue;
    // A flank exposes a side file. Face to face only the two leading
    // rows can exchange blows, even while their replacements close up.
    if(strike&&(b.load>=2||!a.u.contacts.includes(b.u.id)||b.row>0&&b.u.engaged===a.u.id))continue;
    const dx=a.x-b.x,dy=a.y-b.y;
    const d=(dx*dx+dy*dy)*(strike&&a.foe===b?.8:1);
    if(d<best&&terrain.clear(a,b)){result=b;best=d}
   }
  }
  return result
 }
}

// Close holes from the front of each file. Losing someone in another file
// never causes a lateral reshuffle. Only the new row zero can fight.
function dressRanks(group){
 const ranks=[];
 for(const a of group){
  if(!a.melee||a.flight)continue;
  const row=ranks[a.file]||0;
  a.depth=Math.min(a.u.depth-3,a.depth+(a.row-row)*a.pitch);
  a.row=row;
  ranks[a.file]=row+1;
 }
}

// Turn toward a primary flank along the touching edge. Normalized offsets
// preserve the same world-space rectangle even for a north/south contact.
function rankAxis(u,enemy){
 if(!enemy||!u.contact||u.order==='move'||u.via)return 0;
 const x=Math.abs(enemy.x-u.x)-u.depth-enemy.depth;
 const y=Math.abs(enemy.y-u.y)-u.width-enemy.width;
 return y>x?Math.sign(enemy.y-u.y):0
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
