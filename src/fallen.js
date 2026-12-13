// Draw the same cel during a fall and after it has settled. Detached parts,
// arrows and the fallen standard belong to the same layer as the figure.
function drawRetainer(c,art,a,anim,pixel,dir,v,time){
 const level=art.injuryLevel;
 const inked=a.fall&&level?{...a,wound:level===2?a.injury||'blood':'blood'}:a;
 if(a.fall){
  // Vary the final line of the body across the ground. Keep the foot
  // pivot, painted shadow and every attachment on the same transform.
  if(anim.state==='fall'){
   const progress=easing((anim.frame-2)/(anim.frames-3));
   const arc=a.bearer?.12:a.rider?.24:.54;
   c.rotate(arc*sn(a.seed*3.4)*progress)
  }
  if(level)drawBloodStain(c,inked,anim);
  drawFallBase(c,art,a,anim,pixel,directionFace(dir),dir)
 }
 const drawn=drawCrowdFacing(c,art,inked,anim,pixel,dir);
 if(level&&a.lastImpact)ImpactInk.draw(c,a,drawn.renderPose||anim,pixel,dir,v,time,level);
 if(level&&a.fall)drawWound(c,drawn,anim,pixel,dir,art)
}

// One transparent impression per battlefield, in map coordinates. New
// arrivals accumulate in landing order. Panning never replays the falls or
// bakes bodies into the paper shared with the next battle.
class FallenLayer{
 draw(c,art,v,s,pixel,bearings){
  if(!s.fallen?.length){this.list=null;this.count=0;return}
  const rotated=!!v.rotated,frame=rotated?portraitFrame:landscapeFrame;
  const z=art.overview?1:2,pad=62;
  const width=((rotated?MAXY:MAXX)+2*pad)*z,height=((rotated?MAXX:MAXY)+2*pad)*z;
  if(!this.image)this.image=art.make(width,height);
  const image=this.image,ctx=image.getContext('2d');
  const mode=[rotated,z,pixel,art.injuryLevel,art.historicFlags].join('/');
  if(this.list!==s.fallen||this.mode!==mode||this.count>s.fallen.length){
   this.list=s.fallen;this.mode=mode;this.count=0;
   if(image.width!==width||image.height!==height){image.width=width;image.height=height}
   else ctx.clearRect(0,0,width,height);
   ctx.imageSmoothingEnabled=!pixel
  }
  // Use the scale of the layer for fine ink. Its coordinates and level
  // of detail stay fixed even as the film camera moves.
  const basis={unit:z,rotated};
  while(this.count<s.fallen.length){
   const a=s.fallen[this.count++];
   const x=rotated?a.y:a.x,y=rotated?a.x:a.y;
   const k=z*a.size*depthScale((y+frame.top)/frame.h);
   const dir=actorBearing(v,a,s.t,bearings);
   ctx.save();ctx.translate((x+pad)*z,(y+pad)*z);ctx.scale(k*directionFace(dir),k);
   drawRetainer(ctx,art,a,Motion.pose(a,s.t),pixel,dir,basis,s.t);
   ctx.restore()
  }
  const origin=v.point({x:0,y:0}),scale=v.unit/z;
  c.save();c.globalAlpha*=.76;
  c.drawImage(image,origin.x-pad*v.unit,origin.y-pad*v.unit,width*scale,height*scale);
  c.restore()
 }
}
