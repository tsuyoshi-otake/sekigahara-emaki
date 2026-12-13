// A hit belongs to the figure, never to the camera or the shared cel atlas.
const ImpactInk=(()=>{
 function record(a,shot,time){
  a.lastImpact={kind:shot.role,time};
  // Keep the first two shafts for the rest of this figure's lifetime.
  // More hits still produce a fresh reaction without displacing either.
  if(shot.role!=='bow'||a.lodged?.length>=2)return;
  // Express the visible shaft in the struck figure's local forward/right
  // axes. No association with a moving shooter survives the impact.
  const dx=shot.x-shot.end.x,dy=shot.y-shot.end.y,d=Math.hypot(dx,dy)||1;
  const toward=a.fighting&&a.foe||a.volley&&a.mark;
  const x=toward?toward.x-a.x:a.gait?a.travelX:a.face;
  const y=toward?toward.y-a.y:a.gait?a.travelY:0;
  const bearing=screenBearing({rotated:false},x,y,a.face<0?6:2)*Math.PI/4;
  const fx=sn(bearing),fy=-cs(bearing);
  const arrows=a.lodged??=[];
  arrows.push({time,forward:(dx*fx+dy*fy)/d,lateral:(dy*fx-dx*fy)/d,
   row:arrows.length?1-arrows[0].row:a.key&1})
 }
 function melee(a,attacker,time){
  const charge=attacker.role==='horse'&&(attacker.key+Math.floor(attacker.charge))%4===0;
  a.lastImpact={kind:attacker.role==='spear'||charge?'thrust':'cut',time}
 }
 // Chest centre in the local coordinates used by drawFacing. Reuse the
 // animated shoulder/hip positions, including the last prone frame.
 function chest(a,m,view){
  const side=view===2;
  if(a.role==='horse'){
   const {id,coat}=riderInk.outfit(a,m.state),p=riderInk.pose(m,id);
   const diag=side?1:view%2?.707:0;
   if(m.state==='fall'){
    const drop=easing((p.q-.12)/.88),roll=easing(p.q),r=-1.5*roll;
    return {x:-diag-9*roll+7*sn(r),y:lerp(-29,-4.3,drop)-1.2*sn(Math.PI*drop)-7*cs(r),down:roll}
   }
   const angle=side?p.lean+(coat-2)*.048+p.pitch:p.lean*diag*.81+(p.v-1)*.025;
   const saddle=-5.6+(side?1.13:1)*p.beat*p.wind;
   return {x:-diag-(side?saddle*sn(p.pitch):0)+7*sn(angle),
    y:-(side?23.7:23.1)-p.lift-4*p.rear+saddle-7*cs(angle),down:0}
  }
  const p=side?Infantry.pose(a.role,m):FootView.setPose(a.role,m,view);
  const x=(p.sx+p.x)*.5,y=(p.sy+p.y)*.5,r=p.bend,q=r/1.45;
  const tx=side?4*r:6*q,ty=(side?-5*r:-(5+Math.abs(p.depth)*1.7)*q)-3*sn(2*r);
  return {x:.9*(tx+x*cs(r)+y*sn(r)),y:.9*(ty-x*sn(r)+y*cs(r)),down:q}
 }
 // Many figures share a cel. Only retain the last projected attachment
 // per figure, so repeated draws don't solve its skeleton again.
 const anchors=new WeakMap();
 function anchor(a,m,dir){
  const view=Math.min(dir,8-dir),old=anchors.get(a);
  if(old&&old.view===view&&old.state===m.state&&old.variant===m.variant&&old.frame===m.frame&&
     old.frames===m.frames&&old.gait===m.gait&&old.foot===m.foot)return old.p;
  const p=chest(a,m,view);
  anchors.set(a,{view,state:m.state,variant:m.variant,frame:m.frame,frames:m.frames,gait:m.gait,foot:m.foot,p});
  return p
 }
 function shaft(c,h,age,dir,rotated,p,pixel,small){
  const down=p.down;
  const side=directionFace(dir),u=sn(dir*Math.PI/4),v=-cs(dir*Math.PI/4);
  const across=rotated?-h.lateral:h.lateral;
  const dx=(u*h.forward-v*across)*side,dy=v*h.forward+u*across;
  const wobble=age<.19?sn(age*89)*(1-age/.19)*1.7:0;
  const x=dx*(h.row?12.7:15.4),y=lerp(dy*4.5-(h.row?4.9:10.2),h.row?-1.4:-5.9,down)+wobble;
  const start=p.y+(h.row?1:-1)*1.65*(1-down);
  if(small){
   c.moveTo(p.x,start);c.lineTo(p.x+x,start+y);
   return
  }
  c.save();c.translate(p.x,start);
  c.rotate(Math.atan2(y,x));
  const n=Math.max(6,Math.hypot(x,y));
  line(c,'#3f3027',pixel?1.32:1.12,0,0,n,0);
  if(!pixel)line(c,'#bc9865',.39,1,-.23,n-3,-.23);
  poly(c,'#514231',n-5,0,n-3.5,-1.32,n,-1.2,n-.67,0,n,1,n-3,1.22);
  poly(c,'#caba95',n-4.4,0,n-3.2,-.97,n-.6,-.89,n-1.2,0,n-.71,.68,n-3,.72);
  c.restore()
 }
 function draw(c,a,m,pixel,dir,v,time,level){
  if(!level||!a.lastImpact)return;
  const {kind,time:at}=a.lastImpact,age=time-at;
  const mark=!a.fall&&age>=0&&age<.48;
  if(!mark&&!a.lodged)return;
  const p=anchor(a,m,dir);
  if(mark){
   c.save();c.translate(p.x,p.y);c.globalAlpha*=1-easing((age-.2)/.28);
   if(kind==='cut')poly(c,'#882d24',-4,-3.6,-.8,-1.5,4.5,3,.5,1.3,-2,-.2);
   else if(kind==='thrust')poly(c,'#802b24',-3,.4,-.5,-1,3,-.2,1.4,.67,-1.4,1.35);
   else oval(c,'#7d2b23',0,0,kind==='gun'?1.8:1.33,1.32);
   if(level===2){
    const t=clamp(age/.32,0,1);
    oval(c,'#9d3e30',-2.4-5*t,-1-5*t+7*t*t,.79,.58);
    oval(c,'#802e29',-1-2*t,1+4*t*t,.54,.81)
   }
   c.restore()
  }
  if(!a.lodged)return;
  // At overview size the feathers occupy less than a pixel. A single
  // brush stroke carries both shafts without extra rotations or fills.
  const small=v.unit*a.size<.9;
  if(small)c.beginPath();
  for(const h of a.lodged)if(time>=h.time)shaft(c,h,time-h.time,dir,v.rotated,p,pixel,small);
  if(small){c.strokeStyle='#453222';c.lineWidth=1.42;c.stroke()}
 }
 return {record,melee,draw}
})();
