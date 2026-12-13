// Uniform cover for the original paintings. The entire battle stays in
// view even if decorative edges of the paper lie outside the viewport.
function paintedBounds(v,paper){
 const scale=Math.max(v.pw/paper.width,v.ph/paper.height);
 const pw=paper.width*scale,ph=paper.height*scale;
 const ox=v.ox+(v.pw-pw)*(v.rotated?.85:.5),oy=v.oy+(v.ph-ph)*.5;
 return {w:v.w,h:v.h,pw,ph,ox,oy}
}
// The trees in the original paintings are already on the ground layer. Paint
// their silhouettes a second time at trunk depth so people can pass behind.
// Coordinates are in the source artwork, independent of the map's orientation.
// Each group has an origin followed by [root X, root Y, ...outline pairs].
const queueBorderTrees=(()=>{
 const silk=[
  [0,0,
   [94,136,39,77,68,57,109,76,123,65,170,72,172,93,141,96,194,108,199,129,172,132,134,117,95,138,76,129],
   [198,198,157,179,165,143,212,131,250,133,263,171,213,164,249,191,239,206,201,197,186,181],
   [41,239,0,193,42,181,10,188,16,163,54,156,95,177,79,194,124,204,144,241,130,244,67,220,54,217,78,238,10,243,0,232]],
  [1480,146,[79,75,0,42,58,34,82,24,115,35,111,52,152,57,150,78,108,77,81,73,53,79,30,64,0,55]],
  [0,350,[36,63,0,12,24,23,44,20,82,29,93,49,83,65,38,60,0,53]],
  [0,555,
   [26,145,0,85,22,88,48,103,43,114,72,125,89,118,126,139,122,153,66,146,0,143],
   [50,269,0,235,63,209,105,232,93,246,66,241,75,263,47,272,0,253],
   [172,274,88,233,136,228,131,214,157,205,207,231,203,246,169,238,188,253,231,253,255,280,175,273,137,267],
   [285,266,235,247,263,235,287,245,298,253,312,249,332,265,300,269,262,264],
   [31,295,0,248,42,235,64,253,55,267,85,270,71,293,0,300]],
  [1239,465,
   [99,364,0,311,53,300,68,313,72,304,105,300,116,285,142,292,167,313,154,330,134,325,151,350,116,342,104,352,100,377,89,365,76,356,42,375,35,364,24,369,24,355,46,345,36,337,0,349],
   [299,291,216,271,240,237,266,245,282,245,262,228,283,214,311,226,313,246,351,236,367,259,329,267,348,282,317,282,300,293,267,300,243,313,218,292,239,275,274,268],
   [580,258,524,209,555,186,578,174,600,188,600,254,582,241,573,258,562,239,540,242,545,224,564,226,550,210],
   [597,198,502,92,527,75,559,61,600,72,600,110,563,98,543,106,594,116,600,149,586,152,600,176,600,199,582,172,564,154,550,135,515,128,483,128,476,107],
   [577,328,285,230,313,208,335,200,377,170,457,181,481,205,495,209,480,184,490,168,507,164,480,151,404,160,409,138,451,112,510,119,554,138,555,150,571,135,580,149,556,177,518,185,515,200,529,218,544,235,580,247,600,279,600,329,562,336,538,315,540,286,528,276,495,250,461,240,446,256,425,258,416,246,417,237,385,228,338,244,300,237],
   [485,359,429,339,467,316,482,316,467,301,484,282,538,269,549,294,525,323,511,349,477,363,464,354,440,352]]
 ];
 const field=[
  [0,150,
   [0,123,0,47,28,33,61,37,79,56,61,64,114,76,131,104,112,103,82,90,103,106,103,117,60,105,39,111,37,96,67,86,42,80,27,101,11,107,0,126],
   [0,274,0,161,22,158,73,165,76,187,90,207,123,213,134,233,109,243,74,223,29,218,18,231,22,251,0,274,0,253,5,221,11,217,0,214]],
  [0,482,
   [69,179,34,142,70,116,106,110,140,126,136,139,94,131,99,142,129,164,90,168,69,181,61,171,76,157,36,157],
   [16,184,0,72,47,65,64,75,96,68,104,66,98,58,60,59,65,40,114,24,155,34,161,51,135,51,189,63,183,79,128,70,119,64,106,80,94,82,76,85,86,85,91,99,64,98,62,112,39,134,35,167,22,183,7,189,20,158,15,137,0,138]],
  [290,620,
   [45,124,12,58,50,52,77,34,110,43,130,79,109,83,76,71,82,92,59,114,55,122,25,129,43,110,28,87,3,86],
   [126,149,95,91,123,80,150,82,150,71,177,62,212,68,225,88,193,90,178,86,195,101,225,103,265,125,253,137,187,118,159,127,135,148,114,151,135,133,147,122,118,114,131,101,97,102]],
  [1402,462,
   [547,223,386,89,400,71,444,54,467,57,470,49,448,56,445,43,472,30,509,34,528,48,517,57,498,55,506,69,514,71,540,58,560,60,560,219,531,228,536,187,514,189,522,168,544,166,548,144,541,131,506,147,480,149,479,137,448,141,441,133,455,116,488,109,527,115,529,104,489,109,488,95,512,83,478,74,450,80,430,79,408,95,387,98],
   [314,292,130,294,151,270,189,264,217,250,184,258,184,242,211,223,243,217,274,232,294,224,312,234,325,218,309,221,308,209,272,218,278,201,311,185,349,190,355,208,341,215,335,226,347,278,336,278,332,291,310,291,285,301,276,299,303,268,318,239,282,246,235,261,233,251,199,269,211,284,167,292,137,303],
   [381,285,339,205,359,181,393,176,372,175,374,160,401,152,438,156,442,167,461,161,489,169,504,187,487,194,442,181,419,183,423,198,446,193,467,189,502,209,505,225,481,223,433,211,428,232,398,261,396,283,363,293,378,266,341,264,342,248,369,232,402,226,412,220,405,203,397,199,390,196,363,207,348,211]]
 ];
 const cache=new WeakMap();
 function cut(art,img,pixel){
  const pieces=[];
  let canRead=true;
  for(const [ox,oy,...group] of (pixel?silk:field)){
   for(const [x,y,...points] of group){
    const xs=[],ys=[];
    for(let i=0;i<points.length;i+=2){xs.push(points[i]);ys.push(points[i+1])}
    const l=Math.min(...xs),t=Math.min(...ys),w=Math.max(...xs)-l,h=Math.max(...ys)-t;
    const tile=art.make(w,h),c=tile.getContext('2d');
    c.save();c.beginPath();
    for(let i=0;i<xs.length;i++)c.lineTo(xs[i]-l,ys[i]-t);
    c.closePath();c.clip();
    c.drawImage(img,ox+l,oy+t,w,h,0,0,w,h);
    c.restore();
    // Open the spaces between needles and branches. The silk ground is
    // brighter in green than the maple leaves, the gold in red than the pines.
    // The traced shapes alone work when a local file prevents pixel access.
    if(canRead){
     try{
      const bits=c.getImageData(0,0,w,h),data=bits.data;
      for(let i=0;i<data.length;i+=4){
       const amount=pixel?Math.max((152-data[i+1])/46,(data[i]-data[i+1]-53)/26):(232-data[i])/34;
       data[i+3]*=Math.max(0,Math.min(1,amount))
      }
      c.putImageData(bits,0,0)
     }catch(error){
      if(error.name!=='SecurityError')throw error;
      canRead=false
     }
    }
    // Reuse the prepared pigments without changing the original opacity mask.
    c.globalCompositeOperation='source-in';
    c.drawImage(art.paper(pixel),ox+l,oy+t,w,h,0,0,w,h);
    pieces.push({tile,x:ox+x,y:oy+y,l:ox+l,t:oy+t,opacity:canRead ? .85 : .68})
   }
  }
  cache.set(img,pieces);
  return pieces
 }
 return function queueBorderTrees(art,pixel,v,deck){
  const img=pixel?art.img.silk:art.img.field;
  const sx=v.pw/img.width,sy=v.ph/img.height;
  for(const {tile,x,y,l,t,opacity} of cache.get(img)||cut(art,img,pixel)){
   const left=v.ox+l*sx,top=v.oy+t*sy,w=tile.width*sx,h=tile.height*sy;
   if(left+w<=0||top+h<=0||left>=v.w||top>=v.h)continue;
   const p={x:v.ox+x*sx,y:v.oy+y*sy};
   deck.push({p,kind:'grove',scenery:c=>{
    c.save();
    c.imageSmoothingEnabled=true;
    c.globalAlpha*=opacity;
    c.drawImage(tile,left,top,w,h);
    c.restore()
   }})
  }
 }
})();
