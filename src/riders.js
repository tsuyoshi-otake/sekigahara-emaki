// Jointed cavalry cels. Draw in saddle/hoof coordinates so the gait, rider,
// cloth and helmet ornament can change independently without stretching a tile.
const drawRider=(()=>{
 const K='#261b1a', ivory='#fff1ce', pale='#f8d480', gold='#da9f3b', red='#ce3d20',
  iron='#2a2a30', silver='#abb4bb', skin='#edb378', shade='#995332';
 const {cos,sin,PI}=Math;
 // Lacquer, shadow, brocade, horse. IDs correspond to the portraits in busho.webp.
 const houses=[
  ['#243c58','#141d2d','#305a82',0],['#c9341c','#71201a','#ed5021',1],
  ['#222f43','#111929','#fcf2d8',2],['#224968','#112239','#6194ad',3],
  ['#343539','#111728','#2c4043',1],['#942323','#421625','#e1d5b9',2],
  ['#454046','#181d2b','#9c291b',0],['#253753','#121c30','#586888',3],
  ['#2d5e77','#1d3041','#f1e6c8',0],['#8a2721','#2b1d28','#e8dec1',2],
  ['#d49c43','#52291f','#ecc25a',1]
 ];
 const coats=[ // chest, shade, highlight, mane
  ['#fbebce','#bcaba3','#fff8eb','#94817c'],['#423339','#211f27','#76524a','#211e23'],
  ['#a5582b','#653331','#d38b48','#311f21'],['#a9a9a2','#5f5b60','#e7dbc6','#3a3437']
 ];
 function brush(c,fill,points,stroke=K,w=.75){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=6)c.bezierCurveTo(...points.slice(i,i+6));
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
 }
 function stroke(c,col,w,...path){
  line(c,K,w+1.1,...path);line(c,col,w,...path)
 }
 function disc(c,x,y,r,color){
  oval(c,K,x,y,r+.42,r+.42);oval(c,color,x,y,r,r)
 }
 function pose(anim,id){
  const {state,variant:v,frame,frames}=anim;
  const t=frame/frames,cycle=2*PI*t,q=frame/Math.max(frames-1,1);
  const rise=q===1?0:sin(PI*q),breathe=.5-.5*cos(cycle),beat=sin(cycle);
  const attack=state==='attack',idle=state==='idle',react=state==='react';
  const signal=state==='signal'&&id>=0?rise:0,fall=state==='fall'?q:0;
  const stop=state==='stop'||(react&&v===0);
  const rear=react&&v===1?.12+.88*rise:(attack&&v===2||id===10&&signal)?rise:0;
  const charge=attack&&v===0?rise:0,turn=attack&&v===3||state==='turn'?rise:0;
  const gallop=state==='run'||state==='retreat'||attack&&v!==2;
  const walk=state==='walk'||state==='rally'||state==='turn';
  const march=idle&&v===3,paw=idle&&v===1?.12+.88*breathe:0;
  const sway=(idle&&v===0?5*breathe:0)+4*fall+(gallop?1.7*beat:walk?.85*beat:0);
  const wind=(gallop?1:walk?.48:.12)+.15*beat;
  const look=(idle&&v===4?.13+.87*breathe:turn)+(state==='retreat'?1:0)+(id===2||id===9?signal:0);
  const pitch=-.29*rear+.11*(stop?rise:charge)+.035*beat*(gallop?1:.25);
  const lift=gallop?2.1*breathe:walk||march?.55*sin(2*cycle):.36*beat;
  const lean=.06+wind*.3+.91*fall+.43*charge-.15*look-.21*turn-.39*rear+(react&&v===2?-.14-.69*rise:0)
   +(stop?-.45*rise:0)+(state==='brace'?.33*breathe:0)+(state==='retreat'?-.44:0)
   +signal*([-.22,.68,-.19,.14,-.34,.29,-.11,.17,.28,-.22,-.14][id]||0);
  return {v,t,q,cycle,beat,breathe,rise,id,attack,signal,fall,stop,rear,charge,turn,
   gallop,walk,march,paw,sway,wind,look,pitch,lift,lean,swish:idle&&v===2,
   stride:gallop?10:walk?6:march?2:0,rally:state==='rally'?rise:0};
 }

 // Plant each hoof during stance. During swing the fore knee folds forward,
 // the hind hock folds back, and the pastern follows the arc of the foot.
 function leg(c,m,f,front,near){
  const localX=front?10:-10,localY=front?2:1;
  const x=localX*cos(m.pitch)-localY*sin(m.pitch),y=localX*sin(m.pitch)+localY*cos(m.pitch);
  const phase=(m.t+(front?.51:0)+(near?0:m.gallop?.15:.26))%1;
  const stance=m.gallop?.36:.63,plant=phase<stance;
  const swing=plant||!m.stride?0:(phase-stance)/(1-stance),k=sin(PI*swing);
  const da=plant?1-2*phase/stance:-cos(PI*swing);
  const paw=front&&near?m.paw:0,heel=front?1:-1;
  const hock=front?m.rear*(near?1:.8):0;
  const footX=localX+(near?-2.1:2.1)+m.stride*da+heel*(m.stop?4*m.rise:1)
    +paw*(5+3*m.beat)+hock*(near?7:2)+m.fall*heel*6;
  const footY=19+m.lift+4*m.rear-11*m.fall-k*(m.gallop?8:m.walk?5:3)
   -hock*15-paw*6;
  const col=near?f[0]:f[1], light=near?f[2]:f[0];
  // Lower limb bends at the carpus or hock. A second bend defines the stifle.
  const dx=footX-x,dy=footY-y;
  const bend=Math.sqrt(Math.max(0,20*20-dx*dx-dy*dy));
  const fold=(front?.16:1.08)+bend*(front?.055:.135)+k*4.4+hock*5+paw*3.5+m.fall*4;
  const midX=x+dx*.55+heel*fold,midY=y+dy*.55;
  const rootX=front?x+dx*.26+.5:x+dx*.22+1.9;
  const rootY=y+Math.min(dy*.35,5.7);
  c.beginPath();c.moveTo(x,y);c.lineTo(rootX,rootY);c.lineTo(midX,midY);c.lineTo(footX,footY);
  c.strokeStyle=K;c.lineWidth=3.15;c.stroke();
  line(c,col,2,x,y,rootX,rootY,midX,midY,footX,footY);
  stroke(c,col,4.9,x,y,rootX,rootY);
  line(c,col,3,rootX,rootY,midX,midY);
  line(c,light,.64,rootX+1,rootY,midX+.65,midY,footX+.58,footY);
  oval(c,col,midX,midY,1.6,1.45);
  c.save();c.translate(footX,footY);c.rotate(.7*k-.36*hock);
  line(c,f[2],1.7,0,-.8,.65,1);
  poly(c,K,-.7,.6,1.6,.2,3.2,2.4,-1,2.4);line(c,'#b79a73',.6,.2,.8,1.3,.7,2.1,1.8);
  c.restore()
 }
 function tail(c,m,f){
  const y=(m.swish?12*m.beat-1:2*m.beat)+7-9*m.wind-2*m.fall;
  const x=-31-4*m.wind+2*m.beat;
  brush(c,f[3],[-13,-3,-23,-6,-23,y-4,x,y,x+7,y+5,-22,y+2,-18,2,-16,0,-14,0,-13,-3]);
  for(let i=0;i<5;i++){
   const a=y-3+i*1.6;
   brush(c,null,[-14,-2,-22,-3+i,-24,a+sin(m.cycle+i),x+i*.44,a],
    i%2?K:f[1],i%2?.8:1.1)
  }
 }
 function fringe(c,x,y,w,m){
  for(let i=0;i<4;i++){
   let u=x+i*w/4,v=y+sin(i*.91)*1.4;
   let dx=-3*m.wind+.8*cos(m.cycle+i);
   line(c,K,.86,u,v,u+dx,v+4.7);
   poly(c,i%2?'#b1321b':red,u-.55,v,u+.53,v,u+dx+1.8,v+4.3,u+dx-1.25,v+4.5);
   oval(c,pale,u,v,.77,.58)
  }
 }
 function horse(c,m,f,h){
  tail(c,m,f);
  // Chest, quarters and belly share a contour but have separate brush shadows.
  brush(c,f[0],[-17,3,-19,-6,-11,-8,-5,-5,4,-3,10,-9,15,-4,
   18,0,15,9,8,8,1,6,-6,6,-12,8,-15,8,-17,6,-17,3]);
  brush(c,f[1],[-17,1,-13,8,8,4,16,1,15,12,-4,4,-11,8,-15,9,-17,6,-17,1],null);
  brush(c,null,[-15,-1,-13,-5,-9,-4,-7,-4],f[2],1);
  brush(c,null,[9,3,10,5,13,5,14,2],f[2],.7);
  const hx=17+m.wind*2+m.sway*.75-m.rear*2-3*m.turn,hy=-10+m.sway-2*m.rear;
  // The neck follows the ears and poll, while the bit has an independent pitch.
  brush(c,f[0],[3,-5,7,-10,hx-5,hy-6,hx+2,hy-2,
   hx+4,hy+5,15,0,15,3,13,2,10,-4,3,-5],null);
  brush(c,null,[hx+2,hy-2,hx+4,hy+5,15,0,15,3],K,.84);
  for(let i=0;i<6;i++){
   const dt=i/6;
   let a=6+(hx-5)*dt,b=-5+(hy+3)*dt-2.6*sin(dt*PI);
   brush(c,f[3],[a+1.7,b+1,a-1,b-.2,a-3,b+1,a-5-m.wind*3,b+1+m.beat,
    a-1,b-2.2,a+3,b-2.7,a+3,b],K,.47)
  }
  c.save();c.translate(hx,hy);c.rotate((m.sway*.071)-m.rear*.36-m.turn*.38);
  for(let j=0;j<2;j++){
   const x=j*2-2;
   poly(c,K,x-1,-2,x-1.5,-6+j*.8,x+2,-2);
   poly(c,f[1],x-.55,-2,x-1,-5+j*.8,x+1,-2)
  }
  brush(c,f[0],[-3,0,-2,-6,3,-4,5,-2,7,0,8,3,11,5,
    12,8,9,9,6,7,5,6,-3,5,-3,0]);
  poly(c,f[1],8,3,11,5.6,10.5,7.2,7.6,7.2,6.5,5.5);
  line(c,f[2],1.2,4,-2,8.8,3.8);
  line(c,red,1.12,-1,-3,6,6,8,3);
  line(c,red,1.06,-1,0,4.2,-2);
  disc(c,3.8,.6,.78,K);oval(c,ivory,4.14,.39,.28,.31);
  oval(c,K,9.5,5.5,.71,.48);line(c,K,.6,9.9,7.2,8.1,6.9);
  disc(c,.1,-.96,.75,pale);disc(c,6,6,.85,gold);
  c.restore();
  const r=m.sway*.071-m.rear*.36-m.turn*.38;
  brush(c,null,[7,-7,10,2,hx,hy+11,hx+6*(cos(r)-sin(r)),hy+6*(cos(r)+sin(r))],K,1.25);
  brush(c,null,[7,-7,10,2,hx,hy+11,hx+6*(cos(r)-sin(r)),hy+6*(cos(r)+sin(r))],red,.72);
  line(c,red,1.4,-16,-2,-8,.4,10,1,16,-.2);
  fringe(c,-15,-1.3,9,m);fringe(c,9,.2,8,m);
  poly(c,K,-10,-5,8,-6,7,6,-10,6);
  poly(c,h[2],-9,-4,7,-5,6,5,-9,5);
  line(c,pale,.75,-8,-2,-8,4,5,4,6,-3);
  for(let i=-6;i<=3;i+=3)line(c,ivory,.7,i,1,i+1,2,i+2,1)
 }
 function portrait(c,id,h,back,m){
  c.save();c.scale(back?-1:1,1);
  const beard=id===0||id===6||id===9?ivory:id===2||id===4?K:null;
  // Profile and layered cheek guard.
  poly(c,K,-4,3,-4,-3,3.4,-3,4.4,-.4,5.7,1.2,4.4,1.4,4,3.8,1,4.3,-2,2.7);
  poly(c,skin,-1,1,.2,-2.8,3.45,-2.4,3.6,-.2,4.8,.9,4,1.2,3.6,3.3,.2,2.8);
  poly(c,shade,-1,.1,.8,1.9,3.6,3.2,.2,3.1,-2,1.1);
  line(c,K,.6,1.1,-1.1,3.6,-.48);oval(c,K,3,.08,.63,.43);
  line(c,K,.48,2.7,2.04,3.9,1.99);
  if(beard){
   poly(c,beard,.1,.8,2.7,2.7,4.6,2.7,2.2,id===9?7.9:5.4,-.86,3.1);
   line(c,beard,1.02,1.1,2.5,3,1.4,5,2);
   line(c,shade,.35,1,2.9,2.1,4.55)
  }
  if(id===8){
   brush(c,ivory,[-6,6,-7,2,-7,-6,-2,-6,4,-7,6,-3,4,-2,
    0,-3,-.9,-1,.5,1,2,2,4,1,5,1,5,8,0,5,-6,6]);
   line(c,'#c6af90',1,-4,1,-2,-3,2,-4);line(c,'#c6af90',1,-4,2,3,4)
  }else if(id===5){
   poly(c,K,-4,1,-5,-3,-3.4,-11,2,-10,4,-5,3,-2,-1,-2);
   line(c,'#554443',.8,-3.4,-4,-2.6,-9,.8,-9);
   line(c,'#836140',.8,-2,-2.6,3,-2.9)
  }else if(id===-2){
   oval(c,K,-1.6,-2.4,4.7,2.8);line(c,ivory,1.7,-5,-1,3.6,-2.1);
   line(c,ivory,1.4,-4,-1,-8,-2,-13-m.wind*3,-1+m.beat*2);
   line(c,ivory,1.1,-5,0,-10,2+m.beat)
  }else{
   const dome=id===1?red:id===3?silver:id===10?gold:iron;
   brush(c,dome,[-5,-.6,-5,-7,2,-7.3,4,-2,1,-2,-1,-2,-5,-.6]);
   poly(c,K,-5,-1,0,-2,6,-2,5,-1,.6,-1,-.5,4,-6,3);
   for(let j=0;j<3;j++)line(c,h[0],1.1,-4.7-j*.48,.1+j*1.28,-1.2,-.74+j*1.5);
   line(c,gold,.68,-4,-1,4.7,-2);line(c,gold,.6,-3,-3,-.5,-5,1,-4);
   if(id===0||id===7||id===10){
    // Three different gilt crests, carried over from the supplied portraits.
    const span=id===0?.64:id===7?1.32:1,base=id===10?-5:-3;
    for(let j=-2;j<=2;j++){
     const angle=j*.54*span,dx=sin(angle)*7,dy=-cos(angle)*(id===7?4.4:6.4);
     stroke(c,gold,1.55,2,base,2+dx*.56,base+dy*.5,2+dx,base+dy);
     line(c,pale,.66,2,base,2+dx*.8,base+dy*.75)
    }
    if(id===10)line(c,gold,1.6,-6,-7,0,-4,7,-5);
    disc(c,2,-3,1.44,pale)
   }else if(id===1||id===2){
    for(const side of [-1,1]){
     c.save();c.translate(1,-3);c.scale(side,1);
     brush(c,id===1?gold:iron,[.1,.7,4,-2,7,-2,8,-9,9,-4,8,1,1,1]);
     line(c,id===1?pale:'#685546',.8,1,0,6,-2,7.5,-5);c.restore()
    }
   }else if(id===3){
    brush(c,silver,[-9,-5,-4,-4,-3,-10,3,-7,9,-4,8,-8,12,-8,10,-7,10,-1,5,-2,1,-4,-2,-3,-9,-5]);
    line(c,ivory,.88,-6,-5,-1,-6,6,-4,9,-5)
   }else if(id===4){
    for(const d of [-1,1]){
     stroke(c,'#594432',1.4,1,-3,1+5*d,-6,1+8*d,-11);
     for(let j=0;j<2;j++)stroke(c,'#694e31',.85,1+(5+j*2)*d,-6-j*2,1+(4+j*6)*d,-9-j)
    }
   }else if(id===6||id===9){
    disc(c,3,-6,3.86,id===6?gold:iron);
    if(id===6)line(c,pale,.8,.74,-6.3,1.7,-8.2,4,-8.6);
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
  for(let i=-4;i<5;i+=2)line(c,pale,.55,0,0,i,-8);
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
   y=[-9,-14+6*arc,-13+9*arc,-10][v];
  }else if(signal&&hero){
   x+=(signalPoints[id][0]-x)*signal;y+=(signalPoints[id][1]-y)*signal
  }else if(hero&&!m.look){x=8.9;y=-7.6+m.beat*.82}
  if(m.rally){x+=4*m.rally;y-=9*m.rally}
  let ex=(x-2)*.5-2.6,ey=(y-8)*.5+3;
  stroke(c,h[0],3.3,-3,-10,ex,ey,x,y);
  line(c,pale,.7,ex,ey,x,y);
  line(c,h[1],1.45,ex*.4+x*.6,ey*.4+y*.6,x,y);
  c.save();c.translate(x,y);
  if(attack){
   const angle=[-.12-.5*(1-m.rise),-.55+1.35*(m.q-.5),-.64+2.38*(m.q-.5),PI+.46+1.46*(m.q-.5)][v];
   c.rotate(angle);
   brush(c,ivory,[1,-.65,7,-.5,10,-1,15,-2.4,12,-.3,6,.74,1,.54],K,.58);
   stroke(c,gold,.89,1,-1.5,1,1.5)
  }else if(id===5){
   poly(c,ivory,0,-3,6,-4,7,2,0,3);line(c,red,.8,2.9,-3.2,3.8,2.2)
  }else if(id===0||id===7||id===10||id===8)fan(c,.15+m.signal*.5);
  else if(id===6&&signal){
   line(c,skin,1.9,0,0,-.2,-2.6);line(c,skin,1.2,.4,-1.4,1.6,-2.3)
  }else if(!hero){
   stroke(c,'#72503d',1,0,1,3.8,-5)
  }
  disc(c,0,0,1.27,skin);c.restore()
 }
 function rider(c,m,h,hero,onFoot=false){
  const id=m.id,flap=2.2*m.beat,cape=hero?20:14;
  c.save();c.rotate(m.lean);
  const cx=-cape-4*m.wind,cy=-4-10*m.wind+flap;
  brush(c,h[2],[-2,-12,-10,-14,cx+6,cy-3,cx,cy,cx+7,cy-.1,cx+5,cy+7,cx+2,cy+6,
   cx+5,cy+4,-7,0,-2,-3]);
  brush(c,null,[-4,-7,-10,-8,cx+9,cy+2,cx+3,cy+.8],h[1],1.1);
  line(c,gold,.83,-5,-4,cx+7,cy+4,cx+3,cy+5);
  if(hero)mon(c,id,-11,cy*.56-3.5,2.55,id===2||id===5||id===8||id===9?K:pale,h[2]);
  stroke(c,h[1],2.9,2,-10,4,-5,9,-5);
  disc(c,9,-5,1.21,skin);
  poly(c,K,-6,-12,2,-13,5,-10,4,-3,7,3,-8,3,-5,-4);
  poly(c,h[0],-5,-11,2,-12,4,-10,3,-3,5,2,-6,2,-4,-3);
  for(let i=0;i<5;i++){
   line(c,i===3?gold:h[1],.8,-4,-9+i*2,3.7,-9+i*2);
   for(let x=-3;x<4;x+=2.5)line(c,gold,.48,x,-8.7+i*2,x,-8+i*2)
  }
  line(c,id===2?ivory:pale,id===2?2.15:1.05,-4.5,-2.3,3.8,-2.3);
  if(id===4)for(let i=0;i<5;i++)disc(c,-3+i*1.7,-8+2*sin(i*.78),1.14,gold);
  const farArm=m.signal>.08&&id!==2&&id!==9;
  if(farArm)hand(c,m,h,hero);
  c.save();c.translate(.2,-15);c.rotate(-m.lean*.6+.12*m.beat);
  portrait(c,id,h,m.look>.47,m);c.restore();
  if(!farArm)hand(c,m,h,hero);
  poly(c,K,-7,-12,-.7,-12,-2,-5,-8,-6);
  for(let j=0;j<4;j++)line(c,j%3===0?gold:h[0],1.22,-6-j*.38,-11+j*1.42,-1.6-j*.35,-11+j*1.52);
  c.restore();
  if(!onFoot){
   // Knee and stirrup pivot below the saddle even when the captain turns.
   const dx=m.wind*1.6;
   stroke(c,iron,3.07,1,0,5,3,2+dx,10);line(c,pale,.74,4,4,1+dx,9);
   stroke(c,iron,1.9,2+dx,10,6+dx,10);
   line(c,gold,1,1+dx,7,1+dx,11.5,6+dx,11.5,6+dx,10)
  }
  poly(c,K,-6,-1,2,-1,-1,7,-10,5);
  for(let i=0;i<4;i++)line(c,i===3?gold:h[0],1.31,-5-i,0+i*1.48,.9-i*.7,.2+i*1.7)
 }
 function litter(c,m,h){
  const motion=m.walk||m.gallop,step=motion?m.beat:0;
  const sway=step*1.4-.75*m.breathe;
  for(const s of [-1,1]){
   const x=s*21,y=-19+sway+s*step;
   for(const d of [-1,1]){
    let px=x+d*(step*6+1.5),foot=-1-(motion?Math.max(0,d*cos(m.cycle)*4):0);
    stroke(c,iron,2.5,x,y+10,(px+x)*.5+2,y+14,px,foot);
    line(c,ivory,.75,px,foot-1,px+2,foot-1);line(c,K,1.3,px-.7,foot,px+2.5,foot)
   }
   stroke(c,h[0],6.3,x,y+9,x+1,y+2);
   line(c,ivory,1.5,x-3.3,y+6.7,x+3.4,y+6.7);
   disc(c,x+1,y-2.7,3.15,skin);poly(c,iron,x-4,y-4,x+1,y-8,x+7,y-4);
   line(c,K,.8,x+2.4,y-3,x+3.2,y-3)
  }
  c.save();c.translate(0,-19+sway);c.rotate(step*.045);
  stroke(c,'#6f3823',2.4,-29,0,29,0);
  poly(c,K,-15,-16,13,-16,13,2,-15,2);
  poly(c,'#6e3025',-14,-16,12,-16,12,-1,-14,-1);
  line(c,gold,1.5,-14,0,-14,-17);line(c,gold,1.5,13,0,13,-17);
  c.save();c.translate(-1,-4);rider(c,m,h,true,true);c.restore();
  poly(c,K,-16,-7,16,-7,13,4,-13,4);
  poly(c,h[0],-15,-6,15,-6,12,3,-12,3);
  line(c,gold,1.3,-14,-5,14,-5);line(c,gold,1,-12,2,12,2);mon(c,8,0,-1.3,3,ivory,h[0]);
  for(const x of [-21,21])stroke(c,h[0],2.3,x-2,1,x,6,x+5,-1);
  c.restore()
 }
 function camp(c,m,h){
  const y=-13-m.signal*7;
  for(let d of [-1,1]){
   stroke(c,'#895437',1.8,-d*6,-1,d*6,-13);
   stroke(c,iron,3.3,d*3,y,d*7,-10,d*7,-2);
   line(c,K,2.6,d*7,-1,d*7+3,-1)
  }
  stroke(c,red,2,-8,-13,8,-13);
  c.translate(0,y);rider(c,m,h,true,true)
 }
 function mounted(c,m,h,f,hero){
  c.translate(0,-21.5-m.lift-4*m.rear+11*m.fall);
  for(const front of [false,true])leg(c,m,f,front,false);
  for(const front of [false,true])leg(c,m,f,front,true);
  c.rotate(m.pitch);horse(c,m,f,h);
  c.translate(-1,-5.6+1.13*m.beat*m.wind);rider(c,m,h,hero)
 }
 return function drawRider(c,art,a,anim,pixel){
  const {state,variant,frame,frames}=anim;
  const {u}=a,hero=a.lord||a.role==='lord';
  const home=hero&&(u.id===0||u.id===5)&&!u.moving&&!u.contact&&
   (state==='idle'||state==='signal'||state==='brace'||state==='stop')&&
   Math.abs(u.y-330)<45&&Math.abs(u.x-(u.id===0?1320:180))<75;
  const kit=hero?u.id:u.id===1?1:u.id===6?6:u.id===10?10:u.id<5?3:5;
  const id=hero?u.id:a.i%2?-1:-2;
  const h=houses[kit],f=coats[hero?h[3]:(h[3]+(id===-1?1:2))%4];
  const z=pixel?1:(art.detail||2);
  const key='rider/'+[kit,id,home,state,variant,frame,frames,z].join('/');
  const tile=art.sheet(key,88*z,70*z,g=>{
   g.scale(z,z);g.translate(44,66);g.lineCap='round';g.lineJoin='round';
   const m=pose(anim,id);
   if(id===8)litter(g,m,h);
   else if(home)camp(g,m,h);
   else mounted(g,m,h,f,hero)
  });
  c.drawImage(tile,-44,-66,88,70)
 }
})();
