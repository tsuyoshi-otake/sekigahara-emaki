// The foothills occupy the top of both paintings, above the passable plain.
// These houses stand beyond the map. No building is baked into a unit's path.
const preparedPaper=(()=>{
 const sheets=new WeakMap(),fields=new WeakMap();
 // Successive washes of verdigris, ink and ochre recede into unpainted
 // paper. Only the northern skyline sits beyond the actors' depth range.
 function hillside(c,pixel){
  const r=seeded(1745);
  function ridge(x,y,w,h,dark){
   function edge(u){
    const top=sn(Math.PI*u);
    return y-top*(h+4*sn(21*u)+2.3*sn(33*u)+1.7*sn(u*54))
   }
   c.save();
   const ink=c.createLinearGradient(0,y-h,0,y+9);
   ink.addColorStop(0,dark?'#3c503fe0':'#5d675faf');
   ink.addColorStop(.42,dark?'#586a45bb':'#8a836780');
   ink.addColorStop(.72,dark?'#90825394':'#b597656b');
   ink.addColorStop(1,'#c5a56a00');
   c.beginPath();
   for(let i=0;i<=w;i++)c.lineTo(x+i,edge(i/w)+r()*1.9);
   c.lineTo(x+w,y+13);c.lineTo(x,y+13);c.closePath();
   c.fillStyle=ink;c.fill();c.clip();
   for(let i=0;i<w*6;i++){
    const u=r(),v=r(),px=x+u*w,py=edge(u)+v*v*h;
    c.fillStyle=i%3?'#39362833':'#e7c18161';
    c.fillRect(px,py,.52+r()*1.56,.5+r());
    if(i%17===0)line(c,'#4d432438',.6,px,py,px+4,py+5,px+10,py+8)
   }
   c.restore();
   if(!dark)return;
   for(let i=0;i<w/4;i++){
    const u=.04+r()*.92;
    if(sn(u*53)<-.18)continue;
    const xx=x+u*w,yy=edge(u)+3.5+r()*5;
    const high=4+r()*9;
    line(c,'#393126bd',.65,xx,yy,xx-.7,yy-high);
    for(let j=0;j<4;j++){
     const dx=r()*8-4;
     oval(c,j===1?'#767844b8':'#354132cd',xx+dx,yy-high+Math.abs(dx)*.64,1.4+r()*3,.5+r()*1.6)
    }
   }
  }
  ridge(511,99,374,55,false);
  ridge(730,97,309,60,false);
  ridge(309,138,316,41,true);
  ridge(667,125,318,52,true);
  ridge(959,121,233,54,true);
  // Distant cypresses and an ochre bank anchor the cluster of roofs.
  for(let i=0;i<34;i++){
   const x=775+r()*239,y=88+r()*18,h=8+r()*29;
   line(c,'#49422e',.87,x,y,x+.8,y-h);
   for(let j=1;j<12;j++){
    const t=j/12,dx=h*t*(.1+r()*.14),ty=y-h*(1.08-t*.86);
    poly(c,i%4?'#263b30af':'#4b5637ca',x,ty-6,x-dx,ty+1,x+.8,ty,x+dx,ty+1);
    line(c,'#a6a061a6',.65,x-dx,ty+.3,x-.3,ty-3)
   }
  }
 }
 function hamlet(c,pixel){
  const r=seeded(1142),reed=pixel?'#907654':'#a48251';
  const post='#544232',deep='#372f29',glint='#c3ac82';
  function thatch(x,y,n,size){
   c.save();c.translate(x,y);c.scale(size,size);
   const w=n*13;
   // Long side recedes uphill. The exposed gable faces the viewer.
   c.transform(1,-.38,0,1,0,0);
   poly(c,'#392c216b',-2,-3,w+5,-5,w+7,2,-4,3);
   poly(c,'#554a40',0,0,w,0,w,-21,0,-21);
   for(let i=0;i<n;i++){
    const u=i*13;
    c.fillStyle=i%3===1?'#393532':'#6d5e4a';c.fillRect(u,-17,13,15);
    if(i%3===1){
     for(let j=1;j<6;j++)line(c,'#93734c',.6,u+j*2,-16,u+j*2,-10)
    }else{
     for(let j=1;j<6;j++)line(c,'#392e273f',.62,u,-17+j*2.6,u+13,-17+j*2.6)
    }
    line(c,post,1.7,u,-19,u,1);line(c,glint,.47,u+.54,-19,u+.54,.3)
   }
   line(c,deep,1.7,-1,-2,w+1,-2);line(c,glint,.6,-1,-3,w+1,-3);
   line(c,post,1.5,w,-19,w,0);line(c,glint,.6,w+.15,-19,w+.15,0);
   for(let i=0;i<3;i++)line(c,deep,1,0,-17-i,w+1,-17-i);
   poly(c,'#4e3d2b',-17,-42,w-17,-42,w+4,-18,-3,-17);
   poly(c,reed,-17,-42,w-17,-42,w+4,-20,-3,-19);
   for(let i=0;i<w+1;i+=.65){
    const t=r()*15;
    line(c,r()>.46?'#49352273':'#f1d99087',.46+r()*.5,i-17+t*.77,-42+t,i-1+r()*3,-21+r()*2)
   }
   for(let i=0;i<w;i+=10)line(c,'#46342199',.85,i-17,-42,i-.3,-19);
   for(let j=0;j<3;j++)line(c,'#7453329e',.9,-13+4*j,-37+j*6,w-13+4*j,-37+j*6);
   line(c,deep,2.6,-19,-42,w-15,-42);line(c,glint,.95,-19,-43,w-15,-43);
   c.transform(1,.38,0,1,0,0);
   poly(c,'#44372e',-28,-7,-28,-24,-15,-35,0,-17,0,0);
   line(c,deep,2,-30,-23,-16,-36,2,-18);line(c,glint,1,-30,-24,-16,-37,2,-19);
   line(c,'#ad8d5c',1.15,-28,-23,0,-17,0,0);
   line(c,post,1.3,-26,-22,-26,-6);line(c,'#998267',.77,-27,-22,-27,-6);
   poly(c,'#2b2624',-20,-18,-9,-15,-9,-2,-20,-5);
   line(c,'#937c58',1,-20,-5,-20,-18,-9,-15,-9,-2);
   line(c,'#b79a67',1,-16,-34,-16,-21);line(c,'#a59267',.65,-23,-25,-7,-22);
   c.restore()
  }
  function verge(x,y,n){
   for(let i=0;i<n;i++){
    const o=x+r()*58,p=y-(o-x)*.22+r()*4,h=2+r()*7;
    line(c,i%4?'#43462dbf':'#242619a1',.8,o,p,o+h*.3,p-h);
    if(i%3===0)line(c,i%2?'#ece0c5':'#30291d',1,o+h*.3,p-h,o+h*.3+2,p-h-1)
   }
  }
  c.save();c.translate(825,111);c.lineJoin='round';
  oval(c,'#6655322a',73,-18,139,21);
  verge(73,-21,130);
  c.save();c.globalAlpha=.84;
  thatch(-18,-16,3,.58);thatch(15,-26,4,.52);thatch(74,-31,3,.47);
  c.restore();thatch(121,-15,5,.76);
  thatch(76,-12,3,.68);thatch(27,0,4,.86);
  verge(-34,4,128);verge(110,-2,90);verge(142,-11,150);
  // A low woven fence opens on to the lane.
  for(let [x,y] of [[59,3],[110,-8]]){
   for(let i=0;i<7;i++)line(c,i%2?'#765c3d':'#ad8b5c',1.1,x,y-i,x+32,y-i-7);
   for(let i=0;i<5;i++)line(c,post,1.1,x+i*8,y-1.75*i,x+i*8,y-1.75*i-9)
  }
  c.restore()
 }
 // Broken gold dust follows an irregular edge, with islands of exposed silk.
 function mist(c,x,y,scale,dir){
  c.save();c.translate(x,y);c.scale(dir*scale,scale);
  const r=seeded(944+x);
  c.beginPath();
  function lobe(x,y,w,h){
   c.moveTo(x+w,y);
   for(let i=0;i<=80;i++){
    const a=i*TAU/80;
    c.lineTo(x+w*cs(a)+r()*1.6,y+h*sn(a)+r()*2)
   }
   c.closePath()
  }
  for(let [x,y,w,h] of [[0,0,142,27],[115,5,61,14],[164,-3,58,9],[180,14,44,6],
      [74,20,42,11],[223,-1,16,5],[247,-3,4,2],[155,25,8,2],[-58,24,92,10]]){
   lobe(x,y,w,h);
   for(let j=0;j<w/6;j++)lobe(x+(r()-.5)*w*1.8,y+(j%2?1:-1)*h*.71,6+r()*17,1+r()*h*.49)
  }
  c.clip();
  const grad=c.createLinearGradient(0,-30,0,27);
  grad.addColorStop(0,'#c69858be');grad.addColorStop(.55,'#b4824aca');grad.addColorStop(1,'#916137b8');
  c.fillStyle=grad;c.fillRect(-175,-50,438,102);
  for(let i=0;i<3400;i++){
   c.fillStyle=i%3?'#5c382544':'#f2d58465';
   c.fillRect(r()*423-170,r()*71-35,.35+r()*.76,.6+r())
  }
  c.restore()
 }
 function ground(art,pixel,terrain){
  const source=pixel?art.img.silk:art.img.field;
  const decorated=!pixel&&terrain===Farmland;
  const cache=decorated?fields:sheets;
  if(cache.has(source))return cache.get(source);
  const {width:w,height:h}=source;
  const tile=art.make(w,h),c=tile.getContext('2d');
  c.drawImage(source,0,0);
  c.globalCompositeOperation='saturation';
  c.fillStyle=pixel?'#80808055':'#8080808a';
  c.fillRect(0,0,w,h);
  c.globalCompositeOperation='source-over';
  c.fillStyle=pixel?'#687b7220':'#d9c5a528';
  c.fillRect(0,0,w,h);
  c.scale(w/1500,h/716);
  if(decorated){
   mist(c,134,15,1.18,1);mist(c,1210,62,1.07,-1);
   mist(c,264,702,1.25,1);mist(c,1099,687,.92,-1)
  }
  cache.set(source,tile);
  return tile
 }
 // Portrait changes the direction of travel. The village belongs only on
 // the distant strip of hills outside the playable area in landscape.
 ground.village=(ctx,art,pixel,v)=>{
  const x=v.stage.ox+300*v.unit,y=v.stage.oy;
  const w=900*v.unit,h=158*v.unit;
  if(y+h<0||x+w<0||x>v.w||y>v.h)return;
  const tile=art.sheet('village'+pixel,1800,316,c=>{
   c.scale(2,2);c.translate(-300,0);hillside(c,pixel);hamlet(c,pixel)
  });
  ctx.drawImage(tile,x,y,w,h)
 };
 return ground
})();
