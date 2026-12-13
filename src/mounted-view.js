// A foreshortened shadow joins the small contact marks painted with the
// hooves. The caller mirrors the profile with the rest of the figure.
function drawMountShadow(c,dir){
 const angle=Math.min(dir,8-dir),end=angle===2?0:angle===0||angle===1?-1:1;
 const across=angle===2?1:angle%2?.707:0;
 const width=9+12*across,height=4.6-2.34*across;
 c.save();
 c.translate(-.7,-.79);
 c.rotate(end*across*.29);
 oval(c,'#563e2615',0,0,width+1.7,height+.44);
 oval(c,'#412c1b20',0,0,width*.93,height*.79);
 oval(c,'#3e2a1a16',0,0,width*.73,height*.49);
 c.restore()
}
// Assemble side, oblique, rear and front views from the same rider poses.
// The caller mirrors the assembled cel for the left-facing views.
const {drawRider,drawMountedView}=(()=>{
 const {K,ivory,pale,gold,red,iron,silver,skin,shade,brush,stroke,disc,wash,braid,
  knot,sleeve,fist,pose,portrait,fan,crest,breast,badge,outfit,rider,leg,lowerLeg,horse}=riderInk;
 const {sin,cos,PI}=Math;
 function litter(c,m,h){
  const motion=m.walk||m.gallop,step=motion?m.beat:0;
  const sway=step*1.4-.75*m.breathe;
  for(const s of [-1,1]){
   const x=s*21,y=-22+sway+s*step;
   for(const d of [-1,1]){
    let px=x+d*(step*6+1.5),foot=-1-(motion?Math.max(0,d*cos(m.cycle)*4):0);
    stroke(c,iron,2.5,x,y+10,(px+x)*.5+2,y+15,px,foot);
    for(let j=0;j<3;j++)line(c,'#cfb583',.44,px-1,foot-2-j,px+1.36,foot-1.5-j);
    line(c,ivory,.75,px,foot-1,px+2,foot-1);line(c,K,1.3,px-.7,foot,px+2.5,foot)
   }
   stroke(c,h[0],6.3,x,y+9,x+1,y+2);
   braid(c,x-2.86,y+2.58,6,5.75,h[0]);
   line(c,ivory,1.13,x-3.3,y+6.7,x+3.4,y+6.7);
   c.save();c.translate(x,y);c.scale(.77,.73);c.translate(-x,-y);disc(c,x+1,y-2.7,3.15,skin);poly(c,iron,x-4,y-4,x+1,y-8,x+7,y-4);
   poly(c,shade,x-1,y-4,x+1,y-.5,x-2,y-1.6);poly(c,skin,x+3.6,y-3.5,x+5,y-2.21,x+3.5,y-2);
   line(c,K,.35,x+1.5,y-3.67,x+3.17,y-3.47);oval(c,K,x+2.94,y-3,.33,.31);
   for(let j=-2;j<3;j++)line(c,'#a58b62',.27,x+1,y-7.47,x+1+j*1.88,y-4.77);
   line(c,gold,.36,x-3.5,y-4.49,x+6.4,y-4.49);
   line(c,K,.26,x+1.33,y-1.33,x+3.15,y-1.36);c.restore()
  }
  c.save();c.translate(0,-22+sway);c.rotate(step*.045);
  stroke(c,'#6a4330',1.76,-29,1.25,29,1.25);
  poly(c,K,-15,-16,13,-16,13,2,-15,2);
  poly(c,'#6e3025',-14,-16,12,-16,12,-1,-14,-1);
  line(c,gold,1.5,-14,0,-14,-17);line(c,gold,1.5,13,0,13,-17);
  c.save();c.translate(-1,-4);rider(c,m,h,true,true);c.restore();
  poly(c,K,-16,-7,16,-7,13,4,-13,4);
  poly(c,wash(c,0,-6,0,3,h[1],h[0],h[1]),-15,-6,15,-6,12,3,-12,3);
  for(const d of [-1,1]){
   for(let j=0;j<3;j++)knot(c,d*(5+j*3),-1,.94);
   line(c,pale,.41,14*d,-5,12*d,1,3*d,1)
  }
  line(c,gold,1.3,-14,-5,14,-5);line(c,gold,1,-12,2,12,2);mon(c,8,0,-1.3,3,ivory,h[0]);
  for(const x of [-21,21]){
   sleeve(c,h,x-2,1,x,6,x+4.6,.5);
   c.save();c.translate(x+4.6,.5);fist(c);c.restore()
  }
  c.restore()
 }
 function camp(c,m,h){
  const y=-13-m.signal*7;
  for(let d of [-1,1]){
   stroke(c,'#895437',1.8,-d*6,-1,d*6,-13);
   stroke(c,iron,3.3,d*3,y,d*7,-10,d*7,-2);
   braid(c,d*7-1.58,-10,3.16,7,h[0]);
   line(c,K,2.6,d*7,-1,d*7+3,-1);line(c,gold,.53,d*7,-.5,d*7+3,-.5)
  }
  stroke(c,red,2,-8,-13,8,-13);
  disc(c,0,-7,.88,gold);line(c,ivory,.26,-7,-13.35,7,-13.35);
  for(let i=-6;i<=6;i+=2)oval(c,pale,i,-12.72,.24,.25);
  c.translate(0,y);rider(c,m,h,true,true)
 }
 function mounted(c,m,h,f,hero){
  m.saddle=-5.6+1.13*m.beat*m.wind;
  c.translate(0,-23.7-m.lift-4*m.rear+11*m.fall);
  for(const front of [false,true])leg(c,m,f,front,false);
  for(const front of [false,true])leg(c,m,f,front,true);
  c.rotate(m.pitch);horse(c,m,f,h);
  c.translate(-1,m.saddle);rider(c,m,h,hero)
 }
 function drawRider(c,art,a,anim,pixel){
  if(a.fall&&a.role==='horse'&&anim.state==='fall')return unseat(c,art,a,anim,pixel,2);
  const {state,variant,frame,frames}=anim;
  const {home,hero,kit,id,h,coat,f}=outfit(a,state);
  const z=art.detail||2,key='rider/'+[kit,id,coat,home,state,variant,frame,frames,z].join('/')+Motion.footKey(anim);
  const tile=art.figure(key,88*z,70*z,pixel,g=>{
   g.scale(z,z);g.translate(44,66);g.lineCap='round';g.lineJoin='round';
   const m=pose(anim,id);m.stance=coat%2?1:-1;
   if(!hero){m.sway+=(coat-2)*.58;m.lean+=(coat-2)*.048}
   if(id===8)litter(g,m,h);
   else if(home)camp(g,m,h);
   else mounted(g,m,h,f,hero)
  });
  drawCel(c,tile,-44,-66,88,70)
 }
 // Project axial distance along the horse and transverse distance across
 // its flanks independently so all four feet keep distinct ground points.
 function hoof(c,m,f,front,flank){
  const {diag,depth}=m,sign=front?1:-1,forward=12*sign;
  const {reach,lift}=HorseGait.hoof(m,front,flank>0);
  const rear=front?m.rear:0;
  const step=forward+reach+sign*(m.stop?m.rise*2:0)+flank*m.stance*1.25;
  const x=forward*diag+4.45*flank*Math.abs(depth),y=depth*forward*.24-1;
  const tx=step*diag+flank*(4.7*Math.abs(depth)+1.3*sign);
  const ty=22.3+depth*step*.22-flank*diag*.66+m.lift+4*m.rear-
   lift*(m.gallop?7.3:4.3)-13*rear-9*m.fall;
  const fx=tx-(1.18-.85*lift)*diag,fy=ty-3;
  const kx=lerp(x,fx,.55)+sign*diag*((front?.54:1.98)+lift*3.67)+.32*flank;
  const ky=lerp(y,fy,front?.57:.62);
  const near=sign*depth>0||flank<0&&diag>0,col=near?f[0]:f[1];
  const sx=lerp(x,kx,.42)+(front?.28:2.38)*diag;
  const r=front?2.23:2.91;
  brush(c,col,[x-r,y,x-r,y+5,sx-2.13,y+6,kx-1.02,ky,
   kx-.92,ky+1.25,kx+.88,ky+1.24,kx+1.08,ky,
   sx+2.41,y+6,x+r,y+4,x+r,y,
   x+r,y-1,x-r,y-1,x-r,y],K,.26);
  lowerLeg(c,f,near,front,kx,ky,fx,fy,tx,ty,.58*lift*diag,diag,!lift&&!rear&&!m.fall);
 }
 function tail(c,m,f){
  const x=-13*m.diag,y=-3-3*m.depth;
  const sweep=(m.swish?5*m.beat-3:1.4*m.beat)-2-m.diag*(6+m.wind*5);
  const drop=15-m.wind*6-(m.buckle?6*m.fall:0);
  c.save();c.translate(x,y);
  brush(c,f[3],[-2,-2,-3,6,sweep-1,drop-5,sweep-2,drop,
   sweep+3,drop-3,4,9,1.6,-1,1,-3,-1,-3,-2,-2]);
  for(let j=0;j<7;j++)brush(c,null,[-1+j*.42,-2,-2+j*.64,6,sweep+1,drop-4,
   sweep-2+j*.66,drop+.5*sin(j)],j%2?K:'#c8b69170',.29);
  c.restore()
 }
 function neck(c,m,f){
  const {diag,depth}=m;
  const x=12*diag,y=-2+3*depth;
  const hx=(18+1.7*m.wind-2*m.turn)*diag+m.beat*.68+m.look*.9+(m.buckle?m.fall*8:0);
  const hy=-13.4+5.5*depth+m.sway-4*m.rear;
  brush(c,wash(c,x-5,y,hx+4,hy,f[1],f[0],f[2]),[x-6,y,
   x-4,y-8,hx-6,hy-3,hx,hy-3,hx+6,hy-3,x+6,y-3,x+5,y+3,
   x+4,y+6,x-5,y+7,x-6,y]);
  for(let j=0;j<7;j++){
   const n=j/7,px=lerp(x-4*diag,hx-2*diag,n),py=lerp(y-3,hy-3,n);
   brush(c,f[3],[px+2,py,px-1,py-3,px-4-m.wind,py+2,px-6*diag-m.wind,py+3,
    px-1,py+1,px+1,py+1,px+2,py],K,.19)
  }
  c.save();c.translate(hx,hy);c.rotate(m.beat*.04-(m.buckle?.64*m.fall:0));
  for(const d of [-1,1]){
   const tip=d*(3.24+m.ears*1.83);
   brush(c,f[0],[d*2,-1,tip,-2,tip*1.24,-5,tip,-6.27+m.ears,
    tip*.52,-5,d,-3,d,-1]);
   line(c,f[1],.51,d*2,-1,tip,-5+m.ears)
  }
  const nose=diag*7,ny=depth<0?3.2:8;
  brush(c,wash(c,-4,0,4,1,f[1],f[2],f[0]),[-3.98,1,-5,-5,3,-5,4,-1,
   4,2,nose+3,ny-2,nose+2,ny,nose+1,ny+2,nose-2,ny+2,nose-2.6,ny-1,
   nose-3,ny-2,-4,4,-3.98,1]);
  if(depth>0||diag){
   const muzzle=depth<0?ny-.3:ny;
   oval(c,f[1],nose,muzzle,2.23,1.49);
   line(c,ivory,.65,diag*2,-1,nose,muzzle-2.4);
   for(const side of [-1,1]){
    if(diag&&side===1)continue;
    oval(c,K,side*3+diag*4,.18,.86,.55);
    oval(c,pale,side*3.13+diag*4,.06,.2,.2);
    oval(c,K,nose+side*1.29,muzzle-.29,.39,.31)
   }
   stroke(c,red,.7,nose-2.6,ny-1.6,nose+2.4,ny-2)
  }
  stroke(c,red,.8,-3.82,-1.58,0,-1,3.74,-2);
  for(const s of [-1,1]){
   stroke(c,red,.59,3.5*s,-1.4,nose+2.3*s,ny-1.72);
   disc(c,3.4*s,-1.45,.5,gold)
  }
  if(depth<0)for(let j=0;j<5;j++){
   brush(c,f[3],[-3+j*.86,-2.8,-5+j,-3,-3+j,2,-4+j,5,
    -1+j,2,-1+j,-1,-2+j,-2.8],j%2?f[1]:K,.22)
  }
  c.restore();
  for(const d of [-1,1])brush(c,null,[hx+2*d+diag*6,hy+ny-1,hx+5*d,hy+ny+5,
   5*d,-3,d*4,-9],K,.56)
 }
 function crown(c,m,h){
  const {diag,id,depth}=m,front=depth>0;
  if(diag&&front){portrait(c,id,h,m.look>.5,m);return}
  c.save();c.scale(.8,.69);
  if(front){
   oval(c,shade,0,.27,3.56,3.52);oval(c,skin,.14,.25,3.13,3.32);
   for(const d of [-1,1]){
    line(c,K,.39,d*.65,-.42,d*2.28,-.72);oval(c,K,d*1.56,.04,.47,.28)
   }
   line(c,shade,.34,.2,.14,-.37,1.08,.44,1.14);line(c,K,.36,-1.06,1.9,.94,1.9);
   if([0,2,4,6,9].includes(id))poly(c,id===2||id===4?K:ivory,-2.53,1.97,0,2.6,2.56,2,0,id===9?6:4);
  }else braid(c,-5,-1,10,5.1,h[0]);
  if(id===8){
   brush(c,ivory,[-5,4,-8,-8,1,-10,5,-4,6,-2,5,2,5,4,2,3,-1,4,-5,4]);
   if(front){oval(c,skin,0,-.42,3.11,1.28);line(c,K,.46,-2,-.34,2,-.34)}
   line(c,pale,.33,-4,1.66,0,2.55,4,1.76)
  }else if(id===-2){
   oval(c,K,0,-2.8,4.4,3.1);line(c,ivory,1.54,-4.35,-1,4.2,-1.3);
   if(!front)line(c,ivory,1.1,0,-1,-3,3,1+m.beat,5)
  }else{
   const lacquer=id===1||h[0]==='#89382b'?h[0]:id===10?gold:iron;
   oval(c,K,0,-3,5,3.4);oval(c,lacquer,0,-3,4.6,3.06);
   for(let j=-2;j<=2;j++)line(c,'#ece0b164',.23,0,-6,j*2,-1.7);
   line(c,K,.99,-5,-1.3,0,-1.74,5,-1.35);
   if(id===2)for(const d of [-1,1])brush(c,K,[d*3,-3,d*7,-4,d*8,-8,d*9,-12,d*10,-7,d*8,-2,d*3,-2]);
   if(id===7||id===10)for(let j=-2;j<=2;j++)stroke(c,gold,1.12,0,-4,j*3,-10+Math.abs(j)*1.59);
   if(id===6||id===9){disc(c,0,-6,3.6,id===6?gold:iron);if(id===9)mon(c,9,0,-6,3,pale,iron)}
   crest(c,id,diag);
   if(!front){
    braid(c,-5,-1.5,10,5.38,id===6?'#303e57':h[0]);
    if(id===5)for(let j=-4;j<=4;j++)line(c,j%2?K:'#463d36',.88,j,-4,j+sin(j),4.2)
   }
  }
  c.restore()
 }
 function torso(c,m,h,hero){
  const {id,diag,depth}=m,front=depth>0;
  c.save();c.rotate(m.lean*diag*.81+(m.v-1)*.025);
  const fore=diag*3;
  const hem=4+m.beat*.7,dx=-(2+8*m.wind)*diag;
  if(hero||!front){
   brush(c,h[2],[-5,-12,-9,-8,dx-8,hem-4,dx-8,hem,
    dx-3,hem-2,dx+4,hem+3,dx+8,hem-1,4,-5,8,-10,4,-12]);
   line(c,pale,.45,dx-7,hem-1.35,dx,hem-1,dx+7,hem-1.9)
  }
  stroke(c,h[1],5,0,-11,0,-14);
  breast(c,h,id,-4.9,-12,9.8,9.4);
  line(c,pale,1,-5,-2.63,5,-2.63);knot(c,fore,-2.4,.65);
  if(!front&&hero){
   poly(c,h[2],-5,-12,5,-12,dx+6,1,dx-6,2);
   badge(c,id,h,dx*.4,-6.9,2.75)
  }
  for(const d of [-1,1]){
   const raised=d===1?m.signal||m.attack&&m.rise||m.rally:0;
   const x=d*(4+5*raised)+fore,y=-5-depth*2-12*raised;
   sleeve(c,h,d*5,-10,d*(7+1.8*raised),-4-6*raised,x,y);
   c.save();c.translate(x,y);
   if(d===1){
    if(m.attack){
     c.rotate([-.42+m.rise*.76,-1+m.rise*1.4,-1.14+m.q*2.7,1.2-m.q*2.1][m.v]);
     brush(c,ivory,[.13,-.45,6,-.65,11,-.64,14,-1.76,11,-.35,6,.7,0,.53],K,.43)
    }else if(hero&&m.signal)fan(c,.26)
   }
   fist(c);c.restore();
   c.save();c.translate(d*5,-11.34);c.rotate(-d*.26);
   braid(c,-2,0,4.16,5.54,id===10?h[2]:h[0]);c.restore()
  }
  c.translate(.8*diag-m.look*1.46,-14.5-.3*m.breath+.31*cos(m.cycle));
  c.rotate(m.beat*.05-.23*m.look);crown(c,m,h);
  c.restore()
 }
 // The knees take the weight first. As the quarters settle the hooves
 // leave their original contacts, tuck under the belly and touch down.
 function foldedLeg(c,m,f,front,flank){
  const sign=front?1:-1,near=flank<0;
  const q=easing((m.q-(front?0:.5))/.5),lift=sin(PI*q);
  const x=sign*11*m.diag+4.45*flank*Math.abs(m.depth);
  const y=2.8*sign*m.depth;
  const ground=m.height+y-.45-(near?0:1.1);
  const tx=x+lerp(sign*m.diag+flank*2.2*m.stance,-sign*(5+flank)*m.diag,q);
  const ty=ground-2.4*lift;
  const fx=tx-1.2*m.diag,fy=ty-2.85;
  const kx=x+sign*(front?7.2:6.3)*q*m.diag+flank*(1.1+3*q*Math.abs(m.depth));
  const ky=lerp(y,ground-1.25,.5+.49*q);
  const col=near?f[0]:f[1],r=front?2.5:3.35;
  brush(c,col,[x-r,y,x-r,y+4,kx-1.5,ky-2,kx-1,ky,
   kx-.8,ky+1.1,kx+.94,ky+1,kx+1,ky,kx+2,ky-3,x+r,y+5,x+r,y,
   x+r,y-2,x-r,y-2,x-r,y]);
  lowerLeg(c,f,near,front,kx,ky,fx,fy,tx,ty,.42*lift,m.diag,q===0||q===1)
 }
 function unseat(c,art,a,anim,pixel,angle){
  const {kit,id,h,coat,f}=outfit(a,anim.state),z=art.detail||2;
  const key='unseat/'+[kit,id,coat,anim.frame,anim.frames,angle,z].join('/');
  const tile=art.figure(key,82*z,68*z,pixel,g=>{
   g.scale(z,z);g.translate(41,58);g.lineCap='round';g.lineJoin='round';
   const m=pose(anim,id),side=angle===2;
   m.diag=side?1:angle%2?.707:0;
   m.depth=side?0:(angle>2?1:-1)*(m.diag?.707:1);
   m.buckle=true;m.stance=coat%2?1:-1;
   m.fall=easing(m.q/.91);m.lean=0;m.saddle=-5.6;
   m.height=lerp(side?23.7:23.1,10,m.fall);
   m.sway=(side?9.6:10-5.5*m.depth)*m.fall;
   g.save();
   if(side){
    g.translate(0,-m.height);
    for(const flank of [1,-1])for(const front of [false,true])foldedLeg(g,m,f,front,flank);
    g.rotate(.13*sin(PI*m.fall));horse(g,m,f,h)
   }else mount(g,m,h,f,false);
   g.restore();
   // The rider rolls clear of the saddle a beat after the forelegs give.
   // Keep his coat and helmet, with both boots free of the stirrups.
   const drop=easing((m.q-.12)/.88),roll=easing(m.q),kick=sin(PI*drop);
   g.save();g.translate(-m.diag-9*roll,lerp(-29,-4.3,drop)-1.2*kick);
   for(const s of [-1,1]){
    const knee=lerp(5*m.diag+s*3,7+s,roll),bend=lerp(4,-2+3*s,roll)-3*kick;
    const x=lerp(2*m.diag+s*4,14-s*2,roll),y=lerp(10,1+s*2,drop)-4*kick;
    stroke(g,iron,2.6,0,0,knee,bend,x,y);
    stroke(g,h[0],4.4,0,0,knee,bend);
    line(g,pale,.45,knee,bend,x,y);
    stroke(g,iron,1.88,x,y,x+3,y-roll);
    knot(g,knee,bend,.8)
   }
   g.rotate(-1.5*roll);
   braid(g,-4.6,-2.8,9.2,4.7,h[0]);
   if(side)rider(g,m,h,false,true);
   else torso(g,m,h,false);
   g.restore();
   if(m.depth>0&&m.q<.5){g.translate(0,-m.height);neck(g,m,f)}
  });
  drawCel(c,tile,-41,-58,82,68)
 }
 function mount(c,m,h,f,hero){
  const {diag,depth}=m,back=depth<0;
  c.translate(0,m.buckle?-m.height:-23.1-m.lift-4*m.rear+9*m.fall);
  if(!back)tail(c,m,f);
  const foot=m.buckle?foldedLeg:hoof;
  for(const front of [back,!back])for(const d of [1,-1])foot(c,m,f,front,d);
  if(back)neck(c,m,f);
  const span=8.25+diag*9;
  oval(c,K,0,0,span+.38,9.23);
  oval(c,wash(c,0,-8,0,8,f[2],f[0],f[1]),0,0,span,8.91);
  for(const s of [-1,1]){
   const x=s*12*diag;
   oval(c,wash(c,x-3,-5,x+2,6,f[2],f[0],f[1]),x,s*depth*2.7,6.12,6.74);
   brush(c,null,[x-4,-.6,x-4,4,x,6,x+3,3.8],f[2],.51)
  }
  const gear=span-.65;
  stroke(c,red,.72,-gear,-1,0,2,gear,-1);
  for(const d of [-1,1]){
   const x=d*(6+2*diag);
   if(m.buckle){
    stroke(c,h[1],.86,x*.76,-5,x,4);
    line(c,pale,.54,x-1.6,3,x-1.6,5,x+1.6,5,x+1.6,3,x,2,x-1.6,3);
    continue
   }
   poly(c,h[1],x-2,-5,x+2,-5,x+3,6,x-2.5,7);
   stroke(c,h[0],2.8,x*.76,-5,x+diag*3,-2,x,5);
   line(c,pale,.54,x-1.64,3,x-1.64,6,x+2,6,x+2,3);
   braid(c,x-2,-5.7,4,5,h[0]);
   if(hero)knot(c,d*gear*.8,-.32,.82)
  }
  if(back)tail(c,m,f);
  if(!m.buckle){
   c.save();c.translate(-diag,-5.6+m.beat*m.wind);torso(c,m,h,hero);c.restore()
  }
  if(!back&&(!m.buckle||m.q>=.5))neck(c,m,f)
 }
 function bearer(c,m,h,d,step){
  const x=d*(5+19*m.diag),y=d*m.depth*4;
  c.save();c.translate(x,y);
  for(const side of [-1,1]){
   const foot=side*(2.4+step*4),heel=-1-Math.max(0,side*step*4);
   stroke(c,iron,2.36,0,-12,foot*.43+1.1,-7,foot,heel);
   for(let i=1;i<4;i++)line(c,pale,.37,foot-1,heel-i,foot+1,heel-i-.5);
   stroke(c,K,1.22,foot-.5,heel,foot+1.9,heel);line(c,ivory,.38,foot,heel-.51,foot+1.63,heel-.57)
  }
  braid(c,-3,-20,6,9,h[0]);line(c,ivory,.85,-3,-14,3,-14);
  disc(c,0,-22,2.62,m.depth>0?skin:K);
  if(m.depth>0){
   line(c,K,.28,-1.4,-22,-.46,-22);line(c,K,.28,.52,-22,1.48,-22);
   line(c,shade,.33,-.66,-20.69,.71,-20.69)
  }
  poly(c,iron,-4.7,-22.84,0,-27.1,4.9,-22.64);
  for(let i=-2;i<=2;i++)line(c,pale,.22,0,-26.7,i*1.84,-23.23);
  const gripY=-21+m.diag+step-.66*y;
  sleeve(c,h,-2,-19,-4,-15,-4.62,gripY);
  c.save();c.translate(-4.62,gripY);fist(c);c.restore();
  line(c,shade,.44,-3,-16,0,-17,3,-16.3);c.restore()
 }
 function seat(c,m,h,home){
  const step=m.walk||m.gallop?m.beat:0;
  const y=home?-13:-24+step,front=m.depth>0?1:-1;
  if(home){
   for(const d of [-1,1]){
    stroke(c,'#845939',1.6,-d*6,-1,d*6,-13);
    stroke(c,iron,3.3,d*3,y,d*7,-10,d*7,-2);braid(c,d*7-1.58,-10,3.16,7,h[0]);
    line(c,K,2.6,d*7,-1,d*7+2,-1)
   }
   stroke(c,red,2,-8,-13,8,-13);
  }else{
   bearer(c,m,h,-front,step);
   stroke(c,'#764932',1.79,-11-m.diag*20,y+3-4*m.depth,11+m.diag*20,y+3+4*m.depth);
   poly(c,'#683427',-10,y-8,10,y-8,10,y+2,-10,y+2);
   for(const s of [-1,1])stroke(c,gold,.85,s*10,y-8,s*10,y+3)
  }
  c.save();c.translate(0,y-m.signal*(home?7:0));torso(c,m,h,true);c.restore();
  if(!home){
   const edge=9+m.diag*6;
   poly(c,K,-edge,y-1,edge,y-1,edge-1,y+8,-edge+1,y+8);
   line(c,gold,.93,-edge,y,edge,y);line(c,pale,.76,-edge+1,y+7,edge-1,y+7);
   for(const d of [-1,1])for(let i=4;i<edge-1;i+=2.5)knot(c,i*d,y+3,.82);
   mon(c,8,0,y+3.5,2.7,ivory,K);bearer(c,m,h,front,step)
  }
 }
 // Left/top padding from the feet, width and height, in logical pixels.
 // Each row pairs axial and oblique ink envelopes. Keep separate boxes for
 // extended gestures, the litter and the smaller seated camp pose.
 const boxes={
  seat:[[11,40,24,42],[14,40,29,42]],
  order:[[11,51,30,53],[14,51,40,53]],
  litter:[[15,55,33,61],[29,53,61,59]],
  litterAttack:[[15,50,41,56],[29,51,61,57]],
  idle:[[14,56,27,60],[28,56,53,60]],
  normal:[[14,59,27,65],[25,59,51,64]],
  attack:[[12,59,38,65],[25,59,56,64]],
  signal:[[14,64,33,68],[22,65,51,69]]
 };
 function drawMountedView(c,art,a,anim,pixel,dir){
  if(dir===2||dir===6)return drawRider(c,art,a,anim,pixel);
  if(a.fall&&a.role==='horse'&&anim.state==='fall')return unseat(c,art,a,anim,pixel,Math.min(dir,8-dir));
  const {state,variant,frame,frames}=anim;
  const {home,hero,kit,id,h,coat,f}=outfit(a,state);
  const z=art.detail||2,angle=Math.min(dir,8-dir);
  const box=home?(state==='signal'?boxes.order:boxes.seat):
   id===8?(state==='attack'?boxes.litterAttack:boxes.litter):
   state==='attack'?boxes.attack:state==='signal'?boxes.signal:
   state==='idle'?boxes.idle:boxes.normal;
  let [x,y,w,height]=box[angle%2];
  if(anim.gait){x+=4;y+=3;w+=8;height+=6}
  if(!home&&id!==8)height+=2;
  const key='turned/'+[kit,id,coat,home,state,variant,frame,frames,z,angle].join('/')+Motion.footKey(anim);
  const tile=art.figure(key,w*z,height*z,pixel,g=>{
   g.scale(z,z);g.translate(x,y);g.lineCap='round';g.lineJoin='round';
   const m=pose(anim,id);m.stance=coat%2?1:-1;
   m.diag=angle%2?.707:0;m.depth=(angle>2?1:-1)*(m.diag?.707:1);
   if(id===8||home)seat(g,m,h,home);
   else mount(g,m,h,f,hero)
  });
  drawCel(c,tile,-x,-y,w,height)
 }
 return {drawRider,drawMountedView}
})();
