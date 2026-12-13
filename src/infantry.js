// Small, articulated byobu figures. The feet are the origin and face right.
// Each cut shares cels across soldiers, independent of elapsed time and facing.
const Infantry = (() => {
 const cloth = [
  // lacquer, shade, edge, trousers, sash
  ['#393a3b','#222326','#666361','#d6cbb0','#dcd7c6'],
  ['#963d2e','#58281f','#c4684c','#c6b198','#dfd4b7'],
  ['#393838','#222223','#69645b','#8c7e69','#994332'],
  ['#544337','#312923','#8a755e','#d3c3a6','#333b44'],
  ['#34433a','#232a25','#696f5b','#954a33','#dbcfb5'],
  ['#51473c','#302923','#917e64','#536253','#36362e'],
  ['#343c42','#20272b','#616967','#768086','#d0bd94'],
  ['#503731','#302421','#8c6950','#d6c6a5','#b59c73']
 ];
 const colors = [0,1,5,6,2,7,6,4,7,6,3];
 const clothFor=id=>colors[id]??supportOf(id).foot;
 const ink='#362d27',skin='#d5b28e',shadow='#99684e',thread='#bda47a',iron='#2f2f2e';
 // A common company colour under three cuts of clothing. Reuse these cels
 // across ranks rather than creating a new set of frames for each actor.
 const outfits=cloth.map(([coat,shade,edge,hakama,sash])=>[
  [coat,shade,edge,hakama,sash,coat===cloth[1][0]?coat:shade],
  [coat,shade,edge,shade,sash,'#d9d1bf'],
  [coat,shade,edge,'#c3b390',hakama,coat===cloth[4][0]?'#37513e':'#425261']
 ]);
 // The longer skeleton uses the existing field scale, foot pivot and hit area.
 const stature=.9;
 const lift=[0,.43,1,1,.89,.54,.28,.08],strike=[0,-.25,-.46,.57,1,.85,.44,.11];

 // The pose solver is also the source of the ranged effect attachment points.
 function pose(role,{state,variant:v,frame:f,frames,gait,foot}){
  const t=f/frames,phase=t*TAU,w=sn(phase),b=cs(phase),pulse=sn(Math.PI*(f+.3)/frames);
  const idle=state==='idle',action=state==='attack',hit=state==='react';
  const retreat=state==='retreat',walk=state==='walk'||state==='run'||retreat,run=state==='run'||gait===2;
  const shot=action&&(role==='bow'||role==='gun');
  const size=role==='sword'?1.13:role==='runner'||role==='bow'?.9:1;
  const beat=state==='signal'?w:0;
  let x=0,lower=.46*w,lean=1.4,bend=0,tilt=.06*b,look=1,spread=4,reach=0,raise=0;
  let arm=0,kneel=0,kick=0,step=0,air=0;
  if(walk){
   step=(retreat?-1:1)*b*(run?11.6:7.6);
   lean=retreat?-1.5:run?6.5:3.3;
   lower=(run?2:1.2)*(1-Math.abs(w));air=run?Math.max(0,Math.abs(w)-.7)*4:0;
   tilt+=run?.16:0;arm=b*(run?7:5);spread=1;
  }else if(idle){
   const q=.16+(1-b)*.42;
   if(v===1){
    if(role==='spear'){x=1.4*w;lean-=1.8*q;arm=2*q}
    if(role==='bow'){lean+=2.4*q;tilt-=.38*q;arm=8*q}
    if(role==='gun'||role==='flag')kneel=q;
    if(role==='sword'){raise=3*q;arm=3*w;lean-=1.8*q}
    if(role==='drum'||role==='runner'){arm=3*w;tilt+=.24*q;lean-=1.7*q}
   }
   if(v===2){
    if(role==='sword'){lower+=4*q;lean+=3*q}
    else if(role==='gun'){raise=2.6*q;lean-=1.8*q;tilt-=.25*q;arm=2*w}
    else{look=b<-.01?-1:1;lean-=2.8*q;tilt-=.22*q}
   }
   if(v===3){
    if(role==='bow'){lower+=4*q;lean+=1.7*q}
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
   lean+=reach*(v===1?1.1:4);spread+=lift[f]*(v===1?5.5:4.4);
   lower+=lift[f]*(v===1?4:2.4);tilt=.24*reach;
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
  // Do not change the gesture clock (w, b) or its hand positions.
  const legs=gait?foot*TAU/8:phase;
  if(gait){
   kneel=0;spread=1;step=cs(legs)*(run?11.6:7.6);
  }
  lower+=9.5*kneel;
  const y=-16.8+lower-air,sx=x+lean,sy=y-10.6+Math.abs(lean)*.3-raise*.38;
  return {role,v,f,state,x,y,sx,sy,w,b,look,tilt,bend,reach,arm,step,spread,kick,air,walk:walk||!!gait,legWave:gait?sn(legs):w,run,kneel,raise,size,action,hit};
 }

 // Ink outlines are deliberately finer than the stitching on the outer edge.
 function edge(c,fill,width=.24){
  c.closePath();c.fillStyle=fill;c.fill();c.lineWidth=width;c.strokeStyle=ink;c.stroke()
 }
 function contour(c,color,...points){
  poly(c,color,...points);c.lineWidth=.24;c.strokeStyle=ink;c.stroke()
 }
 function wash(c,x,y,X,Y,a,b,d){
  const g=c.createLinearGradient(x,y,X,Y);
  g.addColorStop(0,a);g.addColorStop(.64,b);g.addColorStop(1,d);return g
 }
 function fold(c,color,width,x,y,cx,cy,X,Y){
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(cx,cy,X,Y);
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 // Transform into a bone's longitudinal coordinates without scaling the brush.
 function joint(c,x,y,X,Y){
  c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x)-Math.PI/2);
  return Math.hypot(X-x,Y-y)
 }
 function lamellae(c,pal,r,h,rows,flare){
  const [coat,dark,light]=pal;
  const tall=h/rows;
  for(let i=0;i<rows;i++){
   const y=tall*i,a=r+flare*i/rows,b=r+flare*(i+1)/rows;
   c.beginPath();c.moveTo(-a,y);c.lineTo(a,y-.16);c.lineTo(b,y+tall);
   c.quadraticCurveTo(.14,y+tall+.55,-b,y+tall+.18);edge(c,coat,.24);
   poly(c,dark,-a,y,-.2*a,y+.09,.13*b,y+tall,-b,y+tall+.18);
   fold(c,light,.15,-b+.27,y+tall-.23,0,y+tall+.06,b-.2,y+tall-.38);
   if(c.canvas.width>150){
    for(let j=-2;j<=2;j++){
     const x=b*j*.39;
     line(c,j%2?light:thread,.17,x-.15,y+.12,x+.17,y+tall*.54,x+.07,y+tall*.84);
     line(c,dark,.11,x+.24,y+.16,x+.5,y+tall*.82)
    }
   }else for(let j of [-1,1])line(c,thread,.29,b*j*.71,y+.12,b*j*.76,y+tall*.6)
  }
  fold(c,thread,.26,-r,-.05,0,-.47,r,-.18);
  for(const j of [-1,1]){
   oval(c,thread,j*(r-.31),.26,.23,.21);
   line(c,'#a38a5e',.18,r*j,.3,(r+flare)*j,h-.26)
  }
 }
 function leg(c,p,pal,sign){
  const [,dark,light,trouser]=pal;
  const lift=p.walk?Math.max(0,-sign*p.legWave)*(p.run?7.2:4.7):sign<0?p.kick:0;
  const ax=p.x+sign*1.4,ay=p.y-.3;
  let fx=sign*(p.spread+p.step),fy=-1-lift-p.air;
  let kx=(ax+fx)*.5+1.35+lift*.7,ky=(ay+fy)*.5+.25;
  if(p.kneel){
   const high=sign>0;
   if(p.state!=='idle')fx=lerp(fx,p.x+(high?8:-9),p.kneel);
   kx=lerp(kx,p.x+(high?7:-2),p.kneel);
   ky=lerp(ky,high?-7:-2,p.kneel);
  }
  if(p.bend){
   const down=p.bend/1.45;
   fx=lerp(fx,sign*2.5,down);fy=lerp(fy,sign>0?5:8,down);
   kx=lerp(kx,sign>0?6:1,down);ky=lerp(ky,-.8,down)
  }
  const d=joint(c,kx,ky,fx,fy);c.scale(.81,1);
  contour(c,wash(c,-2,0,2,0,ink,light,dark),-1.9,-.6,1.6,-.65,1.29,d*.42,.92,d,-1.08,d,-1.63,d*.4);
  for(let s=-1;s<=1;s++)line(c,dark,.22,1.06*s,0,.68*s,d);
  for(let q of [.25,.67]){
   fold(c,ink,.55,-1.5,q*d,0,q*d+.77,1.37,q*d+.31);
   fold(c,thread,.24,-1.5,q*d-.08,0,q*d+.67,1.37,q*d+.23);
   line(c,'#ece0c0',.21,-1.1,q*d,-1.7,q*d+1,-1.74,q*d+.45)
  }
  c.restore();
  c.save();c.translate(fx,fy);c.rotate(lift*.084);c.scale(.88,1);
  contour(c,dark,-1.08,-1.4,.96,-.88,1.84,-.4,2.82,-.32,3,.39,2.36,.68,-1.19,.78);
  line(c,ink,.71,-1.25,.86,.26,1,2.58,.79,3,.53);
  line(c,'#c8b692',.35,-1.28,.75,.26,.91,2.5,.68,2.95,.47);
  line(c,thread,.28,-.97,-.61,.7,.51,1.46,-.38,1.86,.62);
  c.restore();
  const L=joint(c,ax,ay,kx,ky),r=p.size*2.96;
  c.beginPath();c.moveTo(-r,-.55);c.quadraticCurveTo(-r*1.18,L*.41,-r,L*.7);
  c.bezierCurveTo(-r-.7,L+1.41,1.77,L+2.08,1.92,L+.86);
  c.quadraticCurveTo(3.55,L+.32,2.8,L*.44);c.lineTo(r,.64);
  edge(c,wash(c,-r,0,r,0,dark,trouser,sign>0?trouser:dark));
  for(let j=-1;j<=1;j++){
   fold(c,ink,.17,j*r*.6,-.1,j*1.36,L*.64,1.2*j-.71,L+.58);
   fold(c,trouser,.31,j*r*.6+.42,1,j*1.36+.32,L*.5,1.2*j-.29,L+.34)
  }
  line(c,dark,.23,2.52,L*.63,1.18,L-.08,2.37,L-.18);
  line(c,'#624a37',.19,-r,L*.68,-r+.92,L-.57,-r+.23,L-.44);
  c.restore()
 }
 function head(c,p,pal){
  const [coat,dark,light,,sash]=pal;
  c.save();c.translate(p.sx+p.look*.87,p.sy-3.34);c.scale(p.look*.705,.71);c.rotate(p.tilt);
  // Profile, ear, temple and cheek. Let a little of the paper show through.
  c.beginPath();c.moveTo(-2.3,-2.61);c.quadraticCurveTo(0,-4.14,2.8,-2.4);
  c.lineTo(3.16,-.46);c.lineTo(4.04,.63);c.lineTo(3.31,.79);
  c.lineTo(3.2,1.48);c.lineTo(3.45,1.86);c.lineTo(3.13,2.14);
  c.quadraticCurveTo(3.22,3.18,2.41,3.21);c.lineTo(.77,3.05);c.lineTo(.25,4.55);
  c.lineTo(-2.77,3.1);edge(c,wash(c,-2.5,0,3,.25,'#a46547',skin,'#e5cdad'),.23);
  poly(c,'#ae785a',-.65,.84,1.2,2.67,2.32,3.13,.73,2.98,-.41,3.8,-1.2,2.12);
  fold(c,ink,.32,1.05,-.91,1.46,-1.36,2.74,-.65);
  line(c,ink,.21,1.42,-.02,2.17,-.26,2.72,-.09);oval(c,ink,2.29,.03,.23,.3);
  line(c,shadow,.15,2.74,.04,3,.63,2.75,.78,3.24,.73);
  line(c,'#813a29',.25,2.19,1.65,2.79,1.55,3.27,1.72);
  line(c,cream,.17,2.44,2.31,2.95,2.33);
  if(p.role==='gun'||p.role==='sword'){
   fold(c,ink,.28,1.19,1.84,1.87,1.15,3.13,1.25);
   for(let j=0;j<5;j++)line(c,ink,.16,1.46+j*.28,2.73,1.34+j*.26,3.18+.13*j)
  }
  c.beginPath();c.moveTo(.58,-1.92);c.lineTo(.35,.87);c.lineTo(-.15,.41);
  c.lineTo(-1.28,2.49);c.bezierCurveTo(-5,2.65,-4.74,-2,-3.45,-3.86);
  c.quadraticCurveTo(.73,-6.65,3.01,-2.36);edge(c,'#332726');
  for(let i=0;i<4;i++)fold(c,'#68503e',.18,-3.87+i*.69,-.69,-3.51+i*.62,1.24,-2.15+i*.37,2);
  oval(c,skin,-.71,.42,.74,.92);fold(c,'#9a533d',.24,-1.21,.46,-.78,-.42,-.52,.8);
  if(p.role==='runner'||p.role==='bow'||p.role==='drum'||(p.light&&p.role==='spear')){
   const trail=(p.walk?2:.72)*p.w;
   oval(c,ink,-3.98,-2.94,1.4,1.5);
   fold(c,'#82705b',.22,-5.22,-2.92,-4.59,-4.05,-3.61,-4.03);
   for(let d of [1,-1]){
    const f=trail*d;
    c.beginPath();c.moveTo(-3,-1.92);c.bezierCurveTo(-7,-.1,-6,3*f-.77,-11.6,f-d*1.6);
    c.lineTo(-12.6,f-d*1.6+.9);c.bezierCurveTo(-9,3*f+2,-6.94,.93,-3,-.68);edge(c,sash,.18);
    fold(c,'#a98b63',.17,-4,-.98,-7.5,1.51,-10,f-d*.75)
   }
   c.beginPath();c.moveTo(-4.84,-1.94);c.quadraticCurveTo(-.81,-3.83,3.19,-2.71);
   c.lineTo(3.53,-1.27);c.quadraticCurveTo(.2,-1.81,-4.42,-.31);edge(c,sash,.22);
   fold(c,'#b59973',.15,-4.14,-1.41,-.97,-2.47,.93,-2.11);
   oval(c,coat,2.19,-2,.6,.66)
  }else if(p.role==='sword'){
   c.save();c.translate(-3.27,-1.73);c.rotate(.29);lamellae(c,pal,2.04,4.72,3,1.44);c.restore();
   oval(c,wash(c,-4,-5,4,-2,dark,light,coat),-.88,-3.15,4.7,3.42);
   for(let j=-2;j<=2;j++)fold(c,ink,.27,-.89,-6.5,j*1.84,-5.69,j*2-1,-2.29);
   contour(c,iron,-5.51,-2.26,2.73,-3.11,5.14,-1.88,1,-1.66,-4.5,-.92);
   line(c,thread,.23,-5.1,-1.28,1.51,-1.95,4.82,-2);
   c.beginPath();c.moveTo(2.37,-2.56);c.quadraticCurveTo(-2.91,-2.75,-.67,-9.3);
   c.quadraticCurveTo(-.64,-6.54,2.04,-5.47);c.quadraticCurveTo(5.19,-6.48,5.17,-9.62);
   c.quadraticCurveTo(6.8,-3.14,2.37,-2.56);edge(c,wash(c,-.96,-9,4,-5,'#83572a','#ceac65','#a86e2d'));
   oval(c,thread,2.17,-4.53,.76,.65)
  }else{
   const r=p.role==='spear'?7.55:6.66;
   const hat=coat===cloth[1][0]?coat:'#433f3c';
   c.beginPath();c.moveTo(-r,-.92);c.quadraticCurveTo(-4.6,-2.6,-1.45,-6.55);
   c.quadraticCurveTo(1.6,-4.44,r,-2.33);c.quadraticCurveTo(-.33,-1.31,-r,-.92);
   edge(c,wash(c,-r,-2,r,-3,iron,hat,'#8b6e4b'));
   for(let j=-2;j<=2;j++)fold(c,'#c89e68',.16,-1.41,-6.43,j*1.09-1.6,-3.67,j*2.66,-1.97-.32*j);
   fold(c,ink,.64,-r,-.95,-.17,-1.38,r,-2.31);
   fold(c,thread,.23,-r,-.95,-.17,-1.38,r,-2.31);
   oval(c,thread,-1.45,-6.5,.69,.31);
   oval(c,thread,2.66,-3.05,.72,.69);oval(c,iron,2.66,-3.05,.34,.3);
   fold(c,ink,.41,-2.55,-.91,-.43,3.76,2.58,3.38);
   fold(c,thread,.2,-2.36,-.91,-.42,3.42,2.88,3.23)
  }
  c.restore()
 }
 function trunk(c,p,pal){
  const [coat,dark,light,,sash,sleeve]=pal;
  const {sx,sy,x,y,size}=p;
  const r=3.96*size;
  contour(c,dark,sx-r,sy-1.5,sx+r,sy-1.5,x+r,y+1,x-r,y+1);
  c.save();c.translate(sx,sy);c.transform(1,0,(x-sx)/(y-sy),1,0,0);
  if(p.light)contour(c,sleeve,-r,0,r,0,r-.54,y-sy,-r+.54,y-sy);
  else lamellae(c,pal,r-.12,y-sy-.11,4,-.57);
  contour(c,sash,-2.5,-1.37,-1.06,-2.03,1.04,-.5,2.35,-1.79,3.07,-1.25,.88,1.4);
  line(c,ink,1.09,-3.6,-1.34,.98,1.74,3.61,-1.33);
  line(c,thread,.47,-3.6,-1.34,.98,1.74,3.61,-1.33);
  fold(c,sash,.27,3.5,-1.15,3,1,1.49,1.42);c.restore();
  for(let s of [-1,1]){
   c.save();c.translate(x+s*r*.49,y-.31);
   const swing=-(p.walk?2.48:.74)*p.w-.72+s*(p.run?.87:0);
   c.transform(1,-s*.06,(s*.85+swing)/5,1,0,0);
   if(p.light){
    const w=r*.54,h=5.4+.6*s;
    contour(c,coat,-w,0,w,0,w+1,h,-w-1,h-.4);
    fold(c,dark,.34,-w*.4,0,0,h*.75,-w,h-.4);
    line(c,light,.32,-w-1,h-.9,w+1,h-.5)
   }else lamellae(c,pal,r*.5,5.04+.4*s,3,.89);
   c.restore()
  }
  const silk=wash(c,0,y-1.45,0,y+.21,'#ae8763',sash,'#9a744d');
  contour(c,silk,x-4.65,y-1.21,x+4.49,y-1.72,x+4.51,y-.19,x-4.53,y+.48);
  fold(c,'#795c44',.2,x-4.1,y-.79,x+.76,y-.31,x+4.13,y-1.08);
  const tail=4*p.bend+(p.walk?0:p.light?4:2);
  for(let i of [-1,1]){
   const v=y+1.7*p.w*i;
   c.beginPath();c.moveTo(x-4,y-.96);c.bezierCurveTo(x-8,y+i,x-9+tail,v+i*2,x-14+tail,v+i);
   c.lineTo(x-14.5+tail,v+i+.97);c.bezierCurveTo(x-9.6+tail,v+i*3,x-6,y+i+1,x-4,y+.55);
   edge(c,sash,.22);
   fold(c,'#a68464',.2,x-4.77,y,x-9+tail,v+2.5*i,x-13+tail,v+i+.3)
  }
  oval(c,thread,x-4.46,y,.74,.64)
 }

 // Draw the fingers in wrist space, then the cuff, sleeve folds and lacing.
 function arm(c,p,pal,hx,hy,near){
  const [,dark,light,,,sleeve]=pal;
  const ax=p.sx+(near?-2.35:2.3),ay=p.sy+1,dx=hx-ax,dy=hy-ay;
  const span=Math.hypot(dx,dy)||1;
  const arc=Math.min(5.55,Math.sqrt(Math.max(0,43-span*span*.25)));
  const ex=ax+.5*dx-dy/span*arc,ey=ay+.5*dy+Math.abs(dx/span)*arc;
  const d=joint(c,ex,ey,hx,hy);c.scale(.83,1);
  contour(c,wash(c,-1,0,1.7,0,dark,light,iron),-1.68,-.31,1.48,-.7,1.16,d-.36,-.93,d-.36);
  for(let j of [-1,0,1])line(c,dark,.15,1.11*j,0,.68*j,d-1.09);
  for(let u of [.28,.73])fold(c,thread,.21,-1.27,d*u,0,d*u+.43,1.19,d*u-.14);
  c.translate(0,d);
  c.beginPath();c.moveTo(-.96,-1.43);c.lineTo(.96,-1.15);
  c.quadraticCurveTo(1.67,-.37,1.11,.82);c.lineTo(.47,1.25);c.lineTo(-.71,1.2);
  c.quadraticCurveTo(-1.76,.71,-.96,-1.43);edge(c,skin,.23);
  for(let j=-1;j<2;j++)line(c,'#8f5132',.16,-.48+.51*j,.18,.18+.51*j,1.03);
  fold(c,'#754531',.23,.86,-.77,.02,.26,-.71,-.06);
  c.restore();
  const L=joint(c,ax,ay,ex,ey);
  c.beginPath();c.moveTo(-1.84,-1);c.bezierCurveTo(-2.73,L*.41,-2.83,L,-2.02,L+.65);
  c.lineTo(-2.34,L+1.21);c.quadraticCurveTo(-.56,L+2.21,1.96,L+.63);
  c.lineTo(1.76,L-.3);c.lineTo(2.43,L-.96);c.lineTo(1.59,-1.17);
  edge(c,wash(c,-2.41,0,2,0,dark,sleeve,sleeve));
  fold(c,dark,.34,-2,L+.4,-.47,L-1.51,1.84,L-1.37);
  fold(c,light,.25,-1.59,L+.86,-.47,L-.93,1.84,L-.91);
  fold(c,dark,.32,-2.22,L-1.31,-.4,L-.4,.99,L-1.68);
  if(near&&p.light){
   // A round dyed reserve at the top of an unarmoured sleeve.
   oval(c,cream,-.26,1.82,1.29,1.23);
   oval(c,dark,-.26,1.82,.95,.89);
   line(c,cream,.36,-1,1.83,.47,1.83)
  }else if(near){
   c.translate(.03,-2);
   lamellae(c,pal,p.role==='sword'?3:2.22,5.34,3,.54);
   line(c,'#d5c7a5',.27,-2.35,4.91,0,5.12,2.34,4.9)
  }
  c.restore()
 }
 function quiver(c,p,pal){
  c.save();c.translate(p.sx-4,p.sy+1);c.rotate(-.32-.08*p.w);
  for(let j=-1;j<=1;j++){
   const x=j*1.6,y=-12+Math.abs(j)*1.6;
   line(c,ink,.61,x,y+2,x,-2);
   contour(c,cream,x-.63,y,x+.54,y-.51,x+.65,y+4,x,y+4.63,x-.56,y+4);
   line(c,'#69513b',.21,x,y+.02,x,y+4.39);
   for(let k=1;k<=3;k++)line(c,'#967a58',.16,x-.5,y+k-.32,x,y+k+.18,x+.46,y+k-.32)
  }
  contour(c,pal[1],-2.5,-4,2.5,-4,1.5,8,-2,8);
  line(c,thread,.46,-2.5,-3,2.5,-3);c.restore()
 }

 // Each prop has a pivot, a silhouette angle, and a pair of animated hands.
 function prop(p){
  const {role,v,f,sx,sy,b,w,arm,action,reach:r}=p;
  const sway=p.walk?.14*w:.06*b;
  let px=sx+5,py=sy+5,angle=0,gap=0;
  if(role==='bow'){
   angle=action?-(v===2?.8:.23)*r:.06+sway;
   px+=3+r*4;py=Math.min(-12,py+1-(v===2?8:6)*r);
   gap=action?2+10*arm:3;
  }else if(role==='gun'){
   angle=action?-.77*(1-r)-.26*arm:-.86+sway;
   px-=2+arm*1.4;py=Math.min(-10,py-r*4.2-arm*1.2);gap=5.3;
  }else if(role==='spear'){
   angle=action?[-.72,-.63,-.4,-.22,-.03,-.06,-.29,-.65][f]:-.95+sway;
   if(v===1&&action)angle-=.4;
   if(v===2&&action)angle+=.21;
   if(p.walk&&!action||p.state==='brace')angle=-.45+sway;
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
  if(role==='bow'&&!action){nx=sx+2-arm*.3;ny=sy+8-arm*1.35}
  if(role==='bow'&&action&&f>=3){nx=sx-2*r;ny=sy+5-5*r}
  if(role==='gun'&&p.hit&&v===2){nx=sx+2;ny=sy+5-arm}
  return {px,py,angle,dx,dy,gap,fx,fy,nx,ny}
 }
 function gear(c,p,g){
  c.save();c.translate(g.px,g.py);c.rotate(g.angle);
  switch(p.role){
   case 'bow': {
    const d=p.kneel?3:0;
    line(c,cream,.29,-4,-17,-g.gap,0,-3,12-d);
    for(const [w,color] of [[1.12,ink],[.61,'#925c3b'],[.18,thread]]){
     c.beginPath();c.moveTo(-4,-17);c.bezierCurveTo(-5,-15,2,-13,0,0);
     c.quadraticCurveTo(.65,8,-3,12-d);c.strokeStyle=color;c.lineWidth=w;c.stroke()
    }
    for(let j=-5;j<=4;j++)line(c,thread,.22,-.54,j*.47,.58,j*.47-.35);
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
    line(c,iron,1.47,-6,-.83,20,-.83);line(c,'#afb3a9',.29,-5,-1.53,20,-1.53);
    for(let x of [-4,4,11,18])line(c,thread,.47,x,-1.5,x,.42);
    break;
   case 'spear':
    line(c,ink,1.02,-18,0,23,0);line(c,'#bf8350',.31,-18,-.24,22,-.24);
    contour(c,'#89979a',20,0,22,-1.2,27,0,22,1.2);
    line(c,cream,.71,22,-.5,25,-.1);
    for(let j=0;j<7;j++)line(c,j%2?thread:wine,.38,17+j*.45,-.6,17.2+j*.45,.6);break;
   case 'sword':
    line(c,ink,1.64,-3,0,4,0);line(c,thread,.78,3,-2.3,3,2.3);
    c.beginPath();c.moveTo(4,-1.1);c.quadraticCurveTo(17,-.4,22,-2.6);
    c.quadraticCurveTo(20,1,4,1);c.fillStyle='#959d9e';c.fill();
    c.strokeStyle=ink;c.lineWidth=.28;c.stroke();line(c,cream,.43,5,.2,15,.1,20,-1.1);
  }
  c.restore()
 }
 function support(c,p,pal){
  const {sx,sy,arm:a}=p;
  if(p.role==='drum'){
   const dx=sx+6,dy=sy+6;
   arm(c,p,pal,dx+6,dy-7-a*.45,false);
   line(c,ink,1.03,dx+6,dy-6-a*.45,dx+1,dy-9-a);
   line(c,thread,.58,dx+6,dy-6-a*.45,dx+1,dy-9-a);
   line(c,cream,.86,sx-1,sy,dx-5,dy+3);
   oval(c,ink,dx,dy,7,6.2);
   oval(c,wash(c,dx,dy-6,dx,dy+6,'#b0632d',wine,'#66271e'),dx,dy,6.63,5.87);
   for(let j=-2;j<=2;j++)line(c,thread,.2,dx+3,dy+(j-.4)*2,dx+5.9-.3*j*j,dy+j*2,dx+3,dy+(j+.5)*2);
   oval(c,ink,dx-1.45,dy,5.38,5.91);
   oval(c,wash(c,dx-7,dy-3,dx+3,dy+5,'#bd8d51','#f6ddb2','#bd8a52'),dx-1.45,dy,5.09,5.62);
   for(let j=0;j<18;j++)oval(c,ink,dx-1.45+4.55*cs(j*TAU/18),dy+5.09*sn(j*TAU/18),.23,.23);
   c.save();c.translate(dx-1.45,dy);
   for(let j=0;j<3;j++){
    c.rotate(TAU/3);oval(c,wine,0,-1.45,1.04,1.07);
    c.beginPath();c.moveTo(-1,-1.7);c.quadraticCurveTo(.88,-4.09,2.74,-.4);
    c.quadraticCurveTo(1,-2.41,.97,-1.21);c.fill()
   }
   c.restore();
   const hx=dx-5,hy=dy-5+a*.52;
   arm(c,p,pal,hx,hy,true);
   line(c,ink,1.09,hx,hy,hx+4,hy-4.7+a*.8);line(c,thread,.56,hx,hy,hx+4,hy-4.7+a*.8)
  }else if(p.role==='runner'){
   arm(c,p,pal,sx+3+a*.6,sy+6,false);
   const hx=sx+4-a,hy=sy+3-Math.abs(a)*.33;
   c.save();c.translate(hx,hy-.34);c.rotate(.44);
   contour(c,wash(c,0,-1.56,0,1.36,'#d1a473',cream,'#be965b'),-3,-1.52,5,-1.52,5,1.42,-3,1.42);
   oval(c,ink,5,0,.78,1.57);oval(c,cream,5,0,.56,1.29);oval(c,'#966f49',5,0,.23,.6);
   for(const i of [1.2,1.65])line(c,wine,.27,i,-1.55,i,1.44);
   line(c,wine,.23,1.47,1,2.72,2.46,3.65,2.06);c.restore();
   arm(c,p,pal,hx,hy,true)
  }else{
   arm(c,p,pal,3.5,sy+1-p.raise,false);
   arm(c,p,pal,3,sy+6-p.raise*.5,true)
  }
 }
 function paint(c,p,pal,part){
  c.lineCap='round';c.lineJoin='round';
  if(p.bend){c.translate(4*p.bend,-5*p.bend-3*sn(2*p.bend));c.rotate(-p.bend)}
  leg(c,p,pal,-1);leg(c,p,pal,1);
  if(p.role==='bow')quiver(c,p,pal);
  const aide=p.role==='drum'||p.role==='runner'||p.role==='flag';
  const g=aide?null:prop(p);
  if(g)arm(c,p,pal,g.fx,g.fy,false);
  trunk(c,p,pal);
  if(part!=='head')head(c,p,pal);
  if(aide)support(c,p,pal);
  else{
   gear(c,p,g);
   if(part!=='arm')arm(c,p,pal,g.nx,g.ny,true)
  }
 }

 // Keep matching components in the original shoulder and head coordinates.
 function loose(c,p,pal,part){
  if(part==='head')head(c,p,pal);
  else{const g=prop(p);arm(c,p,pal,g.nx,g.ny,true)}
 }
 function detached(a,anim){
  if(anim.state!=='fall'||!a.fall||!(a.wound==='arm'||a.wound==='head'))return '';
  return ['spear','sword','gun','bow'].includes(a.role)?a.wound:''
 }
 // Each box holds [width, height, origin x]. Small support cels do not
 // reserve space for the reach or height of a long infantry attack.
 const boxes={
  bow:[56,48,26],gun:[58,48,23],spear:[70,48,25],sword:[64,56,23],
  flag:[40,44,21],runner:[47,44,21],drum:[45,44,21]
 };
 const fallen=[80,58,36];
 function draw(c,art,a,anim,pixel){
  const id=clothFor(a.u.id),role=a.role,z=art.detail||2;
  const [width,height,ox]=anim.state==='fall'?fallen:boxes[role],oy=height-5;
  const cut=(a.i??0)%3,part=detached(a,anim);
  const key='foot:'+ [role,id,cut+part,anim.state,anim.variant,anim.frame,anim.frames,z].join(':')+Motion.footKey(anim);
  const sprite=art.figure(key,width*z,height*z,pixel,ctx=>{
   ctx.scale(z,z);ctx.translate(ox,oy);ctx.scale(stature,stature);
   const p=pose(role,anim);
   p.light=role==='runner'||(cut===2&&role!=='sword');
   paint(ctx,p,outfits[id][cut],part)
  });
  drawCel(c,sprite,-ox,-oy,width,height)
 }
 function origin(role,variant){
  const {px,py,dx,dy,angle}=prop(pose(role,{state:'attack',variant,frame:3,frames:8}));
  const distance=role==='bow'?3:20;
  return {x:(px+distance*dx)*stature,y:(py+distance*dy)*stature,angle}
 }
 const palette=a=>outfits[clothFor(a.u.id)][(a.i??0)%3];
 return {draw,origin,palette,pose,prop,gear,lamellae,quiver,detached,loose}
})();
const drawInfantry=Infantry.draw, infantryEffectOrigin=Infantry.origin;
