// The same pose drives the side, three-quarter and end views. Only the
// projection, silhouette, and order in which the layers overlap change.
const FootView=(()=>{
 const iron='#332e2b',hair='#302625',skin='#dab590',thread='#c3a578',size=.9;
 const planes=[0,1,2,3,4,3,2,1];
 function shape(c,col,...p){
  poly(c,col,...p);c.lineWidth=.25;c.strokeStyle=iron;c.stroke()
 }
 function arc(c,col,w,x,y,m,n,X,Y){
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(m,n,X,Y);
  c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 function bone(c,x,y,X,Y){
  c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x)-Math.PI/2);
  return Math.hypot(X-x,Y-y)
 }
 function setPose(role,anim,view){
  const p=Infantry.pose(role,anim);
  const side=view%2?.72:0,front=view>=3?1:-1;
  // Project forward travel along the ground, leaving the body upright.
  const depth=front*(side?.68:1);
  const tool=Infantry.prop(p);
  tool.forward=tool.px-p.sx;
  p.side=side;p.front=front;p.depth=depth;
  p.sy+=depth*(p.sx-p.x)*.21;p.x*=side;p.sx*=side;
  p.tool=held(p,tool);
  return p
 }
 function held(p,g){
  const {role,side,depth,front,sx,sy,arm,reach}=p;
  if(role==='flag')return {fx:3.3,fy:sy+1-p.raise,nx:3,ny:sy+6-p.raise*.5};
  if(role==='runner')return {fx:sx+5,fy:sy+6-arm*.45,nx:sx-3+side*4,ny:sy+4+arm*.5};
  if(role==='drum')return {fx:sx+6,fy:sy+1-arm*.5,nx:sx-5,ny:sy+3+arm*.5};
  const bow=role==='bow',shot=(bow||role==='gun')&&p.action;
  let angle=Math.atan2(g.dy+g.dx*depth*.56,g.dx*Math.max(.25,side));
  if(shot){
   const aim=Math.atan2(depth*.72,side)-(p.v===2?.14:0)*side;
   angle=lerp(angle,aim,reach)
  }
  const px=sx+side*g.forward+(side?1.5:(bow?7.2:5.7)*front);
  const py=g.py+depth*(shot?4*reach:1);
  // Keep the ground end clear of the feet in the foreshortened views.
  let length=side?.84:.56;
  if(role==='spear')length=Math.min(length,(-py+1)/(Math.abs(sn(angle))*(angle>0?27:18)));
  const dx=cs(angle)*length,dy=sn(angle)*length;
  const fx=px+(bow?0:g.gap*dx),fy=py+(bow?0:g.gap*dy);
  let nx=px-g.gap*dx,ny=py-g.gap*dy;
  if(bow){
   if(!p.action){nx=sx-front*4+side*(2-.41*arm);ny=sy+9-arm*.88}
   else if(p.f>=3){nx=sx-3*front;ny=sy+4-4*reach}
   else{nx=lerp(nx,sx,Math.abs(depth)*.6);ny=lerp(ny,sy,Math.abs(depth)*.6)}
  }
  return {px,py,angle,dx,dy,length,fx,fy,nx,ny}
 }
 function leg(c,p,pal,s){
  const [,dark,light,hakama]=pal;
  const {x,y,side,depth,front,kneel,walk}=p;
  const lift=walk?Math.max(0,-s*p.legWave)*(p.run?5.9:3.9):s<0?p.kick:0;
  const ax=x+depth*s*1.74;
  const stride=walk?p.step:(p.spread-4)*.7;
  const lateral=walk?2.7:3.7+stride*.38;
  let fx=s*(depth*lateral+side*stride),fy=-1.35+s*depth*stride*.32-s*side*.67-p.air-lift;
  let kx=(ax+fx)*.5+side*(1.3+lift*.66),ky=(y+fy)*.5+depth*(.7+lift*.42);
  if(kneel){
   if(p.state!=='idle')fx=lerp(fx,s*(side*7+depth*3),kneel);
   kx=lerp(kx,s*depth*2.7+(s>0?5:-1)*side,kneel);
   ky=lerp(ky,s>0?-6:-2,kneel)
  }
  if(p.bend){
   const q=p.bend/1.45;
   fx=lerp(fx,2.8*s,q);fy=lerp(fy,4+s,q);
   kx=lerp(kx,1+4*s,q);ky=lerp(ky,-2,q)
  }
  c.save();c.translate(fx,fy);c.rotate(side*lift*.078);
  const toe=1.24+side*2,sole=1+front*.35;
  shape(c,dark,-1.24,-.96,1,-1.2,toe,sole-.81,toe-.1,sole,-1.23,sole-.08);
  arc(c,thread,.34,-1.31,sole-.13,0,sole+.15,toe,sole-.16);
  line(c,cream,.19,-1,-.62,.33,sole-.27,1,-.57);
  c.restore();
  const d=bone(c,kx,ky,fx,fy);
  shape(c,dark,-1.65,-.34,1.55,-.34,1.28,d*.53,.9,d,-.95,d,-1.39,d*.53);
  for(const i of [-1,0,1])line(c,light,.22,i,0,i*.68,d-.52);
  for(const j of [.24,.64,.91])arc(c,thread,.26,-1.37+.3*j,j*d,0,j*d+.64,1.4-.42*j,j*d);
  c.restore();
  const z=bone(c,ax,y-.47,kx,ky),r=2.78*p.size;
  c.beginPath();c.moveTo(-r,0);c.quadraticCurveTo(-r-1.3,z*.6,-r+.23,z+.79);
  c.quadraticCurveTo(.28,z+1.6,r-.43,z+.79);c.quadraticCurveTo(r+1,z*.7,r,0);
  c.fillStyle=hakama;c.fill();c.strokeStyle=iron;c.lineWidth=.32;c.stroke();
  poly(c,dark,-r,0,-r+.35,z+.32,-.77,z+.9,-1,z*.57);
  for(let j=-1;j<=1;j++)arc(c,dark,.21,j*1.76,1,j*1.39-.56,z*.76,j*1.53,z+.7);
  line(c,dark,.2,r,z-.86,.5,z-.08,r-.46,z-.04);
  c.restore()
 }
 function body(c,p,pal){
  const [coat,dark,light,,sash,sleeve]=pal;
  const {sx,sy,x,y,front,side}=p,r=(4.55-side*.58)*p.size;
  c.save();c.translate(sx,sy);c.transform(1,0,(x-sx)/(y-sy),1,0,0);
  if(p.light){
   shape(c,sleeve,-r,-.65,r,-.65,r-.5,y-sy,-r+.4,y-sy);
   for(let j of [-1,1])arc(c,dark,.32,r*j,1,r*j*.52,4,1.9*j,8)
  }else Infantry.lamellae(c,pal,r,y-sy,4,-.65);
  if(front>0){
   shape(c,sash,-3,-1.4,-1.5,-1.9,0,-.4,1.97,-2,3,-1.48,0,2);
   line(c,iron,.45,-3,-1.51,.48,2.36,3,-1.39)
  }else{
   line(c,dark,1.62,-r,-.2,0,-.97,r,-.36);
   line(c,thread,.4,-r,-.2,0,-.97,r,-.36)
  }
  if(p.role==='bow'||p.role==='drum'){
   line(c,iron,1.3,-r+.56,-1,r-.13,y-sy-.9);
   line(c,'#a06e42',.73,-r+.56,-1,r-.13,y-sy-.9)
  }
  c.restore();
  for(const s of [-1,1]){
   c.save();c.translate(x+s*r*.49,y-.38);
   c.transform(1,-s*.08,(s+side*p.w*(p.walk?-2:-.55))/5,1,0,0);
   if(p.light){
    shape(c,coat,-r*.52,0,r*.52,0,r*.73,5.4,-r*.78,5.2);
    arc(c,light,.27,-r*.65,4.4,0,5,r*.7,4.6)
   }else Infantry.lamellae(c,pal,r*.49,4.9+s*.27,3,.68);
   c.restore()
  }
  shape(c,sash,x-r-.32,y-1.32,x+r+.32,y-1.56,x+r+.2,y-.13,x-r-.26,y+.24);
  line(c,thread,.24,x-r,y-.7,x+r,y-.93);
  if(front<0){
   const tie=x-1.6*side;
   for(const j of [-1,1]){
    const end=tie+(3+p.w)*j-side*2;
    shape(c,sash,tie,y-1,tie+j*2,y,end,y+4+j,end-.91,y+4.8+j);
   }
   oval(c,sash,tie,y-.58,1.25,.93)
  }
 }
 function head(c,p,pal){
  const [coat,dark,light,,sash]=pal;
  const {front,side,role}=p;
  c.save();c.translate(p.sx+side*.8,p.sy-3.46);c.rotate(p.tilt*(side||.54));
  oval(c,hair,0,-.46,2.98,3.32);
  if(front>0){
   const nose=side*2.47,ear=-2.37+side*1.49;
   shape(c,skin,-2.24+side*1.2,-1.64,2.36,-1.7,2.65,.12,2.18,.68+side,1.76,2.04,nose*.52,2.6,-1.77+side,1.61);
   oval(c,skin,ear,.31,.56,.73);
   arc(c,'#9d6246',.25,ear-.12,.24,ear+.52,-.23,ear+.23,.51);
   for(let s of [-1,1]){
    const x=nose*.88+s*(1.15-side*.46);
    line(c,ink,.34,x-.52*s,-.53,x+.44*s,-.81);
    line(c,ink,.24,x-.45,-.1,x+.4,-.15);oval(c,hair,x,-.04,.19,.23)
   }
   line(c,'#935033',.23,nose,-.08,nose+.27,.77,nose-.22,.81);
   line(c,'#803626',.27,nose-.73,1.52,nose+.28,1.4);
   if(role==='sword'||role==='gun')arc(c,iron,.31,nose-1.21,1.42,nose,.76,nose+.61,1.29)
  }else{
   if(side)oval(c,skin,2.54,.77,.52,.74);
   for(let j=-2;j<=2;j++)arc(c,'#755842',.18,j*1.12,-.7,j,1.3,j*.65-.42,2.36);
   line(c,hair,.65,-1.41,2.31,.26,2.91,1.23,2.48)
  }
  if(role==='runner'||role==='bow'||role==='drum'||(p.light&&role==='spear')){
   oval(c,hair,-side*1.53,-3.31,1.36,1.32);
   arc(c,'#8b6d57',.23,-side*1.53-1,-3.81,-side*1.53,-4.8,-side*1.53+.73,-4.21);
   shape(c,sash,-3.12,-1.89,0,-2.21,3.11,-1.92,3,-.87,0,-1.13,-3,-.73);
   if(front<0){
    const knot=-side*2.71;
    for(let s of [-1,1]){
     const end=knot+s*2.4-side*3,drop=3+s+p.w*(p.walk?1.2:.49);
     shape(c,sash,knot,-1.71,knot+s*1.9,.62,end,drop,end-.62,drop+.42,knot-.5,-1)
    }
    oval(c,cream,knot,-1.31,.95,.78)
   }else oval(c,coat,side*2,-1.69,.44,.42)
  }else if(role==='sword'){
   if(front<0){c.save();c.translate(-side,-.95);Infantry.lamellae(c,pal,3.17,3.78,3,1.18);c.restore()}
   else for(const s of [-1,1]){
    shape(c,dark,s*2.73,-1.41,s*3.42,-1.64,s*4,2.23,s*2.31,2.31);
    for(let j=0;j<3;j++)line(c,light,.19,s*2.6,j,s*(3.33+j*.23),j)
   }
   oval(c,iron,0,-2.04,3.48,2.37);
   for(let j=-2;j<=2;j++)arc(c,light,.19,0,-4.29,j*1.63,-3.35,j*1.52,-1.56);
   arc(c,thread,.48,-3.56,-1.33,0,-2.08,3.68,-1.49);
   if(front>0){
    const x=side*1.68;
    for(let s of [-1,1])shape(c,thread,x,-1.76,x+s*2.12,-3.51,x+s*3.42,-6.86,x+s*3.09,-3.15,x+s*.42,-1.45);
    oval(c,thread,x,-2.22,.62,.71)
   }
  }else{
   const r=role==='spear'?5.45:4.81;
   shape(c,p.red?coat:'#433f3c',-r,-.92,-2.36,-2.97,0,-4.87,2.6,-2.81,r,-.86,0,-.52);
   poly(c,p.red?dark:iron,-r,-.92,-2.36,-2.97,0,-4.87,-1.17,-.8);
   for(let j=-2;j<=2;j++)arc(c,light,.19,0,-4.62,j*1.33,-2.45,j*2,-.93);
   arc(c,ink,.69,-r,-.96,0,-.15,r,-.93);
   arc(c,thread,.24,-r,-.96,0,-.15,r,-.93);
   oval(c,thread,0,-4.78,.55,.26);
   if(front>0)oval(c,thread,side*2.27,-1.77,.54,.45)
  }
  c.restore()
 }
 function arm(c,p,pal,s,hx,hy){
  const [,dark,light,,,sleeve]=pal;
  const ax=p.sx+s*(4.57-p.side*.5),ay=p.sy+1-s*p.side*p.front;
  const reach=Math.hypot(hx-ax,hy-ay);
  const bend=Math.min(4.6,Math.sqrt(Math.max(0,43-.25*reach*reach)));
  const ex=(ax+hx)*.5+s*bend*.73-p.side*1.3,ey=(ay+hy)*.5+bend*.96;
  const h=bone(c,ax,ay,ex,ey);
  shape(c,sleeve,-1.93,-.96,2,-.82,2.45,h*.55,1.88,h+.75,-1.88,h+1,-2.51,h*.74);
  arc(c,dark,.33,-2,h+.31,-.33,h-1.59,1.7,h-.81);
  line(c,light,.31,-1.87,h+.79,.25,h-.39,1.9,h-.23);
  if(!p.light){
   c.translate(0,-1.64);
   Infantry.lamellae(c,pal,p.role==='sword'?2.85:2.04,4.89,3,.49);
   line(c,thread,.3,-2.14,4.64,0,4.81,2.22,4.58)
  }
  c.restore();
  const d=bone(c,ex,ey,hx,hy);
  shape(c,dark,-1.45,-.37,1.46,-.43,1,d,-.97,d);
  for(let j=-1;j<=1;j++)line(c,light,.21,j,.15,j*.7,d-.5);
  for(const f of [.25,.74])arc(c,thread,.26,-1.1,d*f,0,d*f+.48,1.17,d*f);
  oval(c,ink,0,d,1.27,1.31);oval(c,skin,0,d,1.07,1.12);
  arc(c,'#94603b',.2,-1,d-.22,.14,d-.24,.68,d+.48);
  c.restore()
 }
 function equipment(c,p){
  const {role,tool:g,sx,sy,arm:a,side}=p;
  if(role==='flag')return;
  if(role==='runner'){
   c.save();c.translate(g.nx,g.ny-.73);c.rotate(-.26+side*.54);
   shape(c,cream,-3,-1.41,5.21,-1.41,5.21,1.33,-3,1.33);
   oval(c,ink,5.1,0,.72,1.36);oval(c,cream,5.13,0,.5,1.07);
   line(c,wine,.48,1.73,-1.4,1.73,1.45,2.75,2.13);c.restore();
  }else if(role==='drum'){
   const x=sx+side*5,y=sy+6.57;
   oval(c,iron,x,y,6.23,5.79);oval(c,wine,x,y,5.95,5.46);
   oval(c,thread,x-side,y-.5,5.63,4.99);oval(c,cream,x-side,y-.5,5.29,4.66);
   for(let i=0;i<15;i++)oval(c,wine,x-side+cs(i*TAU/15)*4.93,y-.5+sn(i*TAU/15)*4.27,.25,.22);
   c.save();c.translate(x-side,y-.5);
   for(let i=0;i<3;i++){
    c.rotate(TAU/3);oval(c,wine,0,-1.52,1,.94);
    arc(c,wine,.64,.34,-2.14,1.53,-2.8,2.44,-.11)
   }
   c.restore();
   for(const s of [-1,1]){
    const hx=s>0?g.fx:g.nx,hy=s>0?g.fy:g.ny;
    line(c,ink,1.03,hx,hy,hx-s*4.26,hy-5+s*a);
    line(c,thread,.58,hx,hy,hx-s*4.26,hy-5+s*a)
   }
  }else if(role==='bow'){
   // The two tips stay vertical in a head-on view. Only the in-plane
   // component of the bow's tilt is visible when seen end on.
   const angle=p.action?-(p.v===2?.67:.24)*p.reach*side:.15+.05*p.w;
   const offset=p.kneel?3:0;
   c.save();c.translate(g.px,g.py);c.rotate(angle);
   const shift=side?1:p.front;
   for(const [w,col] of [[1.14,ink],[.62,'#955636'],[.2,thread]]){
    c.beginPath();c.moveTo(-3.5*shift,-17);c.bezierCurveTo(-4*shift,-14,2*shift,-9,0,0);
    c.quadraticCurveTo(.27*shift,8-offset,-3*shift,12-offset);c.strokeStyle=col;c.lineWidth=w;c.stroke()
   }
   for(let j=-3;j<=3;j++)line(c,thread,.23,-.52,j*.61,.5,j*.61-.23);
   c.restore();
   const tx=g.px-3.5*shift*cs(angle)+17*sn(angle),ty=g.py-3.5*shift*sn(angle)-17*cs(angle);
   const bx=g.px-3*shift*cs(angle)-(12-offset)*sn(angle),by=g.py-3*shift*sn(angle)+(12-offset)*cs(angle);
   if(p.action&&p.f<3){
    line(c,cream,.31,tx,ty,g.nx,g.ny,bx,by);
    const tip=15-g.gap;
    c.save();c.translate(g.px,g.py);c.rotate(g.angle);
    line(c,ink,1.07,-(g.gap+1)*g.length,0,tip*g.length,0);
    line(c,cream,1.51,-(g.gap+1)*g.length,0,-(g.gap-1)*g.length,0);
    poly(c,iron,tip*g.length-.75,-.96,(tip+3)*g.length,0,tip*g.length-.75,.96);
    c.restore()
   }else line(c,cream,.29,tx,ty,bx,by)
  }else{
   c.save();c.translate(g.px,g.py);c.rotate(g.angle);c.scale(g.length,1);
   Infantry.gear(c,p,{px:0,py:0,angle:0});
   c.restore()
  }
 }
 function paint(c,p,pal,part){
  c.lineCap='round';c.lineJoin='round';
  if(p.bend){
   const q=p.bend/1.45;
   c.translate(6*q,-(5+Math.abs(p.depth)*1.7)*q-3*sn(2*p.bend));c.rotate(-p.bend)
  }
  const {front,side,depth,tool:g}=p;
  const near=depth*p.step>0?1:-1;
  leg(c,p,pal,-near);leg(c,p,pal,near);
  if(p.role==='bow'&&front>0)Infantry.quiver(c,p,pal);
  shape(c,front>0?skin:hair,p.sx-1.37,p.sy-2,p.sx+1.39,p.sy-2,p.sx+1.03,p.sy+.27,p.sx-1.09,p.sy+.24);
  const hand=()=>arm(c,p,pal,front,g.fx,g.fy);
  const other=()=>{if(part!=='arm')arm(c,p,pal,-front,g.nx,g.ny)};
  if(front<0)equipment(c,p);
  hand();
  if(front<0)other();
  body(c,p,pal);
  if(part!=='head')head(c,p,pal);
  if(front>0){
   equipment(c,p);
   oval(c,skin,g.fx,g.fy,1.14,1.18);other()
  }else{
   // The back faces the viewer. Keep both forearms behind the body
   // and show only the near shoulder at the outside of its contour.
   if(side&&!p.light&&part!=='arm'){
    c.save();c.translate(p.sx+4,p.sy-.54);c.rotate(-.17);
    Infantry.lamellae(c,pal,1.95,4.7,3,.51);c.restore()
   }
   if(p.role==='bow'){
    c.save();c.translate(p.sx+2.9-side*1.4,p.sy+.88);
    c.rotate(-.22);Infantry.quiver(c,{sx:0,sy:0,w:p.w},pal);c.restore()
   }
  }
 }
 function loose(c,p,pal,part){
  if(part==='head')head(c,p,pal);
  else arm(c,p,pal,-p.front,p.tool.nx,p.tool.ny)
 }
 function origin(role,variant,dir){
  const {tool:g}=setPose(role,{state:'attack',variant,frame:3,frames:8},planes[dir]);
  const distance=role==='bow'?3:20;
  return {x:size*(g.px+distance*g.dx),y:size*(g.py+distance*g.dy),angle:g.angle}
 }
 // Tight boxes at the original foot pivot, measured across all clothing
 // cuts and variants. One texel around the ink at overview resolution.
 // Each row lists back, back diagonal, front diagonal, and front.
 // Entries are [width, height, foot x, foot y] in unscaled stage units.
 const boxes={
  spear:{
   idle:[[21,38,12,36],[23,44,9,42],[29,41,10,39],[21,37,9,35]],
   walk:[[20,39,11,35],[32,42,10,39],[41,38,14,34],[29,38,9,34]],
   run:[[20,40,11,35],[37,43,13,39],[42,38,13,33],[29,37,9,32]],
   gesture:[[21,39,12,37],[31,44,10,42],[39,43,11,40],[29,38,9,35]],
   swing:[[21,39,12,36],[39,44,11,41],[44,41,15,39],[29,37,9,34]],
   follow:[[21,38,12,36],[40,44,8,41],[41,41,11,39],[29,37,9,34]],
   react:[[21,38,12,36],[30,43,14,41],[39,40,15,38],[26,38,9,35]],
   fall:[[30,38,21,36],[32,43,18,41],[35,39,17,37],[30,36,18,34]],
   prone:[[37,24,24,21],[41,27,28,25],[39,25,25,23],[33,25,20,23]]
  },
  bow:{
   idle:[[23,39,12,37],[23,40,11,38],[26,39,12,37],[24,39,12,37]],
   walk:[[23,41,12,37],[24,40,12,37],[26,41,13,37],[24,41,12,37]],
   run:[[23,41,12,36],[27,41,13,37],[28,41,13,36],[24,40,12,35]],
   gesture:[[23,40,12,38],[25,40,12,38],[27,41,13,38],[24,41,12,38]],
   attack:[[22,49,12,47],[25,46,12,44],[25,41,12,39],[24,43,12,40]],
   react:[[23,39,12,37],[28,40,17,38],[28,41,17,39],[24,42,12,39]],
   fall:[[31,38,20,36],[32,39,21,37],[35,38,23,36],[35,38,23,36]],
   prone:[[37,24,24,20],[36,25,23,23],[39,26,25,23],[37,26,24,23]]
  },
  gun:{
   idle:[[21,38,12,36],[22,41,9,39],[27,38,10,36],[21,37,9,35]],
   walk:[[20,41,11,37],[29,44,11,41],[35,42,13,38],[22,39,9,35]],
   run:[[20,42,11,37],[35,45,13,41],[39,43,13,38],[22,40,9,35]],
   gesture:[[20,42,11,40],[27,46,10,44],[33,43,12,40],[21,41,9,38]],
   attack:[[20,42,11,39],[32,40,12,38],[36,36,14,34],[26,37,9,34]],
   react:[[20,42,11,40],[30,46,14,44],[34,42,14,40],[21,40,9,38]],
   fall:[[27,36,19,34],[29,38,17,36],[34,36,17,34],[29,36,17,34]],
   prone:[[34,24,21,21],[37,24,24,22],[36,24,22,22],[33,24,20,22]]
  },
  sword:{
   idle:[[21,37,12,35],[24,41,9,39],[29,39,9,37],[21,39,9,37]],
   walk:[[21,38,12,34],[26,41,10,38],[32,39,10,35],[24,39,10,35]],
   run:[[21,40,12,35],[31,42,13,38],[37,40,13,35],[24,39,10,34]],
   gesture:[[21,37,12,35],[27,41,11,39],[32,40,11,37],[22,40,10,37]],
   swing:[[25,44,15,41],[39,49,15,46],[35,47,11,45],[26,42,10,39]],
   follow:[[21,38,12,36],[37,43,8,40],[38,37,9,35],[28,38,9,35]],
   react:[[21,37,12,35],[28,41,15,39],[34,38,15,36],[22,39,10,36]],
   fall:[[30,36,21,34],[31,40,17,38],[37,37,18,35],[31,37,19,35]],
   prone:[[35,24,22,21],[38,25,25,23],[38,25,24,23],[35,24,22,22]]
  },
  runner:{
   idle:[[17,36,9,34],[18,36,9,34],[21,36,10,34],[21,36,10,34]],
   walk:[[17,37,9,33],[21,36,10,33],[23,37,11,33],[21,38,10,34]],
   run:[[17,39,9,34],[27,38,13,34],[27,37,13,32],[21,37,10,32]],
   gesture:[[17,36,9,34],[23,36,10,34],[26,37,11,34],[21,37,10,34]],
   react:[[16,35,8,33],[18,35,9,33],[22,35,11,33],[21,36,10,33]],
   fall:[[25,36,17,34],[28,36,17,34],[29,35,17,33],[28,35,17,33]],
   prone:[[33,22,20,20],[33,21,20,19],[34,22,20,20],[33,23,20,21]]
  },
  drum:{
   idle:[[17,36,9,34],[20,36,9,34],[24,36,12,34],[23,36,11,34]],
   walk:[[17,37,9,33],[22,36,10,33],[26,37,13,33],[23,38,11,34]],
   run:[[18,39,9,34],[28,38,13,34],[28,37,13,32],[23,37,11,32]],
   gesture:[[17,37,9,35],[23,36,10,34],[27,37,14,34],[23,38,11,35]],
   react:[[17,35,9,33],[20,35,9,33],[24,35,13,33],[23,36,11,33]],
   fall:[[25,36,17,34],[28,36,17,34],[29,35,17,33],[29,35,17,33]],
   prone:[[33,23,20,21],[33,22,20,20],[34,25,20,21],[33,25,20,22]]
  },
  flag:{
   idle:[[19,37,9,35],[19,36,9,34],[18,36,8,34],[19,36,9,34]],
   walk:[[19,38,9,34],[21,37,10,34],[21,38,10,34],[19,38,9,34]],
   run:[[19,40,9,35],[27,38,13,34],[27,38,13,33],[19,37,9,32]],
   gesture:[[19,37,9,35],[21,37,10,35],[21,38,10,35],[19,38,9,35]],
   react:[[19,36,9,34],[18,35,9,33],[20,35,10,33],[19,36,9,33]],
   fall:[[27,36,17,34],[28,36,17,34],[29,36,17,34],[27,36,17,34]],
   prone:[[33,22,20,20],[33,22,20,20],[34,22,20,20],[33,23,20,21]]
  },
 };
 function bounds(role,view,{state,frame}){
  let phase=state;
  if(state==='retreat')phase='walk';
  if(state==='fall'&&frame>=5)phase='prone';
  if(state==='attack'&&(role==='spear'||role==='sword'))phase=frame<4?'swing':'follow';
  const byRole=boxes[role];
  return (byRole[phase]||byRole.gesture)[view<2?view:view-1]
 }
 function draw(c,art,a,anim,pixel,dir){
  const role=a.role,z=art.detail||2,view=planes[dir],cut=(a.i??0)%3;
  let [w,h,x,y]=bounds(role,view,anim);
  if(anim.gait){w+=16;x+=8;h+=5}
  const pal=Infantry.palette(a),part=Infantry.detached(a,anim);
  // Different units with the same cloth and cut share their cels.
  const key='inclined:'+role+':'+pal[0]+':'+cut+part+':'+view+':'+anim.state+':'+anim.variant+':'+anim.frame+':'+anim.frames+':'+z+Motion.footKey(anim);
  const tile=art.figure(key,w*z,h*z,pixel,ctx=>{
   ctx.scale(z,z);ctx.translate(x,y);ctx.scale(size,size);
   const p=setPose(role,anim,view);
   p.light=role==='runner'||(cut===2&&role!=='sword');p.red=a.u.id===1;
   paint(ctx,p,pal,part)
  });
  drawCel(c,tile,-x,-y,w,h)
 }
 return {draw,origin,loose,setPose}
})();
const drawFootView=FootView.draw,footViewOrigin=FootView.origin;
