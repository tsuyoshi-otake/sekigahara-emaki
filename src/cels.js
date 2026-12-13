// Render each pose into a shared scratch surface. Only a tight rectangle
// around the ink is retained. The origin is still the foot of the actor.
function drawCel(c,tile,x,y,w,h){
 const cut=tile.cut;
 if(!cut){c.drawImage(tile,x,y,w,h);return}
 const sx=w/cut.width,sy=h/cut.height;
 c.drawImage(tile,x+cut.x*sx,y+cut.y*sy,tile.width*sx,tile.height*sy)
}

function pigment(art,c,pixel,w,h,opacity){
 c.save();
 c.globalAlpha=opacity;c.globalCompositeOperation='source-atop';
 c.fillStyle=c.createPattern(art.weave[+pixel],'repeat');
 c.fillRect(0,0,w,h);c.restore()
}

function makeCel(art,key,w,h,pixel,small,paint){
 // The inspector shows full-resolution unquantized linework.
 if(art.detail){
  const tile=art.make(w,h),ctx=tile.getContext('2d');
  ctx.save();paint(ctx);ctx.restore();
  pigment(art,ctx,pixel,w,h,1);
  return tile
 }
 // Gold uses known ink bounds and never reads pixels back from the GPU.
 // At overview scale only the atlas resolution changes, not the pose.
 if(!pixel){
  // Wide shots shrink the ordinary actors more than the other artwork.
  // Round the backing rectangle outwards to keep ink at its edges.
  const [x,y,width,height]=goldBounds(key,w,h);
  const rank=/^(foot:|inclined:|rider\/|turned\/)/.test(key);
  const z=!small?1:rank?5/16:.5;
  const tile=art.make(Math.ceil(width*z),Math.ceil(height*z)),ctx=tile.getContext('2d');
  tile.cut={x:x*z,y:y*z,width:w*z,height:h*z};
  ctx.scale(z,z);ctx.translate(-x,-y);
  ctx.save();paint(ctx);ctx.restore();
  pigment(art,ctx,false,w,h,1);
  return tile
 }
 // Silk has a limited palette. Keep the scratch canvases CPU-backed and
 // reuse the existing quantization pass to measure the silhouette.
 if(!art.work||art.work.width<w||art.work.height<h){
  art.work=art.make(Math.max(176,w),Math.max(180,h));
  art.mini=art.make(art.work.width/2,art.work.height/2)
 }
 const g=art.work.getContext('2d',{willReadFrequently:true});
 g.clearRect(0,0,w,h);g.save();paint(g);g.restore();
 const ctx=art.mini.getContext('2d',{willReadFrequently:true});
 ctx.clearRect(0,0,w/2,h/2);
 ctx.drawImage(art.work,0,0,w,h,0,0,w/2,h/2);
 w/=2;h/=2;
 const data=ctx.getImageData(0,0,w,h),rgba=data.data;
 let l=w,r=0,t=h,b=0;
 for(let y=0,i=0;y<h;y++){
  let start=w,end=-1;
  for(let x=0;x<w;x++,i+=4){
   const a=rgba[i+3];
   if(a<42){rgba[i+3]=0;continue}
   const f=a<143?.76:1;
   rgba[i+3]=Math.min(255,2*a);
   for(let j=0;j<3;j++)rgba[i+j]=Math.round(((rgba[i+j]-109)*1.045+109)*f/8)*8
   if(start===w)start=x;
   end=x
  }
  if(end<0)continue;
  l=Math.min(start,l);r=Math.max(end,r);
  if(t===h)t=y;
  b=y
 }
 if(l>r)throw new Error('Blank animation cel');
 // One transparent texel prevents edge streaks from bilinear filtering.
 l=Math.max(0,l-1);r=Math.min(w-1,r+1);
 t=Math.max(0,t-1);b=Math.min(h-1,b+1);
 const tile=art.make(r-l+1,b-t+1),out=tile.getContext('2d');
 tile.cut={x:l,y:t,width:w,height:h};
 out.putImageData(data,-l,-t,l,t,tile.width,tile.height);
 out.translate(-l,-t);pigment(art,out,true,w,h,.52);
 return tile
}

// At overview scale a coat is only a few pixels across. Give each rank one
// consistent livery within its own house. Use a drawing proxy so a zoom
// change cannot modify the soldier, the motion clock or the attack event.
const rankCut={spear:0,sword:1,horse:2,bow:2,gun:1,flag:1,runner:0,drum:2};
function drawCrowdFacing(c,art,a,anim,pixel,dir){
 if(!art.overview||art.detail||a.lord){drawFacing(c,art,a,anim,pixel,dir);return a}
 const i=(a.u.id+rankCut[a.role])%3;
 const actor={u:a.u,role:a.role,i,rider:a.rider,fall:a.fall,wound:a.wound,seed:a.seed,key:a.key,run:a.run};
 let pose=anim;
 // Keep the two clocks independent while reducing the cross-product of
 // stride and gesture frames for tiny figures. Never quantize a release,
 // a pure walk or run, or any frame of the fall itself.
 if(anim.gait){
  const step=(anim.footFrames||8)/4;
  pose={...anim,foot:Math.floor(anim.foot/step)*step};
  if(anim.state==='attack'&&!a.ranged){
   if(!a.rider)pose.variant=i;
   if(anim.frame!==3&&anim.frame!==4)pose.frame=anim.frame&~1
  }else if(anim.state==='react'||anim.state==='retreat'){
   if(anim.state==='retreat')pose.variant=0;
   pose.frame=anim.frame&~1
  }
 }
 actor.renderPose=pose;
 drawFacing(c,art,actor,pose,pixel,dir);
 return actor
}
