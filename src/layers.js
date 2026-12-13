// Only flat ground can be flattened into one image. Trees, railings and
// reeds still need to interleave with every moving figure by foot position.
class Layers {
 constructor(art){this.art=art}
 ground(c,v,pixel,time,terrain){
  const art=this.art,{width:w,height:h}=c.canvas;
  const previous=this.flat;
  let deck;
  if(previous&&previous.view===v&&previous.terrain===terrain&&previous.pixel===pixel&&previous.w===w&&previous.h===h){
   c.save();c.resetTransform();c.drawImage(previous.image,0,0);c.restore();
   deck=previous.props.slice()
  }else{
   deck=[];
   const image=art.paper(pixel,terrain),paper=paintedBounds(v,image);
   c.drawImage(image,paper.ox,paper.oy,paper.pw,paper.ph);
   if(terrain===Farmland){
    if(!v.rotated)preparedPaper.village(c,art,pixel,v);
    drawLandscape(c,v,art,pixel,null,deck);
   }
   queueBorderTrees(art,pixel,paper,deck);
   // A film camera, wheel gesture or drag can change the projection every
   // frame. Wait for two uses of one view, then snapshot at device resolution.
   if(!v.caption&&this.lastView===v&&w*h<=5000000){
    const image=previous&&previous.w===w&&previous.h===h?previous.image:art.make(w,h);
    image.getContext('2d').drawImage(c.canvas,0,0);
    this.flat={view:v,terrain,pixel,w,h,image,props:deck.slice()}
   }
   this.lastView=v
  }
  if(terrain===Farmland)drawRipples(c,v,time);
  return deck
 }
 vignette(c,w,h,film){
  // The wash has no high-frequency detail. Reuse a small, smooth alpha mask.
  if(this.wash?.w!==w||this.wash.h!==h||this.wash.film!==film){
   const image=this.art.make(Math.ceil(w/4),Math.ceil(h/4)),g=image.getContext('2d');
   g.scale(image.width/w,image.height/h);
   const ramp=g.createRadialGradient(.5*w,.47*h,.16*h,.5*w,.47*h,Math.hypot(w,h)*.55);
   ramp.addColorStop(0,'rgba(90,47,11,0)');ramp.addColorStop(.7,'rgba(61,39,17,.03)');
   ramp.addColorStop(1,film?'rgba(34,24,16,.42)':'rgba(50,35,19,.25)');
   g.fillStyle=ramp;g.fillRect(0,0,w,h);
   this.wash={w,h,film,image}
  }
  c.drawImage(this.wash.image,0,0,w,h)
 }
 // Keep the camps legible in the wide shot. Only first contact and the
 // alliance get a short horizontal inscription in the lower margin.
 report(c,w,h,event){
  const size=clamp(Math.min(h*.032,w*.042),14,32);
  const x=w/2,y=h-size*1.35;
  c.save();c.textAlign='center';c.textBaseline='middle';
  c.font='400 '+size+'px Yuji, Sen, serif';
  c.shadowColor='#f7e0ac';c.shadowBlur=size*.25;
  c.lineJoin='round';c.lineWidth=size*.12;c.strokeStyle='#efd9a8dc';
  const label=event.head+'　'+event.sub;
  c.strokeText(label,x,y);c.fillStyle='#321f15';c.fillText(label,x,y);
  c.restore()
 }
 captions(c,w,h,band,cap,font){
  const size=Math.min(h*.112,w*.09),ratio=c.canvas.width/w;
  const key=[cap.head,cap.sub,size,ratio,font].join('/');
  if(this.type?.key!==key){
   const column=(str,fs)=>{
    const width=fs*1.75,height=fs*(1.08*str.length+.68);
    const tile=this.art.make(Math.ceil(width*ratio),Math.ceil(height*ratio));
    const g=tile.getContext('2d');g.scale(ratio,ratio);
    g.textAlign='center';g.textBaseline='middle';
    g.shadowColor='#1f1916db';g.shadowBlur=size*.15;
    g.fillStyle='#f7f1e4';g.font='400 '+fs+'px '+font;
    g.strokeStyle='#36281e55';g.lineWidth=Math.max(1,fs*.053);g.lineJoin='round';
    for(const [i,l] of [...str].entries()){
     const top=fs*(.88+i*1.08);
     g.strokeText(l,width/2,top);g.fillText(l,width/2,top)
    }
    return (ctx,x,y)=>ctx.drawImage(tile,x-width/2,y-fs*.88,tile.width/ratio,tile.height/ratio)
   };
   this.type={key,head:column(cap.head,size),sub:column(cap.sub,size*.695)}
  }
  c.globalAlpha=cap.alpha;
  this.type.head(c,w-size*1.18,band+size*1.05);
  this.type.sub(c,size*1.13,h-band-size*.9-(cap.sub.length-1)*size*.75)
 }
}
