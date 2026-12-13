// Directions are numbered clockwise from the top of the screen. The same
// projection is used for turning the actor and for anchoring its effects.
const directionFace=dir=>dir>4?-1:1;
const directionName=['上','右上','右','右下','下','左下','左','左上'];
function screenBearing(v,dx,dy,previous){
 if(!dx&&!dy)return previous??2;
 const x=v.rotated?dy:dx,y=v.rotated?dx:dy;
 const sector=Math.atan2(x,-y)*4/Math.PI;
 // Stay in the same sector near a boundary to avoid flickering as units crowd.
 if(previous!=null&&Math.abs((sector-previous+20)%8-4)<.62)return previous;
 return (Math.round(sector)+8)%8
}
function actorBearing(v,a,t,history){
 let old=history.get(a);
 if(!old||old.rotated!==v.rotated){
  // A change of projection exchanges the axes of a grounded figure.
  const dir=old&&a.fall?(14-old.dir)%8:screenBearing(v,a.face,0);
  old={dir,rotated:v.rotated};
  history.set(a,old)
 }
 if(a.fall)return old.dir;
 if(a.volley&&!a.volley.cancelled&&a.mark&&t-a.volley.start<.8){
  old.pending=null;
  const base=a.fired&&a.release||a;
  old.dir=screenBearing(v,a.mark.x-base.x,a.mark.y-base.y,a.fired?undefined:old.dir)
 }else{
  // Require a sustained change before turning. Use simulation time so that
  // a second draw of the same tick cannot confirm a transient direction.
  let dir=old.dir;
  if(a.fighting&&a.foe)dir=screenBearing(v,a.foe.x-a.x,a.foe.y-a.y,old.dir);
  else if(a.gait&&a.pace>5&&!a.shock)dir=screenBearing(v,a.travelX,a.travelY,old.dir);
  if(dir!==old.pending){old.pending=dir;old.since=t}
  if(t-old.since>=.06)old.dir=dir
 }
 return old.dir
}
function drawFacing(c,art,a,m,pixel,dir){
 if(dir===2||dir===6){
  if(a.rider)drawRider(c,art,a,m,pixel);
  else drawInfantry(c,art,a,m,pixel)
 }else if(a.rider)drawMountedView(c,art,a,m,pixel,dir);
 else drawFootView(c,art,a,m,pixel,dir)
}
function effectOrigin(role,variant,dir){
 return dir===2||dir===6?infantryEffectOrigin(role,variant):footViewOrigin(role,variant,dir)
}

// Cubic screen-space animation. Its first tangent comes from the release cel.
// The last tangent suggests descent, with neither a kink nor a jump at t=0.
function arrowPath(t,x,y,angle,k){
 const d=Math.hypot(x,y),reach=Math.min(92*k,d*.42);
 const ax=reach*cs(angle),ay=reach*sn(angle);
 const bx=x*.7,by=y*.7-Math.min(64*k,d*.35);
 const f=1-t;
 return {
  x:t*(3*f*f*ax+3*f*t*bx+t*t*x),
  y:t*(3*f*f*ay+3*f*t*by+t*t*y),
  angle:t===0?angle:Math.atan2(f*f*ay+2*f*t*(by-ay)+t*t*(y-by),
                                 f*f*ax+2*f*t*(bx-ax)+t*t*(x-bx))
 }
}
