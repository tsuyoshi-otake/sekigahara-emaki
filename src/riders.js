// Jointed cavalry cels. Draw in saddle/hoof coordinates so the gait, rider,
// cloth and helmet ornament can change independently without stretching a tile.
const riderInk=(()=>{
 const K='#302b28',ivory='#e5dbc3',pale='#cbb383',gold='#a58354',red='#943e32',
  iron='#302f32',silver='#929d99',skin='#cda985',shade='#865b44';
 const {cos,sin,PI}=Math;
 // Lacquer, shadow, brocade, horse. IDs correspond to the order of ROSTER.
 const houses=[
  ['#323337','#191b20','#3d444d',0],['#89382b','#492824','#9d4535',1],
  ['#38404a','#1e252a','#c7c1af',2],['#33343a','#1f2124','#4e5359',2],
  ['#302f33','#19191d','#414043',1],['#53352c','#2f2422','#baae92',2],
  ['#434246','#27252a','#79352c',0],['#35433b','#252b26','#586445',1],
  ['#3a4346','#272d2d','#c0b79f',0],['#394147','#252931','#b6afa1',2],
  ['#5f4936','#352d27','#aa895d',1]
 ];
 const scarlet=[houses[10][0],houses[10][1],'#a33a2c',houses[10][3]];
 const coats=[ // chest, shade, highlight, mane
  ['#d7d0ba','#afa593','#e2dac6','#8c7e72'],['#423738','#292529','#604a40','#262326'],
  ['#90583a','#663e30','#aa7348','#362926'],['#9c9e9a','#665e58','#b3afa0','#39363a'],
  ['#675049','#433333','#865f4e','#2d2928']
 ];
 function brush(c,fill,points,stroke=K,w=.3){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=6)c.bezierCurveTo(...points.slice(i,i+6));
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
 }
 function stroke(c,col,w,...path){
  line(c,K,w+.4,...path);line(c,col,w,...path)
 }
 function disc(c,x,y,r,color){
  oval(c,K,x,y,r+.22,r+.22);oval(c,color,x,y,r,r)
 }
 // Shallow changes in pigment mark the edges of folded silk and gilded plates.
 function wash(c,x,y,u,v,start,mid,end){
  const g=c.createLinearGradient(x,y,u,v);
  g.addColorStop(0,start);g.addColorStop(.54,mid);g.addColorStop(1,end);
  return g
 }
 function braid(c,x,y,w,h,color){
  const rows=Math.max(1,Math.round(h/1.76));
  c.save();c.translate(x,y);
  poly(c,K,-.28,-.33,w+.26,-.35,w+.16,h+.29,-.42,h+.31);
  for(let j=0;j<rows;j++){
   const sy=h*j/rows,dy=h/rows;
   poly(c,color,0,sy,w,sy,w,sy+dy-.2,0,sy+dy-.2);
   line(c,'#dac89e6e',.18,0,sy+.12,w,sy+.12);
   for(let i=.5;i<w-.24;i+=1.36){
    line(c,i%3<1?gold:K,.23,i,sy+.26,i+.13,sy+dy-.32);
   }
  }
  line(c,K,.28,0,0,0,h,w,h,w,0);
  line(c,pale,.17,.22,h-.2,w-.18,h-.2);
  c.restore()
 }
 function knot(c,x,y,r){
  for(let k=0;k<5;k++){
   const t=k*2*PI/5;
   oval(c,pale,x+r*.63*cos(t),y+r*.63*sin(t),r*.36,r*.34)
  }
  oval(c,gold,x,y,r*.33,r*.33)
 }
 // Sleeves taper from the shoulder to the gauntlet. Render the cuff in its
 // own local frame so the weave follows the elbow when the rider turns.
 function sleeve(c,h,sx,sy,ex,ey,x,y){
  const shadow=h[1];
  stroke(c,h[0],3.13,sx,sy,ex,ey);
  line(c,shadow,1.32,sx-.72,sy+.8,ex-.43,ey+.81);
  c.save();c.translate(ex,ey);c.rotate(Math.atan2(y-ey,x-ex));
  const w=Math.hypot(x-ex,y-ey);c.scale(1,.8);
  brush(c,wash(c,0,-2,0,2,h[2],h[0],shadow),[-1,-1.8,w*.17,-2.5,w*.74,-1.28,w,-1,
   w+.26,-.6,w+.2,.62,w,.96,w*.77,.92,w*.12,2.73,-.68,2.02,-1.9,1.12,-1.92,-1.29,-1,-1.8]);
  for(let i=0;i<5;i++){
   const dx=i*w/5,dy=1.71-.17*i;
   line(c,i===0||i===4?pale:shadow,.32,dx,-dy,dx+.39,0,dx,dy);
   if(i>0)line(c,ivory,.18,dx-.21,-dy+.3,dx+.05,-.5)
  }
  line(c,shadow,.55,w-1.5,-1,w-1.15,1);
  c.restore()
 }
 function fist(c){
  c.scale(.8,.8);
  brush(c,skin,[-1.14,-.8,-.48,-1.53,.87,-1.34,1.32,-.77,1.59,-.2,1.21,.76,.59,1.1,
   -.16,1.23,-1.31,.66,-1.35,.31,-1.47,-.05,-1.45,-.56,-1.14,-.8],K,.3);
  line(c,shade,.3,-.86,-.32,-.16,-.56,.55,-.21);
  for(let i=0;i<3;i++)line(c,shade,.18,.91-i*.49,.02,.53-i*.49,.69)
 }
 function pose(anim,id){
  const {state,variant:v,frame,frames}=anim;
  // A command follows the event frame while the mount follows the ground.
  const t=anim.gait?anim.foot/(anim.footFrames||8):frame/frames,cycle=2*PI*t,q=frame/Math.max(frames-1,1);
  const rise=q===1?0:sin(PI*q),breathe=.5-.5*cos(cycle),beat=sin(cycle);
  const attack=state==='attack',idle=state==='idle',react=state==='react';
  const signal=state==='signal'&&id>=0?rise:0,fall=state==='fall'?q:0;
  const stop=state==='stop'||(react&&v===0);
  const rear=react&&v===1?.12+.88*rise:(attack&&v===2||id===10&&signal)?rise:0;
  const charge=attack&&v===0?rise:0,turn=attack&&v===3||state==='turn'?rise:0;
  const gallop=anim.gait?anim.gait===2:state==='run'||state==='retreat'||attack&&v!==2;
  const walk=state==='walk'||anim.gait===1;
  // Idle cels share a single planted stance. Only the neck, ears, tail,
  // tack and rider change. Signals and a glance back do not imply a gait.
  const ears=idle&&v===1?.16+.84*breathe:0;
  const breath=idle&&v===3?.15+.85*breathe:0;
  const sway=(idle&&v===0?.3+3.1*breathe:0)-1.2*breath+4*fall+(gallop?1.7*beat:walk?.85*beat:0);
  const wind=idle?.09+.065*beat:(gallop?1:walk?.48:.12)+.15*beat;
  const look=(idle&&v===4?.13+.87*breathe:turn)+(state==='retreat'?1:0)+(id===2||id===9?signal:0);
  const pitch=idle?0:-.29*rear+.11*(stop?rise:charge)+.035*beat*(gallop?1:.25);
  const lift=idle?0:gallop?1.12*(1+cos(cycle+.36)):walk?.52*sin(2*cycle):.36*beat;
  const lean=.06+wind*.3+.91*fall+.43*charge-.15*look-.21*turn-.39*rear+(react&&v===2?-.14-.69*rise:0)
   +(stop?-.45*rise:0)+(state==='brace'?.33*breathe:0)+(state==='retreat'?-.44:0)
   +signal*([-.22,.68,-.19,.14,-.34,.29,-.11,.17,.28,-.22,-.14][id]||0);
  return {v,t,q,cycle,beat,breathe,rise,id,attack,signal,fall,stop,rear,charge,turn,
   gallop,walk,ears,breath,sway,wind,look,pitch,lift,lean,swish:idle&&v===2,
   stride:gallop||walk,rally:state==='rally'?rise:0};
 }

 // The upper leg is broad at the chest or haunch. A narrower cannon
 // leads from the carpus (or the hock) to the fetlock and sloping pastern.
 function lowerLeg(c,f,near,front,kx,ky,fx,fy,tx,ty,tilt,side,planted){
  const col=near?f[0]:f[1],light=near?f[2]:f[0];
  const dx=fx-kx,dy=fy-ky,len=Math.hypot(dx,dy)||1;
  const nx=dy/len,ny=-dx/len;
  const waist=front?.69:.76;
  const mx=kx+dx*.44,my=ky+dy*.44;
  if(planted)oval(c,'#36221660',tx+.42*side,ty-.05,2.14,.43);
  brush(c,col,[kx-nx,ky-ny,
   mx-.47*nx,my-.47*ny,fx-waist*nx,fy-waist*ny,fx-.9*nx,fy-.9*ny,
   fx-.45*nx,fy+1.04,fx+.54*nx,fy+.94,fx+.92*nx,fy+.92*ny,
   fx+.39*nx,fy+.39*ny,mx+waist*nx,my+waist*ny,kx+1.09*nx,ky+1.09*ny,
   kx+nx,ky-1,kx-nx,ky-1,kx-nx,ky],K,.26);
  oval(c,col,kx,ky,1.04,1.16);
  line(c,light,.33,kx+.48*nx,ky+.48*ny,mx+.37*nx,my+.37*ny,fx+.46*nx,fy+.46*ny);
  stroke(c,col,1.22,fx,fy,tx-.24*side,ty-1.45,tx,ty-.98);
  oval(c,col,fx,fy,.9,.8);
  // Round the heel, give the hoof a sloping wall and a flat bearing edge.
  c.save();c.translate(tx,ty);c.rotate(tilt);
  c.transform(1,0,.34*side,1,0,0);
  brush(c,'#3a302c',[-1.28,-.03,-1.23,-.7,-1,-1.64,-.55,-1.75,
   .1,-1.94,.68,-1.73,.97,-1.35,1.25,-.97,1.6,-.28,1.53,-.08,
   1.06,.06,-.72,.07,-1.28,-.03],K,.22);
  line(c,'#b19a78',.31,-.64,-1.51,.2,-1.56,.79,-1.18);
  line(c,'#1c1a1a',.27,-1.19,-.06,1.4,-.06);
  c.restore()
 }
 function leg(c,m,f,front,near){
  const sign=front?1:-1,socket=front?11:-11,root=front?2:1;
  const x=socket*cos(m.pitch)-root*sin(m.pitch),y=socket*sin(m.pitch)+root*cos(m.pitch);
  const {reach,lift}=HorseGait.hoof(m,front,near);
  const rear=front?m.rear*(near?1:.8):0;
  const spread=m.stride?.76:front?2.18:2.74;
  const tx=socket+sign+reach+(near?-spread:spread)*m.stance+
   sign*(m.stop?2.5*m.rise:0)+rear*(near?7:2)+m.fall*sign*6;
  const ty=23.55-(near?0:.9)+m.lift+4*m.rear-11*m.fall-
   lift*(m.gallop?7.9:4.85)-rear*15;
  const fx=tx-1.18+.85*lift,fy=ty-3.12;
  const dx=fx-x,dy=fy-y;
  // The foreleg folds forward. The hind leg has two opposing bends:
  // a forward stifle just below the flank and a hock behind it.
  const fold=lift*(m.gallop?4.25:3.21)+rear*4.6+3*m.fall;
  const kx=x+dx*.55+sign*((front?.55:1.92)+fold),ky=y+dy*(front?.56:.59);
  const sx=x+dx*.25+(front?.32:2.52+lift),sy=y+dy*.29;
  const col=near?f[0]:f[1],light=near?f[2]:f[0];
  const r=front?2.55:3.44;
  brush(c,col,[x-r,y,x-r,sy,sx-2.58,sy+.23,kx-1.02,ky,
   kx-1,ky+1.12,kx+.87,ky+1.18,kx+1.05,ky,
   sx+2.38,sy-.41,x+r,sy,x+r,y,
   x+r, y-1.8,x-r,y-1.8,x-r,y],K,.29);
  brush(c,null,[sx+1.42,sy,sx+1.21,sy+1,kx+.88,ky-1.4,kx+.5,ky-.58],light,.43);
  lowerLeg(c,f,near,front,kx,ky,fx,fy,tx,ty,.62*lift-.36*rear,1,!lift&&!rear&&!m.fall);
 }
 function tail(c,m,f){
  const y=(m.swish?8*m.beat-1:1.2*m.beat)+11-11*m.wind-2*m.fall;
  const x=-25-8*m.wind+1.34*m.beat;
  brush(c,f[3],[-13,-3,-23,-6,-23,y-4,x-1.3,y+1.2,x+4,y+1,-21,y+1,-18,2,-16,0,-14,0,-13,-3]);
  for(let i=0;i<8;i++){
   const a=y-2+i*.48,flourish=sin(m.cycle+i*.43);
   brush(c,null,[-14,-2,-22,-5+i*.48,-24,a+1.2*flourish,x+1,a,
    x-.4,a,x-.7,a+1,x-1+i*.25+flourish,a+.5],i%3===0?f[1]:i%3===1?'#ccbd924a':K,i%3===1?.19:.32)
  }
 }
 function fringe(c,x,y,w,m){
  for(let i=0;i<4;i++){
   let u=x+i*w/4,v=y+sin(i*.91)*1.4;
   let dx=-3*m.wind+.8*cos(m.cycle+i);
   line(c,K,.86,u,v,u+dx,v+4.7);
   poly(c,i%2?'#853528':red,u-.55,v,u+.53,v,u+dx+1.8,v+4.3,u+dx-1.25,v+4.5);
   line(c,'#b97455',.36,u+.03,v,u+dx+1,v+4.2);
   line(c,'#6d3024',.27,u-.16,v,u+dx-.34,v+4.3);
   disc(c,u,v,.54,gold);oval(c,pale,u+.12,v-.14,.23,.18)
  }
 }
 function horse(c,m,f,h){
  tail(c,m,f);
  // Chest, quarters and belly share a contour but have separate brush shadows.
  brush(c,wash(c,0,-6,2,6,f[2],f[0],f[1]),[-17,3,-19,-6,-11,-8,-5,-5,4,-3,10,-9,15,-4,
   18,0,15,9,8,8,1,6,-6,6,-12,8,-15,8,-17,6,-17,3]);
  brush(c,f[1],[-17,1,-13,8,8,4,16,1,15,12,-4,4,-11,8,-15,9,-17,6,-17,1],null);
  for(let j=0;j<3;j++){
   brush(c,null,[-16+j*.8,.57,-15,-6+j*.5,-10,-5+j,-7,-4+j*.5],j===1?f[2]:f[1],.32)
  }
  brush(c,null,[9,3,10,5,13,5,14,2],f[2],.7);
  const hx=16.8+m.wind*2.6+m.sway*.75-m.rear*2-3*m.turn,hy=-12.9+m.sway-2*m.rear;
  // The neck follows the ears and poll, while the bit has an independent pitch.
  brush(c,f[0],[3,-5,7,-10,hx-5,hy-6,hx+2,hy-2,
   hx+4,hy+5,16,1,15,4,13,2,10,-4,3,-5],null);
  brush(c,'#48282133',[hx+1,hy+3,hx-1,hy+7,12,-1,14,5,16,2,15,0,hx+1,hy+3],null);
  for(let j=0;j<3;j++){
   brush(c,null,[hx-2-j*.7,hy-1,hx-2-j,hy+4,11-j,0,13-j,1],j===1?f[2]:f[1],.25)
  }
  brush(c,null,[hx+2,hy-2,hx+4,hy+5,16,1,15,4],K,.44);
  for(let i=0;i<6;i++){
   const dt=i/6;
   let a=6+(hx-5)*dt,b=-5+(hy+3)*dt-2.6*sin(dt*PI);
   brush(c,f[3],[a+1.7,b+1,a-1,b-.2,a-3,b+1,a-5-m.wind*3,b+1+m.beat,
    a-1,b-2.2,a+3,b-2.7,a+3,b],K,.24);
   brush(c,null,[a+2,b-1,a-1,b-2,a-2,b+1,a-5-m.wind*3,b+1+m.beat],'#fff1ca70',.27)
  }
  c.save();const r=.14+m.sway*.071-m.rear*.36-m.turn*.38;
  c.translate(hx,hy);c.rotate(r);c.scale(.88,.85);
  for(let j=0;j<2;j++){
   const x=j*2-2,tip=x+(j?2.4:-2.7)*m.ears;
   const high=-5.92+j*.8+m.ears;
   brush(c,f[0],[x-1,-1,tip-2,high+3,tip-.3,high+1,tip-.44,high,tip+1,high+1,x+2,-3,x+1,-2]);
   poly(c,f[1],x-.55,-2,tip-.11,high+.83,x+.73,-2)
  }
  // Jaw, brow and muzzle. Keep the light strip on the crest of the nose narrow.
  brush(c,wash(c,4,-2,0,4,f[2],f[0],f[1]),[-2,1,-3,-4,2,-4.1,4.55,-2.4,
   7,.05,7.6,2.18,10.44,4.63,11.7,5.74,11.4,7.42,10.27,8.08,
   8.13,8.68,7.04,6.16,5.06,5.66,2.21,4.21,-2.19,5.1,-2,1]);
  brush(c,f[1],[6.92,6.14,8.29,6.3,8.4,4.14,9.4,4.28,12.12,5.7,10.92,8.27,9.39,7.98,
   8.3,7.81,7.8,6.53,6.92,6.14],null);
  brush(c,null,[4.39,-2.1,6.12,.1,7.4,2.55,9.32,4.1],ivory,.39);
  brush(c,null,[-1,.1,-1,4,2.1,4.4,3.26,3.1],f[2],.4);
  brush(c,null,[2.71,.77,2.92,-.12,4.06,-.32,4.91,.25],K,.45);
  brush(c,ivory,[3,.63,3.44,-.02,4.8,.45,4.6,.83,4.17,1.22,3.59,1.2,3,.63],K,.21);
  oval(c,K,4,.68,.46,.49);oval(c,ivory,4.12,.46,.15,.14);
  brush(c,null,[2,-.14,3.13,-1.91,4.46,-1.19,5.23,-.22],f[1],.33);
  brush(c,null,[4,1.5,5,1.69,5.3,3.26,7.1,4.36],f[1],.31);
  oval(c,K,9.88,5.71,.56+.3*m.breath,.36+.19*m.breath);
  brush(c,null,[7.66,6.4,7.84,6.94,9.74,7.62,10.89,7.23],K,.31);
  stroke(c,red,.71,-1,-3,6,6,8.65,3.8);
  stroke(c,red,.65,-1,0,4.2,-2);
  line(c,pale,.18,-1,-3,6,6,8.65,3.8);
  disc(c,.1,-.96,.61,gold);disc(c,6,6,.69,gold);oval(c,K,6,6,.36,.36);
  for(let i=0;i<4;i++)oval(c,pale,1+i*1.11,-.46+i*1.39,.21,.21);
  c.restore();
  const bx=hx+5.28*cos(r)-5.1*sin(r),by=hy+5.28*sin(r)+5.1*cos(r);
  const lx=7.29*cos(m.lean)+5*sin(m.lean)-1,ly=7.29*sin(m.lean)-5*cos(m.lean)+m.saddle+(m.buckle?7*m.fall:0);
  brush(c,null,[lx,ly,lx+4,ly+7,bx-5,by+4,bx,by],K,.82);
  brush(c,null,[lx,ly,lx+4,ly+7,bx-5,by+4,bx,by],red,.44);
  line(c,red,.81,-16,-2,-8,.4,10,1,16,-.2);
  if(m.id>=0){fringe(c,-15,-1.3,8,m);fringe(c,9,.2,7,m)}
  poly(c,K,-10,-5,8,-6,7,6,-10,6);
  poly(c,h[1],-9,-4,7,-5,6,5,-9,5);
  if(m.id>=0)for(let i=-7;i<5;i+=4)for(let j=-3;j<4;j+=3)knot(c,i,j,.94);
  line(c,m.id>=0?pale:h[2],.65,-8,-2,-8,4,5,4,6,-3);
  line(c,red,.36,-8.5,-2,-8.5,5.23,5.27,5.23,6.62,-2);
  if(m.id>=0)for(let i=-9;i<=5;i+=1.33)line(c,pale,.26,i,4.2,i+.6,5,i+1.1,4.2)
 }
 function portrait(c,id,h,back,m){
  c.save();c.scale(back?-.8:.8,.69);
  const beard=id===0||id===6||id===9?ivory:id===2||id===4?K:null;
  // Profile and layered cheek guard.
  brush(c,wash(c,.1,1,4,-1,shade,skin,'#ddc39c'),[-2,-1,-2,-3,1,-3.2,3.28,-2.42,
   3.36,-1.05,3.61,-.42,4.84,.84,5.06,1.12,4.34,1.08,4.05,1.29,
   4.31,2.03,4.18,2.84,3.58,3.26,2.3,3.99,.43,2.65,-.8,1.85,-2,1.1,-2,.1,-2,-1],K,.28);
  const brow=id===1||id===2||m.attack?.45:0;
  brush(c,K,[.68,-.99,1.73,-1.6,2.71,-.63+brow,3.49,-.79+brow,2.69,-.19+brow,1.62,-1,.68,-.99],null);
  brush(c,null,[1.59,-.04,2.45,-.46+brow,2.63,.04,3.44,.14],K,.24);
  oval(c,K,2.91,.29,.31,.34);line(c,shade,.17,1.43,.28,2.61,.81);
  line(c,ivory,.21,3.54,-.16,4.24,.75);line(c,shade,.2,3.74,1.11,4.31,1.03);
  line(c,K,.25,2.82,1.85,3.66,1.86,4.04,1.74);
  line(c,shade,.21,3.17,2.28,3.88,2.22);
  if(id===1||id===3||id===5)brush(c,null,[1.89,2.02,2.35,1.15,3.51,1.39,4,1.48],K,.31);
  if(beard){
   const n=id===9?7.4:4.93;
   brush(c,beard,[0,.86,.63,1.78,2.11,3.08,4.4,2.52,4.26,3.65,2.37,n,1.32,n,
    1.58,n-1.84,-.94,3.2,0,.86],K,.16);
   for(let j=0;j<4;j++)brush(c,null,[.41+.65*j,1.94+.19*j,.75+j,3.14,2,3.7,1.23+j*.44,n-.56],shade,.17);
   brush(c,beard,[1.22,2.59,2.49,.67,4.02,1.17,5.16,2.18,3.79,1.43,2.9,1.83,1.22,2.59],K,.14)
  }
  if(id===8){
   brush(c,ivory,[-6,6,-7,2,-7,-6,-2,-6,4,-7,6,-3,4,-2,
    0,-3,-.9,-1,.5,1,2,2,4,1,5,1,5,8,0,5,-6,6]);
   for(let i=0;i<4;i++){
    brush(c,null,[-5+i*.35,1,-4,-4+i*.4,1,-5+i*.46,3,-4+i*.36],'#b89e79',.23);
    brush(c,null,[-4,1.44+i*.86,1,2+i*.73,3,4+i*.44,5,3+i*.17],'#ac9376',.23)
   }
  }else if(id===5){
   oval(c,K,-1,-3,4.9,2.9);braid(c,-5.5,-1,5,4,h[0]);
   crest(c,id,1);
   line(c,'#836140',.8,-2,-2.6,3,-2.9)
  }else if(id===-2){
   oval(c,K,-1.6,-2.4,4.7,2.8);line(c,ivory,1.7,-5,-1,3.6,-2.1);
   line(c,ivory,1.23,-4,-1,-8,-2,-11-m.wind*3,-1+m.beat*1.4);
   line(c,ivory,1.1,-5,0,-10,2+m.beat)
  }else{
   const dome=h===houses[1]?h[0]:id===3?silver:id===10?gold:iron;
   brush(c,wash(c,-5,-1,1,-5,K,dome,id===1?'#a75c46':'#61524b'),[-5,-.6,-5,-7,2,-7.3,4,-2,1,-2,-1,-2,-5,-.6]);
   poly(c,K,-5,-1,0,-2,6,-2,5,-1,.6,-1,-.5,4,-6,3);
   for(let j=0;j<4;j++)brush(c,null,[-4+j*2.19,-1.38,-4+2*j,-3.9,-3+j,-4.5,-.74,-5.21],j%2===1?K:gold,.24);
   c.save();c.translate(-4.93,-.72);c.transform(1,-.079,-.23,1,0,0);
   braid(c,0,0,4.68,4.35,id===6?'#303e57':h[0]);c.restore();
   line(c,K,.5,.14,-1.81,2.3,-2.35,5.71,-1.61);
   line(c,pale,.22,.26,-1.42,5.56,-1.47);
   line(c,gold,.36,-4,-1,4.7,-2);line(c,gold,.34,-3,-3,-.5,-5,1,-4);
   knot(c,-1.38,-1.07,.8);
   if(id===7||id===10){
    const span=id===7?1.32:1,base=id===10?-5:-3;
    for(let j=-2;j<=2;j++){
     const angle=j*.54*span,dx=sin(angle)*7,dy=-cos(angle)*(id===7?4.4:6.4);
     c.save();c.translate(2,base);c.rotate(Math.atan2(dx,-dy));
     const tip=-Math.hypot(dx,dy);
     brush(c,wash(c,-1,0,1,0,'#80502c',pale,gold),[0,0,-1,tip*.44,-1.8,tip*.65,0,tip,
      1.5,tip*.72,1.52,tip*.48,0,0],K,.29);
     line(c,ivory,.21,0,-1,0,tip+.77);c.restore()
    }
    if(id===10)line(c,gold,1.6,-6,-7,0,-4,7,-5);
    disc(c,2,-3,1.44,pale)
   }else if(id===2){
    for(const side of [-1,1]){
     c.save();c.translate(1,-3);c.scale(side,1);
     brush(c,iron,[.1,.7,4,-2,7,-2,8,-9,9,-4,8,1,1,1]);
     brush(c,null,[1,0,6,-1,7,-2,8,-7],'#816447',.43);
     for(let j=0;j<3;j++)line(c,shade,.22,2+j,-.8-.44*j,2.65+j,.24-j*.1);
     c.restore()
    }
   }else if(id===0||id===1||id===3||id===4){
    crest(c,id,1);
   }else if(id===6||id===9){
    disc(c,3,-6,3.86,id===6?gold:iron);
    if(id===6){
     oval(c,wash(c,2,-9,5,-3,pale,gold,'#956027'),3,-6,3.55,3.55);
     brush(c,null,[.12,-6,1,-8.83,2.4,-9,4,-8.82],ivory,.32)
    }
    else{
     c.beginPath();c.arc(3,-6,3,0,PI*2);c.lineWidth=.82;c.strokeStyle=pale;c.stroke();
     line(c,pale,1.1,0,-6,6,-6);line(c,pale,1.1,3,-9,3,-3)
    }
   }
  }
  c.restore()
 }
 function fan(c,angle){
  c.save();c.rotate(angle);
  brush(c,gold,[0,1,-1,-2,-4,-4,-6,-7,-3,-10,3,-10,6,-7,4,-4,1,-2,0,1]);
  for(let i=-5;i<6;i++)line(c,i%2?pale:shade,.23,0,0,i,-8.9+i*i*.073);
  oval(c,red,0,-5.7,1.74,1.58);c.restore()
 }
 function hand(c,m,h,hero){
  const {attack,v,signal,id,turn}=m;
  const signalPoints=[[14,-17],[13,-8],[-8,-19],[12,-13],[8,-4],[14,-8],
   [13,-18],[14,-14],[10,-15],[-10,-9],[13,-17]];
  let x=6,y=-7;
  if(attack){
   const arc=Math.sin((m.q-.42)*PI);
   // Four different silhouettes at the accent frame.
   x=[7+7*m.rise,6+8*m.rise,7+5*m.rise,6-18*turn][v];
   y=[-9,-14+6*arc,-11+6*arc,-10][v];
  }else if(signal&&hero){
   const [sx,sy]=signalPoints[id]||[10,-13];
   x+=(sx-x)*signal;y+=(sy-y)*signal
  }else if(hero&&!m.look){x=8.9;y=-7.6+m.beat*.82}
  if(m.rally){x+=4*m.rally;y-=9*m.rally}
  const ex=(x-2)*.5-2.1,ey=(y-8)*.5+3.2;
  sleeve(c,h,-3,-10,ex,ey,x,y);
  c.save();c.translate(x,y);
  if(attack){
   const angle=[-.12-.5*(1-m.rise),-.55+1.35*(m.q-.5),-.64+2.38*(m.q-.5),PI+.46+1.46*(m.q-.5)][v];
   c.rotate(angle);
   brush(c,ivory,[1,-.65,7,-.5,10,-1,15,-2.4,12,-.3,6,.74,1,.54],K,.58);
   stroke(c,gold,.89,1,-1.5,1,1.5)
  }else if(id===5){
   poly(c,ivory,0,-3,6,-4,7,2,0,3);line(c,shade,.2,0,-3,6,-4,7,2,0,3);
   line(c,red,.45,2.9,-3.2,3.8,2.2);line(c,'#895d40',.19,4.5,-3.2,5,-.66);
  }else if(id===0||id===7||id===10||id===8||hero&&supportOf(id))fan(c,.15+m.signal*.5);
  else if(id===6&&signal){
   stroke(c,skin,1.7,0,0,-.2,-2.6);
   stroke(c,skin,.79,.3,-1.28,1.6,-2.02);line(c,shade,.22,-.4,-3.13,-.14,-1.36)
  }else if(!hero){
   stroke(c,'#72503d',1,0,1,3.8,-5)
  }
  fist(c);c.restore()
 }
 function rider(c,m,h,hero,onFoot=false){
  const id=m.id,flap=1.1*m.beat;
  c.save();c.rotate(m.lean);c.scale(.81,1);
  // Split riding coat. The hem hangs down beside the saddle at rest and
  // streams behind its owner at a gallop.
  const cx=(hero?-15:-10)-8*m.wind,cy=1.8-7*m.wind+flap;
  brush(c,h[2],[-2,-12,-9,-12,cx+4,cy-6,cx,cy,
   cx+2,cy-.44,cx+3,cy-1,cx+5,cy-2.5,cx+2,cy+1,cx+4,cy+2,cx+3,cy+3,
   cx+8,cy+1,-7,2,-2,-3]);
  brush(c,null,[cx+2,cy-1,cx+5,cy-2,-7,-8,-4,-10],h[1],.42);
  line(c,pale,.43,-5,-2,cx+7,cy+1,cx+4,cy+2);
  if(hero)badge(c,id,h,cx*.49-1.1,cy*.56-4.4,1.54);
  sleeve(c,h,2,-10,4,-5,9,-5);
  c.save();c.translate(9,-5);fist(c);c.restore();
  poly(c,K,-6,-12,2,-13,5,-10,4,-3,7,3,-8,3,-5,-4);
  poly(c,h[0],-5,-11,2,-12,4,-10,3,-3,5,2,-6,2,-4,-3);
  breast(c,h,id,-4.4,-10.7,8.1,7.8);
  line(c,id===2?ivory:pale,id===2?2.15:1.05,-4.5,-2.3,3.8,-2.3);
  line(c,shade,.31,-4.4,-2.3,1,-2.75,3.7,-2);
  knot(c,.8,-2.43,.75);

  const farArm=m.signal>.08&&id!==2&&id!==9;
  if(farArm)hand(c,m,h,hero);
  c.save();c.translate(.72,-14.44);c.rotate(-m.lean*.6+.12*m.beat);
  portrait(c,id,h,m.look>.47,m);c.restore();
  if(!farArm)hand(c,m,h,hero);
  c.save();c.translate(-6.24,-11.9);c.rotate(.24);
  braid(c,0,0,5.6,5.85,id===10?h[2]:h[0]);c.restore();
  c.restore();
  if(!onFoot){
   // Knee and stirrup pivot below the saddle even when the captain turns.
   const dx=m.wind*1.6;
   stroke(c,iron,2.74,1,0,5,3,2+dx,10);
   brush(c,m.id<0?h[2]:h[1],[0,0,1,-2,6,-1,6.9,2,7,4.5,5,5,3,5,2,3,0,2,0,0]);
   line(c,gold,.38,3,1,6,2.4,5,4.4,2+dx,9);
   line(c,pale,.38,4,4,1+dx,9);
   for(let j=0;j<4;j++)line(c,pale,.3,3.05+dx-j*.45,5+j,5.44+dx-j*.45,5.95+j);
   knot(c,4,2,.96);
   stroke(c,iron,1.9,2+dx,10,6+dx,10);
   line(c,gold,.56,1+dx,7,1+dx,11.5,6+dx,11.5,6+dx,10)
  }
  c.save();c.translate(-4.3,-1.11);c.transform(1,.15,-.38,1,0,0);
  braid(c,0,0,5.52,5.82,h[0]);c.restore()
 }
 // Armour shared by the profile and turned cels. See the collection notes
 // for the distinction between documented pieces and attributed examples.
 function crest(c,id,side){
  if(id===0){
   // Gold solar disk flanked by two fern fronds.
   for(const d of [-1,1]){
    c.save();c.translate(2.6*side,-4);c.scale(d*(1-.34*side),1);
    stroke(c,gold,.57,1,0,4,-1.9,6,-4,8,-7);
    for(let i=0;i<6;i++){
     const x=2+i,y=-.56-i*.59-.105*i*i;
     poly(c,i%2?pale:gold,x,y,x-.64,y-2.8,x+.41,y-.51,x+3,y-1.1,x+.24,y+.47)
    }
    c.restore()
   }
   disc(c,2.6*side,-6.3,2.36,'#be9757');oval(c,'#e0c689',2.6*side-.55,-7,.82,.8)
  }else if(id===1){
   // Plain vermilion helmet of the Hikone suit, without the later ornaments.
   brush(c,wash(c,-4,0,3,-6,'#50211f','#9e3c2c','#783127'),
    [-5,-1,-5,-4,-1,-6,-.5,-6.4,1,-6,4,-5,4.5,-1.9]);
   brush(c,null,[-2,-2,-2.2,-4,-.9,-5,-.5,-6.1],'#ca7453',.43);
   line(c,red,.9,-5,-1,.4,-1.9,5.1,-1.7)
  }else if(id===3){
   // Silver-leafed Ichinotani crest, its upper edge curling forward.
   const x=-5.2+side*2,tip=6+side*2;
   brush(c,wash(c,x,-7,tip,-10,'#595b59',silver,'#d4d2bd'),
    [x,-1,x-1,-6,x-1,-9,x-1.8,-10.5,0,-10.8,6,-11.8,tip,-11,
     tip+.7,-10,tip+.55,-8,tip-.15,-8.5,tip-2,-9,4,-3,3,-2]);
   line(c,ivory,.42,x-1.7,-10.5,tip,-11,tip-.44,-9);
   line(c,'#656466',.62,x,-9,x+1,-2)
  }else if(id===4){
   for(const d of [-1,1]){
    stroke(c,iron,1.4,1,-3,1+5*d,-6,1+8*d,-11);
    for(let j=0;j<2;j++)stroke(c,iron,.85,1+(5+j*2)*d,-6-j*2,1+(4+j*6)*d,-9-j);
    line(c,'#827966',.27,1+4*d,-5.8,1+6*d,-7.5,1+8*d,-11);
   }
  }else if(id===5){
   for(let j=0;j<12;j++){
    const x=-4.9+j*.81,y=-6.8-1.23*cos(j*2);
    brush(c,null,[x,-2,x-2,-4,x+1,y,x-.96,y-.85],j%3===1?'#50413b':'#211f21',1.13)
   }
   for(const d of [-1,1]){
    c.save();c.scale(d,1);
    brush(c,wash(c,2,-6,8,-8,'#7d542d','#d6b473',gold),[2,-3,5,-5,8,-7,8.6,-12,9.7,-7,7,-3,4,-2]);
    line(c,pale,.34,4,-3,7,-7,8.3,-10);c.restore()
   }
  }
 }
 function badge(c,id,h,x,y,r){
  if(supportOf(id))return mon(c,id,x,y,r,supportOf(id).cloth[1],h[2]);
  if(id!==10)return mon(c,id,x,y,r,[2,5,8,9].includes(id)?K:pale,h[2]);
  // Crossed black sickles set into the scarlet coat attributed to Hideaki.
  c.save();c.translate(x,y);c.scale(r*.39,r*.39);
  for(const d of [-1,1]){
   stroke(c,K,1.15,-d*3.62,4,d*3.57,-4.19);
   poly(c,K,d*3.86,-4.36,d*6.16,-1.8,d*6.11,2.15,d*5,-.73,d*2.76,-3.48);
   line(c,ivory,.33,d*3.94,-4.13,d*5.92,-1.79,d*6.08,.53)
  }
  c.restore()
 }
 function breast(c,h,id,x,y,w,t){
  if(id===1||id===5){
   const paint=wash(c,x,y,x+w,y+t,h[1],id===1?'#a84430':'#704332',h[1]);
   brush(c,paint,[x,y,x+2,y+1,x+w-3,y+1,x+w,y,x+w+1,y+t*.42,x+w,y+t-2,x+w,y+t,
    x+w-2,y+t+.6,x+1,y+t+.6,x,y+t]);
   line(c,pale,.32,x+.8,y+1,x+w-1,y+1);
   if(id===5)for(let j=1;j<6;j++)line(c,'#987254',.32,x+j*w/8,y+t,x+j*w/8+2.2,y+1.1)
  }else braid(c,x,y,w,t,h[0]);
  if(id===4)for(let i=0;i<8;i++){
   const px=x+i*w/7,py=y+.3+5*sin(i*PI/7);
   disc(c,px,py,.76,gold);oval(c,pale,px-.2,py-.25,.29,.25)
  }
 }
 function inCamp(a,state){
  const {u}=a;
  // A short halt behind an allied formation isn't an arrival. Wait for the
  // order to finish and the captain to settle before bringing back the seat.
  return (a.lord||a.role==='lord')&&(u.id===0||u.id===5)&&!u.moving&&!u.contact&&!a.flight&&a.standing!==false&&
   u.order!=='move'&&u.order!=='attack'&&
   (state==='idle'||state==='signal'||state==='rally'||state==='brace'||state==='stop')&&
   Math.abs(u.y-BATTLE_ROSTER[u.id][4])<45&&Math.abs(u.x-BATTLE_ROSTER[u.id][3])<75;
 }
 function outfit(a,state){
  const {u}=a,hero=a.lord||a.role==='lord',home=inCamp(a,state);
  const kit=u.id,id=hero?u.id:(a.i%2||kit===1?-1:-2);
  const h=hero&&kit===10?scarlet:houses[kit]??supportOf(kit).house;
  const coat=hero?h[3]:((a.i||0)+kit*3)%coats.length;
  return {home,hero,kit,id,h,coat,f:coats[coat]}
 }
 return {K,ivory,pale,gold,red,iron,silver,skin,shade,brush,stroke,disc,wash,braid,
  knot,sleeve,fist,pose,portrait,fan,crest,breast,badge,inCamp,outfit,rider,leg,lowerLeg,horse}
})();
