// Small, articulated byobu figures. The feet are the origin and face right.
// Cel identity excludes actor ID, elapsed time and facing so a file of men
// shares a small set of sheets, including across the two camera modes.
const Infantry = (() => {
 const cloth = [
  // lacquer, shade, edge, trousers, sash
  ['#2b5879','#172b40','#7298ae','#d7c69e','#f8ead4'],
  ['#ba3723','#622319','#f38844','#d5ba86','#ffedd3'],
  ['#39363b','#201f25','#797174','#91836b','#e64626'],
  ['#ae7127','#5b321f','#ecb74d','#f5dfb5','#28394a']
 ];
 const colors = [0,1,0,0,0,1,2,1,1,1,3];
 const skin='#f1bd84',shadow='#ba754a',thread='#edd08a',iron='#29272a';
 const lift=[0,.43,1,1,.89,.54,.28,.08],strike=[0,-.25,-.46,.57,1,.85,.44,.11];

 // The pose solver is also the source of the ranged effect attachment points.
 function pose(role,{state,variant:v,frame:f,frames}){
  const t=f/frames,phase=t*TAU,w=sn(phase),b=cs(phase),pulse=sn(Math.PI*(f+.3)/frames);
  const idle=state==='idle',action=state==='attack',hit=state==='react';
  const retreat=state==='retreat',walk=state==='walk'||state==='run'||retreat,run=state==='run';
  const shot=action&&(role==='bow'||role==='gun');
  const size=role==='sword'?1.13:role==='runner'||role==='bow'?.9:1;
  const beat=state==='signal'?w:0;
  let x=0,lower=.46*w,lean=1.4,bend=0,tilt=.06*b,look=1,spread=4,reach=0,raise=0;
  let arm=0,kneel=0,kick=0,step=0,air=0;
  if(walk){
   step=(retreat?-1:1)*b*(run?9:6.5);
   lean=retreat?-1.5:run?5.2:3;
   lower=(run?2:1.2)*(1-Math.abs(w));air=run?Math.max(0,Math.abs(w)-.7)*4:0;
   tilt+=run?.16:0;arm=b*(run?7:5);spread=1;
  }else if(idle){
   const q=.16+(1-b)*.42;
   if(v===1){
    if(role==='spear'){x=1.8*w;step=1.7*b;kick=Math.max(0,w)*3}
    if(role==='bow'){lean+=2.4*q;tilt-=.38*q;arm=8*q}
    if(role==='gun'||role==='flag')kneel=q;
    if(role==='sword'){raise=3*q;arm=3*w;lean-=1.8*q}
    if(role==='drum'||role==='runner'){arm=3*w;tilt+=.24*q;lean-=1.7*q}
   }
   if(v===2){
    if(role==='sword'){lower+=4*q;spread+=4*q;lean+=3*q}
    else if(role==='gun'){raise=2.6*q;lean-=1.8*q;tilt-=.25*q;arm=2*w}
    else{look=b<-.01?-1:1;lean-=2.8*q;tilt-=.22*q;spread+=q}
   }
   if(v===3){
    if(role==='bow'){lower+=4*q;spread+=3*q;lean+=1.7*q}
    else{look=b<-.01?-1:1;lean-=2*q;tilt+=.24*q;arm=-2*w}
   }
  }else if(shot){
   const wind=lift[f],recoil=[0,0,0,1,.73,.36,.12,0][f];
   spread+=v*.8;
   kneel=v===1?wind:0;
   if(role==='bow'){
    reach=wind;lean-=(v===2?3:1.1)*wind;tilt-=(v===2?.5:.19)*wind;
    lower-=.7*wind;arm=f<3?wind:0;
   }else{
    x-=recoil*(v===2?4:1);lean+=2.3*wind-recoil*(v===2?6:2.7);
    lower+=1.6*wind;reach=wind;tilt+=.19*wind-.3*recoil;arm=recoil;
   }
   spread+=wind*2;
  }else if(action){
   spread+=v*.6;reach=strike[f];x=reach*(v===1?.7:3);
   lean+=reach*(v===1?.8:3);spread+=lift[f]*(v===1?4:3);
   lower+=lift[f]*(v===1?3:1);tilt=.24*reach;
   if(v===2){kick=Math.max(0,-reach)*7;x+=2*lift[f]}
  }else if(hit){
   const q=[.38,1,.73,.24][Math.floor(t*4)];
   if(role==='bow'&&v===2){air=4*q;x=-5*q;lean-=4*q;spread-=2*q}
   else if(role==='gun'&&v===0){lower=6*q;lean+=6*q;tilt+=.56*q}
   else if(role==='gun'&&v===2){arm=9*q;lean-=3*q;tilt-=.45*q}
   else if(role==='sword'&&v===2){lower=8*q;lean-=5*q;x=-3*q;kick=3*q;tilt-=.38*q}
   else if(v===2){kneel=q;lean+=2*q;tilt+=.42*q}
   else if(v===1){x=-4*q;lean-=6*q;tilt-=.64*q;kick=4*q}
   else{lower=3.4*q;lean+=(role==='spear'?3:-3)*q;tilt=.5*q;spread+=q*3}
   reach=-q*.5;
  }else if(state==='turn'){
   look=f>2?-1:1;lean-=2.7*pulse;spread*=1-.75*pulse;step=1.3*w;
  }else if(state==='stop'){
   lean-=4*pulse;spread+=3*pulse;lower+=2*pulse;
  }else if(state==='brace'){
   lower+=3+.6*w;spread+=3;lean+=2;reach=.4+.11*w;
  }else if(state==='signal'||state==='rally'){
   raise=3*pulse;arm=6*beat;lean+=role==='runner'?6*pulse:-pulse;
   tilt+=role==='runner'?.7*pulse:-.3*pulse;
  }else if(state==='fall'){
   kneel=Math.min(1,t*4);bend=easing((t-.1)*1.4)*1.45;lean-=2*pulse;tilt+=.44*t;
  }
  lower+=6*kneel;
  const y=-12+lower-air,sx=x+lean,sy=y-9.5+Math.abs(lean)*.3-raise*.38;
  return {role,v,f,state,x,y,sx,sy,w,b,look,tilt,bend,reach,arm,step,spread,
   kick,air,walk,run,kneel,raise,size,action,hit};
 }

 function contour(c,color,...points){
  poly(c,color,...points);c.lineWidth=.84;c.strokeStyle=ink;c.stroke()
 }
 function leg(c,p,pal,sign){
  const [coat,dark,edge,trouser]=pal;
  const lift=p.walk?Math.max(0,-sign*p.w)*(p.run?6:4):sign<0?p.kick:0;
  const ax=p.x+sign*1.4,ay=p.y-.3;
  let fx=sign*(p.spread+p.step),fy=-1-lift-p.air;
  let kx=(ax+fx)*.5+1.7+lift*.56,ky=(ay+fy)*.5+.25;
  if(p.kneel){
   const high=sign>0;
   fx=lerp(fx,p.x+(high?8:-9),p.kneel);
   kx=lerp(kx,p.x+(high?7:-2),p.kneel);
   ky=lerp(ky,high?-7:-2,p.kneel);
  }
  if(p.bend){
   const down=p.bend/1.45;
   fx=lerp(fx,sign*2.5,down);fy=lerp(fy,sign>0?5:8,down);
   kx=lerp(kx,sign>0?6:1,down);ky=lerp(ky,-.8,down)
  }
  line(c,ink,3.9,kx,ky,fx,fy);line(c,dark,2.7,kx,ky,fx,fy);
  line(c,edge,.85,kx+.65,ky,fx+.75,fy);
  for(let s of [.32,.72]){
   const x=lerp(kx,fx,s),y=lerp(ky,fy,s);
   line(c,thread,.63,x-1.3,y,x+1.1,y+.35)
  }
  line(c,ink,2.6,fx-1.1,fy,fx+1.9,fy);line(c,trouser,1.2,fx-.8,fy-.3,fx+2.2,fy-.3);
  line(c,ink,6*p.size,ax,ay,kx,ky-1);line(c,trouser,4.6*p.size,ax,ay,kx,ky-1);
  line(c,'#755339',.72,ax,ay,kx-.5,ky-1);
  line(c,sign>0?coat:dark,1.4,kx-1.8,ky,kx+1.8,ky+.3)
 }

 function head(c,p,pal){
  const [coat,dark,edge,,sash]=pal;
  c.save();c.translate(p.sx+p.look*.8,p.sy-4);c.scale(p.look,1);c.rotate(p.tilt);
  oval(c,ink,-.7,-.7,4.1,4.6);
  contour(c,skin,-2,-2.6,3,-2,3.2,-.5,4.4,.8,3.3,1.2,3,3.3,.1,3.7,-2,.8);
  line(c,shadow,.85,1.8,2.1,3.15,2.1);
  line(c,ink,.82,.25,-.82,2.5,-.1);oval(c,ink,1.94,.19,.41,.52);
  line(c,dark,1.2,-.8,-1.8,-.45,.95,-1.6,1.4);
  if(p.role==='runner'||p.role==='bow'||p.role==='drum'){
   oval(c,ink,-3.9,-2.5,1.65,1.65);
   const trail=(p.walk?2:.65)*p.w;
   line(c,ink,2.3,-3,-1.7,-7,trail,-11,trail-1.5);
   line(c,sash,1.5,-3,-1.7,-7,trail,-11,trail-1.5);
   line(c,sash,1,-4,-1,-7,2-trail,-9,1-trail);
   line(c,sash,1.85,-4,-1.9,1,-2.4,3.4,-1.9);
   oval(c,coat,2.2,-2,.74,.7)
  }else if(p.role==='sword'){
   for(let j=0;j<3;j++){
    let y=-1+j*1.6;
    contour(c,coat,-4.5,y,-1,y-.2,-1.7,y+1.7,-6-j*.6,y+2);
    line(c,thread,.43,-4.5,y+1.25,-2,y+1)
   }
   oval(c,iron,-.8,-3,4.6,3);
   line(c,edge,.8,-4,-3,-2.3,-5,.5,-5.2);
   contour(c,iron,-5,-2,3,-3,5.2,-1.6,-3,-1.1);
   contour(c,thread,2,-2,0,-4,-.5,-8,2,-5,5,-8,4,-4);
  }else{
   const r=p.role==='spear'?7.6:6.3;
   contour(c,pal===cloth[1]?coat:iron,-r,-1.5,-1.4,-6.4,r,-2.1,3,-1.25,-4,-.8);
   line(c,edge,1,-r+1.7,-2.2,-.95,-5.7,1.4,-2.3);
   line(c,thread,.6,-r+1,-1.5,r-.85,-2.1);
   oval(c,thread,2.8,-3.07,.85,.8);
   line(c,ink,.74,-3,-1.2,-.35,3.4,1.8,3.65);
  }
  c.restore()
 }

 function trunk(c,p,pal){
  const [coat,dark,edge,,sash]=pal;
  const {sx,sy,x,y,size}=p;
  const r=4.25*size;
  contour(c,dark,sx-r,sy-1.5,sx+r,sy-1.5,x+r,y+1,x-r,y+1);
  contour(c,coat,sx-r+.4,sy+1,sx+r-.5,sy,x+3.7,y,x-2.8,y);
  line(c,thread,.96,sx-3,sy-1,sx+.5,sy+2,sx+3.4,sy-1);
  for(let j=0;j<4;j++){
   const z=.28+j*.18,px=lerp(sx,x,z),py=lerp(sy,y,z);
   line(c,dark,.88,px-r+.4,py,px+r-.5,py-.55);
   line(c,edge,.56,px-.2,py-.65,px+r-.8,py-1)
  }
  for(let s of [-1,1]){
   const drift=-(p.walk?1.8:.75)*p.w-1;
   contour(c,coat,x,y-1,x+r*s,y-1,x+s*(r+2)+drift,y+4.2,x+drift,y+5);
   for(let j=0;j<3;j++){
    const q=(j+1)*.26;
    line(c,dark,.83,x+q*drift,y+q*6,x+(r+q*2)*s+drift*q,y+q*5-.5)
   }
   line(c,thread,.52,x+s*3,y,x+s*3+drift,y+3.2)
  }
  line(c,ink,2.8,x-4.4,y,x+4.7,y-.35);
  line(c,sash,1.47,x-4.4,y-.35,x+4.3,y-.6);
  const tail=4*p.bend;
  line(c,sash,1.07,x-4,y,x-8+tail*.6,y-1+p.b,x-12+tail,y-1.7+p.w*1.4)
 }

 // Elbows follow a two-segment bend, so the hands stay on the moving props.
 function arm(c,p,pal,hx,hy,near){
  const [coat,dark,edge]=pal;
  const ax=p.sx+(near?-2:2),ay=p.sy+1,dx=hx-ax,dy=hy-ay;
  const span=Math.hypot(dx,dy)||1;
  const arc=Math.min(4.2,Math.sqrt(Math.max(0,30-span*span*.25)));
  const ex=ax+.5*dx-dy/span*arc,ey=ay+.5*dy+Math.abs(dx/span)*arc;
  line(c,ink,3.6,ex,ey,hx,hy);line(c,'#e2c797',2.3,ex,ey,hx,hy);
  line(c,dark,.95,ex,ey-.44,hx,hy-.54);
  line(c,ink,5,ax,ay,ex,ey);line(c,coat,3.7,ax,ay,ex,ey);
  line(c,edge,.85,ax,ay-1,ex,ey-1);
  oval(c,ink,hx,hy,1.78,1.62);oval(c,skin,hx+.15,hy-.2,1.22,1.08);
  if(near){
   c.save();c.translate(ax,ay);c.rotate(Math.atan2(ey-ay,ex-ax)-1.56);
   const r=p.role==='sword'?3.7:2.6;
   contour(c,coat,-r,-1.9,r,-1.9,r+.4,3.3,-r-.4,3.3);
   line(c,thread,.7,-r,-1.4,r,-1.4);
   line(c,dark,.86,-r,.5,r,.5);line(c,dark,.86,-r,2.1,r,2.1);
   for(let j of [-1,1])oval(c,thread,j*1.43,-.15,.5,.55);
   c.restore()
  }
 }

 function quiver(c,p,pal){
  c.save();c.translate(p.sx-4,p.sy+1);c.rotate(-.32-.08*p.w);
  for(let j=-1;j<=1;j++){
   const x=j*2,y=-12+Math.abs(j)*1.6;
   line(c,ink,1,x,y+2,x,-2);
   contour(c,cream,x-.7,y,x+.7,y-.6,x+.66,y+4,x,y+4.6,x-.68,y+4)
  }
  contour(c,pal[1],-2.5,-4,2.5,-4,1.5,8,-2,8);
  line(c,thread,.93,-2.5,-3,2.5,-3);
  line(c,pal[0],1.2,-1.7,-1,.6,6);c.restore()
 }

 // Each prop has a pivot, a silhouette angle, and a pair of animated hands.
 function prop(p){
  const {role,v,f,sx,sy,b,w,arm,action,reach:r}=p;
  const sway=p.walk?.14*w:.06*b;
  let px=sx+5,py=sy+5,angle=0,gap=0;
  if(role==='bow'){
   angle=action?-(v===2?.8:.23)*r:.06+sway;
   px+=2+r*3;py=Math.min(-12,py-(v===2?8:5)*r);
   gap=action?2+9*arm:3;
  }else if(role==='gun'){
   angle=action?-.77*(1-r)-.26*arm:-.86+sway;
   px-=2+arm*1.4;py=Math.min(-10,py-r*4.2-arm*1.2);gap=5.3;
  }else if(role==='spear'){
   angle=action?[-.72,-.63,-.4,-.22,-.03,-.06,-.29,-.65][f]:-.95+sway;
   if(v===1&&action)angle-=.4;
   if(v===2&&action)angle+=.21;
   if(p.walk||p.state==='brace')angle=-.45+sway;
   px+=3*r-3;py+=r*(v===2?2:-1);gap=4.7;
   angle=Math.max(angle,-Math.asin(clamp((-py-1)/18,0,1)));
  }else if(role==='sword'){
   angle=action?[
    [-.95,-1.78,-2.38,-1.59,-.38,.45,.12,-.49],
    [-.72,-.3,.18,.14,-.08,-.26,-.42,-.66],
    [-.16,-.61,-1.48,-1.12,-.6,-.04,.25,-.02]
   ][v][f]:-.8+sway;
   const over=action&&v!==1?Math.max(0,sn(Math.PI*f/5)):0;
   px+=2.5*r-over*3;py-=over*11+(action&&v===1?r*4:0);gap=1.46;
  }
  if(p.state==='fall')angle=lerp(angle,role==='bow'?0:-1.56,p.bend/1.45);
  const dx=cs(angle),dy=sn(angle);
  const [fx,fy]=role==='bow'?[px,py]:[px+gap*dx,py+gap*dy];
  let nx=px-gap*dx,ny=py-gap*dy;
  if(role==='bow'&&!action){nx=sx+2-arm*.3;ny=sy+6-arm*1.35}
  if(role==='bow'&&action&&f>=3){nx=sx-2*r;ny=sy+5-5*r}
  if(role==='gun'&&p.hit&&v===2){nx=sx+2;ny=sy+5-arm}
  return {px,py,angle,dx,dy,gap,fx,fy,nx,ny}
 }
 function gear(c,p,g){
  c.save();c.translate(g.px,g.py);c.rotate(g.angle);
  switch(p.role){
   case 'bow': {
    const d=p.kneel?3:0;
    line(c,cream,.84,-4,-17,-g.gap,0,-3,12-d);
    for(const [w,color] of [[2.12,ink],[.85,'#ba6b37']]){
     c.beginPath();c.moveTo(-4,-17);c.bezierCurveTo(-5,-15,2,-13,0,0);
     c.quadraticCurveTo(.65,8,-3,12-d);c.strokeStyle=color;c.lineWidth=w;c.stroke()
    }
    line(c,thread,1.26,0,-3,0,1.6);
    if(p.action&&p.f<3){
     const tip=15-g.gap;
     line(c,ink,1.15,-g.gap-2,0,tip,0);
     line(c,cream,1.6,-g.gap-2,0,-g.gap+1,0);
     poly(c,iron,tip-1,-1.25,tip+3,0,tip-1,1.25)
    }
    break
   }
   case 'gun':
    contour(c,'#7e3822',-9,-.75,12,-.7,11,1,-4,1.2,-8,2.7);
    line(c,iron,1.86,-6,-.83,20,-.83);line(c,'#afb3a9',.61,-5,-1.53,20,-1.53);
    for(let x of [-4,4,11,18])line(c,thread,.89,x,-1.5,x,.42);
    break;
   case 'spear':
    line(c,ink,1.65,-18,0,23,0);line(c,'#bf8350',.61,-18,-.24,22,-.24);
    contour(c,'#89979a',20,0,22,-1.2,27,0,22,1.2);
    line(c,cream,.71,22,-.5,25,-.1);
    line(c,'#b83a1c',2.14,17,0,20,0);break;
   case 'sword':
    line(c,ink,2.6,-3,0,4,0);line(c,thread,1.45,3,-2.3,3,2.3);
    c.beginPath();c.moveTo(4,-1.1);c.quadraticCurveTo(17,-.4,22,-2.6);
    c.quadraticCurveTo(20,1,4,1);c.fillStyle='#959d9e';c.fill();
    c.strokeStyle=ink;c.lineWidth=.86;c.stroke();line(c,cream,.78,5,.2,15,.1,20,-1.1);
  }
  c.restore()
 }

 function support(c,p,pal){
  const {sx,sy,arm:a}=p;
  if(p.role==='drum'){
   const dx=sx+6,dy=sy+6;
   arm(c,p,pal,dx+6,dy-7-a*.45,false);
   line(c,ink,1.62,dx+6,dy-6-a*.45,dx+1,dy-9-a);
   line(c,cream,1.53,sx-1,sy,dx-5,dy+3);
   oval(c,ink,dx,dy,7,6.2);oval(c,wine,dx,dy,6.4,5.6);
   oval(c,ink,dx-1.45,dy,5.2,5.6);oval(c,'#ebcc94',dx-1.45,dy,4.7,5.1);
   for(let j=0;j<10;j++)oval(c,ink,dx-1.45+4*cs(j*TAU/10),dy+4.5*sn(j*TAU/10),.47,.47);
   oval(c,wine,dx-1.45,dy,1.7,1.7);
   const hx=dx-5,hy=dy-5+a*.52;
   arm(c,p,pal,hx,hy,true);
   line(c,ink,1.65,hx,hy,hx+4,hy-4.7+a*.8);line(c,thread,.77,hx,hy,hx+4,hy-4.7+a*.8)
  }else if(p.role==='runner'){
   arm(c,p,pal,sx+3+a*.6,sy+6,false);
   const hx=sx+4-a,hy=sy+3-Math.abs(a)*.33;
   line(c,ink,3.65,hx-2,hy-2,hx+4,hy+1);
   line(c,cream,2.53,hx-2,hy-2,hx+4,hy+1);line(c,wine,1.16,hx+2,hy-1,hx+1,hy+.65);
   arm(c,p,pal,hx,hy,true)
  }else{
   arm(c,p,pal,3.5,sy+1-p.raise,false);
   arm(c,p,pal,3,sy+6-p.raise*.5,true)
  }
 }

 function paint(c,p,pal){
  c.lineCap='round';c.lineJoin='round';
  if(p.bend){c.translate(4*p.bend,-5*p.bend-3*sn(2*p.bend));c.rotate(-p.bend)}
  leg(c,p,pal,-1);leg(c,p,pal,1);
  if(p.role==='bow')quiver(c,p,pal);
  trunk(c,p,pal);head(c,p,pal);
  if(p.role==='drum'||p.role==='runner'||p.role==='flag')support(c,p,pal);
  else{
   const g=prop(p);
   arm(c,p,pal,g.fx,g.fy,false);
   gear(c,p,g);arm(c,p,pal,g.nx,g.ny,true)
  }
 }

 // Each box holds [width, height, origin x]. Small support cels do not
 // reserve space for the reach or height of a long infantry attack.
 const boxes={
  bow:[52,46,23],gun:[58,48,23],spear:[70,48,25],sword:[64,56,23],
  flag:[36,42,18],runner:[44,42,18],drum:[42,42,18]
 };
 const fallen=[80,58,36];
 function draw(c,art,a,anim,pixel){
  const id=colors[a.u.id],role=a.role,z=pixel?1:(art.detail||2);
  const [width,height,ox]=anim.state==='fall'?fallen:boxes[role],oy=height-5;
  const key='foot:'+ [role,id,anim.state,anim.variant,anim.frame,anim.frames,z].join(':');
  const sprite=art.sheet(key,width*z,height*z,ctx=>{
   ctx.scale(z,z);ctx.translate(ox,oy);
   paint(ctx,pose(role,anim),cloth[id])
  });
  c.drawImage(sprite,-ox,-oy,width,height)
 }
 function origin(role,variant){
  const {px,py,dx,dy}=prop(pose(role,{state:'attack',variant,frame:3,frames:8}));
  const distance=role==='bow'?3:20;
  return {x:px+distance*dx,y:py+distance*dy}
 }
 return {draw,origin}
})();
const drawInfantry=Infantry.draw, infantryEffectOrigin=Infantry.origin;
