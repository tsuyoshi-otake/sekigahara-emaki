// Screen-gold clouds in the same 1500 x 716 painting coordinates as the
// hills. The depth column lets front ranks cover a cloud over a rear camp.
const mistBands=[
// image, center x and y, width and height, order, drift, opacity, reverse
 [2,97,51,569,115,0,7,.94,1],[0,372,92,457,84,0,6,.9,-1],[1,558,68,305,47,0,6,.86,1],
 [1,1096,101,463,93,0,8,.91,1],[2,1416,92,507,128,0,6,.98,-1],
 [1,59,265,410,86,301,12,.94,1],[0,251,274,273,51,301,12,.95,-1],
 [2,1501,348,453,81,385,-9,.98,1],[1,1385,387,259,43,393,-10,.88,-1],
 [0,386,596,278,59,604,10,.87,1],[2,57,501,275,63,516,12,.89,1],
 [1,1433,516,315,65,530,-14,.92,-1],
 [2,-54,650,588,135,999,-15,1,1],[0,203,697,840,188,999,-18,1,-1],[1,528,675,596,112,999,-15,1,1],
 [2,777,726,737,138,999,-12,1,-1],[2,1228,674,813,201,999,18,1,1],[0,1486,621,466,130,999,19,.98,-1]
];
function queueMist(batches,v,images,t){
 if(!images.mistnorth)return;
 const sky=[images.mistnorth,images.mistbanks,images.mistfront];
 const {w,h}=v;
 // Keep close-ups of a commander readable as the camera zooms in.
 const intensity=v.overview?1:clamp(1.45-.36*v.unit,0,1);
 if(!intensity)return;
 // Portrait redistributes the ranks vertically. Keep the long wisps near
 // the edges and leave the middle of the field open.
 const sx=v.pw/1500,sy=v.ph/716;
 for(const [id,x,y,width,height,depth,drift,alpha,flip] of mistBands){
  if(v.rotated&&depth>0&&depth<999)continue;
  const fx=v.ox+sx*(x+Math.sin(t*.118+depth*.005)*drift);
  const shape=sky[id],ratio=shape.width/shape.height;
  const cloudW=Math.min(width,height*ratio)*Math.min(sx,sy),cloudH=cloudW/ratio;
  const fy=v.oy+(v.rotated?(depth===0?y*sx:v.ph+(y-716)*sx):sy*y);
  if(fx+cloudW*.5<0||fx-cloudW*.5>w||fy+cloudH*.5<0||fy-cloudH*.5>h)continue;
  batches.push({p:{y:v.oy+sy*depth},kind:'kasumi',scenery:c=>{
   c.save();c.globalAlpha=intensity*alpha;c.translate(fx,fy);c.scale(flip,1);
   c.drawImage(shape,-cloudW*.5,-cloudH*.5,cloudW,cloudH);c.restore()
  }})
 }
}
