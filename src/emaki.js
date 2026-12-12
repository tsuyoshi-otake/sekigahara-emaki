// Shared canvas renderer. The army centroid follows orders. Each retainer has his own
// position, gait, opponent, recovery interval and escape route.
const TAU=Math.PI*2,sn=Math.sin,cs=Math.cos,lerp=(a,b,t)=>a+(b-a)*t;
const easing=t=>clamp(t,0,1)**2*(3-2*clamp(t,0,1));
function seeded(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
function line(c,col,w,...p){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()
}
function poly(c,col,...p){
 c.fillStyle=col;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()
}
function oval(c,col,x,y,w,h){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()}
const ink='#251e1d',cream='#f5e8c9',wine='#ae3122',steel='#385970',ocher='#c99441';
const garb=[
 ['#862921','#cb3823','#ffecd5','#302623'],['#364730','#32654b','#c44727','#282321'],
 ['#90301a','#c04121','#e5d6a7','#3d251e'],['#4e2721','#8b251d','#e6973f','#352f27'],
 ['#183551','#285580','#cac7a8','#161e23'],['#233344','#42648a','#eeddbd','#30302c'],
 ['#272b35','#4f545b','#75888c','#201f24'],['#1c374c','#e2dcbc','#325f80','#2f3133'],
 ['#574226','#ae8136','#d9cc9e','#1d251c']
];
// Cloth, crest and edge colors for each of the eleven contingents.
const silks=[
 ['#eee8d7','#202c36','#222831'],['#b4291f','#f5dab0','#e3b354'],['#e5dcc2','#282427','#363337'],['#254f72','#f7f2d9','#fdf1cd'],['#352e2b','#f7ebca','#b29967'],
 ['#e7dfc6','#26211d','#a22618'],['#91251e','#f4e4c0','#f7d7ac'],['#dbd3ae','#92201b','#aa2715'],['#346789','#f6edcf','#efe2c5'],['#ede6d6','#25242a','#242330'],['#d3a34d','#322823','#543118']];
function mon(c,id,x,y,r,fg,bg){
 c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=fg;c.strokeStyle=fg;c.lineWidth=.14;
 const circle=(x,y,r)=>oval(c,fg,x,y,r,r);
 if(id===0){
  c.beginPath();c.arc(0,0,.96,0,TAU);c.stroke();
  for(let i=0;i<3;i++){
   c.rotate(TAU/3);oval(c,fg,-.15,-.47,.24,.28);oval(c,fg,.15,-.47,.24,.28);poly(c,fg,-.38,-.4,.38,-.4,0,-.03);
   line(c,bg,.057,0,-.08,0,-.65);line(c,bg,.05,-.26,-.47,0,-.22,.26,-.47)
  }
 }else if(id===9){c.beginPath();c.arc(0,0,.92,0,TAU);c.stroke();line(c,fg,.24,-.9,0,.9,0);line(c,fg,.24,0,-.9,0,.9)}
 else if(id===10||id===3){circle(0,0,.24);for(let i=0;i<8;i++)circle(.68*cs(TAU*i/8),.68*sn(TAU*i/8),.24)}
 else if(id===6||id===5){for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)circle(i*.62,j*.6,.23)}
 else if(id===8){for(let i=-1;i<=1;i++)circle(i*.6,0,.245);circle(0,-.6,.25);circle(0,.6,.25)}
 else if(id===2){poly(c,fg,-1,0,0,-1,1,0,0,1);poly(c,bg,-.57,0,0,-.57,.57,0,0,.57)}
 else if(id===4){c.beginPath();c.arc(0,0,.9,0,TAU);c.stroke();for(let i=-1;i<=1;i++)line(c,fg,.14,-.6,i*.4,.6,i*.4)}
 else if(id===7){circle(0,0,.9);oval(c,bg,0,0,.62,.62);circle(0,0,.36)}
 else circle(0,0,.78);
 c.restore()
}
class Workshop{
 constructor(images,create){
  this.img=images;this.make=create;this.cache=new Map();
  this.dust=[];this.rng=seeded(3146);
  for(let i=0;i<6;i++)this.dust.push(this.smoke(i));
  this.camps=new Map()
 }
 sheet(key,w,h,paint){
  if(this.cache.has(key))return this.cache.get(key);
  const can=this.make(w,h),c=can.getContext('2d');paint(c);this.cache.set(key,can);return can
 }
 // Small, separately painted cels are sampled onto the textile's visible pixel grid.
 cel(horse,row,pose,pixel){
  const src=horse?this.img.horses:this.img.ashigaru;
  const H=horse?280.5:313.5,W=src.width/4;
  const w=pixel?(horse?65:42):Math.floor(W),h=pixel?(horse?52:42):Math.floor(H);
  return this.sheet('s'+[horse,row,pose,pixel],w,h,c=>{
   c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   c.drawImage(src,Math.round(pose*W),Math.round(row*H),Math.floor(W),Math.floor(H),0,0,w,h);
   if(pixel){
    const d=c.getImageData(0,0,w,h),p=d.data;
    for(let k=0;k<p.length;k+=4){
     if(p[k+3]<87)p[k+3]=0;
     else{
       let f=p[k+3]<158?.62:1;
       p[k+3]=248;
       for(let j=0;j<3;j++)p[k+j]=Math.round(((p[k+j]-110)*1.14+108)*f/16)*16
     }
    }
    c.putImageData(d,0,0)
   }
  })
 }
 // Articulated infantry between the painted samurai. Opposed leg cycles and elbow
 // bend are solved separately instead of stretching an illustration.
 foot(palette,pose,kind,pixel){
  const z=pixel?1:3;
  return this.sheet('f'+[palette,pose,kind,pixel],80*z,48*z,c=>{
   c.scale(z,z);c.translate(32,45);c.lineJoin='round';c.lineCap='round';
   let [dark,color,pants,hat]=garb[palette],a=(pose%10)*TAU/10,walking=pose<10,atk=pose>=10&&pose<20;
   const lean=walking?3.1:atk?3-3*cs(a):1, bob=walking?Math.round(Math.abs(sn(a))*2):atk?2-2*cs(a):0,hip=-10+bob*.52;
   const face='#ebc390',neck=hip-9+lean*.24,carry=kind===1;
   const leg=(s)=>{
    const k=a+(s>0?0:Math.PI),dx=walking?7*cs(k):s*(4+lean*.52);
    const lift=walking?Math.min(0,5*sn(k)):0;
    let knee=dx*.52+1.6-lift*.57;
    line(c,ink,3.2,dx,lift,knee,hip*.54+lift*.5);line(c,'#b59971',1.4,dx,lift-1,knee,hip*.54+lift*.5);
    line(c,ink,2.2,dx-1,lift,dx+2,lift);line(c,cream,1,dx+1,lift,dx+2,lift);
    line(c,ink,5.6,s,hip,knee,hip*.51+lift*.48);line(c,pants,4.6,s,hip,knee,hip*.51+lift*.48);
    line(c,dark,.7,knee-1,hip*.55+lift*.5,knee+1,hip*.55+lift*.5)
   };
   leg(-1);leg(1);
   let tx=lean,ty=neck-1;
   poly(c,ink,tx-5,ty,tx+4,ty,4,hip-1,6,hip+3,-6,hip+3,-4,hip-1);
   poly(c,color,tx-4,ty+1,tx+3,ty+1,3,hip-1,5,hip+2,-5,hip+2,-3,hip-1);
   for(let i=0;i<4;i++){let q=i*.22;line(c,dark,.8,tx*(1-q)-3,ty+2+i*1.42,tx*(1-q)+3,ty+2+i*1.42)}
   line(c,'#e4cda0',1.1,-3,hip-.7,3.4,hip-.7);
   let hx=tx+.6,hy=ty-2.7;
   poly(c,ink,hx-3.4,hy-2,hx+2.1,hy-2,hx+3.5,hy+1,hx+2,hy+3,hx-3.5,hy+3.5);
   poly(c,face,hx,hy-1.2,hx+2,hy-1.2,hx+3.4,hy+.8,hx+2,hy+1,hx+2,hy+2.5,hx-.5,hy+2.5);
   if(kind===2||kind===3){oval(c,hat,hx-.5,hy-1.6,3.5,2.8);line(c,cream,.98,hx-3.8,hy-.8,hx+2.8,hy-.8);line(c,cream,1,hx-3,hy-.6,hx-7,hy+1.6,hx-9,hy+.2)}
   else{
    poly(c,ink,hx-6,hy-.25,hx-1.2,hy-5.4,hx+6.2,hy-.4,hx-3,hy+.6);
    poly(c,hat,hx-4,hy-.85,hx-1,hy-4.6,hx+4,hy-.85);line(c,'#82694c',.8,hx-4,hy-.8,hx+4.7,hy-.85)
   }
   const arm=(x,y,ex,ey)=>{
    line(c,ink,3.7,tx-1,ty+2,ex,ey,x,y);
    line(c,color,2.7,tx-1,ty+2,ex,ey);line(c,cream,1.7,ex,ey,x,y);oval(c,face,x,y,1.1,1.15)
   };
   if(carry){arm(3,-13,-1,-11);arm(4,-17,1,-15)}
   else{
    const ext=atk?(-2+6*(1-cs(a))):walking?sn(a)*1.2:0;
    let angle=atk?-.45+.26*(1-cs(a)):walking?-.35+.12*sn(a):-.94;
    if(kind===2)angle-=.18;
    const x=tx+1+ext,y=ty+5+sn(a)*.85,dx=cs(angle),dy=sn(angle);
    line(c,ink,1.1,x-22*dx,y-22*dy,x+24*dx,y+24*dy);
    poly(c,'#3e3935',x+21*dx,y+21*dy-1.25,x+28*dx,y+28*dy,x+21*dx,y+21*dy+1.25);
    line(c,'#e7ddcb',.65,x+21*dx,y+21*dy-1,x+26*dx,y+26*dy);
    arm(x+4*dx,y+dy*4,x+1,y-1);arm(x-5*dx,y-5*dy,tx-4,ty+5)
   }
  })
 }
 banner(id,step,variant,pixel){
  const z=pixel?1:3;
  return this.sheet('b'+[id,step,variant,pixel],51*z,90*z,c=>{
   c.scale(z,z);c.translate(32,88);
   let [bg,fg,edge]=silks[id];if(variant===1)[bg,fg]=[fg,bg];if(variant===2){bg=cream;fg=id<5?steel:wine}
   const wave=step*TAU/10;
   let r=(j)=>-j*(variant===2?.18:.074)+sn(j*.077+wave)*j*.022;
   line(c,ink,1.35,0,0,r(43),-43,r(82),-82);
   line(c,'#b38c63',.5,.35,0,r(82)+.35,-82);
   line(c,ink,1,r(79)+3,-79,r(79)-18,-79.8);
   const pt=(a,i)=>[r(i)-1-a*(16+1.6*sn(i*.154+wave)), -i+a*(1.8*sn(i*.115+wave)+.4)];
   for(let i=26;i<79;i+=2){
    let a=pt(0,i),b=pt(1,i),d=pt(1,i+2.3),e=pt(0,i+2.3);
    let col=bg;
    if(id===9&&variant===0)col=i<41?fg:bg;
    if(id===2&&i<48&&Math.floor(i/7)%2)col=fg;
    if(id===4&&i<44)col=fg;
    poly(c,col,...a,...b,...d,...e);
    line(c,'rgba(43,30,16,.5)',.65,...b,...d)
   }
   line(c,edge,.9,...pt(0,28),...pt(1,28));
   let t=pt(.5,68);mon(c,id,t[0],t[1],6.1,fg,bg);
   if(id===5&&!variant){
    c.font='bold 7px Sen,"Noto Serif CJK JP",serif';c.fillStyle=fg;c.textAlign='center';
    for(let j=0;j<3;j++){let p=pt(.5,56-j*9);c.fillText(['大一','大万','大吉'][j],p[0],p[1]+3)}
   }else if(id===3||id===8||id===10||variant===1){let p=pt(.5,47);mon(c,id,p[0],p[1],5.2,fg,bg)}
   for(let j=0;j<5;j++)line(c,ink,.68,...pt(0,34+j*10),r(34+j*10)+.6,-34-j*10)
  })
 }
 smoke(i){
  let c=this.make(136,58),a=c.getContext('2d'),rand=this.rng;
  for(let j=0;j<780;j++){
   let x=rand()*2-1, y=rand()*2-1, q=1-x*x-y*y;
   if(q<0)continue;
   a.fillStyle=rand()>.28?'rgba(246,228,188,'+q*.83+')':'rgba(106,73,46,'+q*.53+')';
   a.fillRect(67+x*63,27+y*24,1+rand()*3,1+rand()*2)
  }return c
 }
 curtain(id){
  return this.sheet('camp'+id,530,202,c=>{
   c.scale(2,2);c.translate(132,64);
   const [bg,fg]=silks[id];
   for(let j=0;j<6;j++){
    let x=-113+j*38,y=j<3?Math.abs(j-2)*6:4*(j-2),dy=j<2?-6:4;
    line(c,ink,1.4,x,y+24,x,y-38);
    poly(c,bg,x,y-33,x+38,y+dy-33,x+38,y+dy+15,x,y+15);
    line(c,'#6e5844',.85,x,y-34,x+19,y+dy*.5-31,x+38,y+dy-34);
    line(c,'#897354',.65,x,y+14,x+39,y+dy+14);
    mon(c,id,x+19,y+dy*.5-10,13.3,fg,bg);
    line(c,'rgba(99,80,58,.20)',.94,x+4,y-31,x+5.5,y+13)
   }
   line(c,ink,1.25,115,27,115,-19)
  })
 }
}
class Procession{
 constructor(battle){
  this.b=battle;this.t=0;this.agents=[];this.units=[];this.motes=[];this.sortie=0;this.r=seeded(16351);
  this.hits=[];this.match=0;this.count=0;
  const r=this.r;
  for(const u of battle.units){
   const n=19+Math.ceil(u.cap/625);
   const group=[];
   this.units.push(group);
   let sign=u.side||1;
   for(let i=0;i<n;i++){
    const lord=i===0,rider=lord||i===3||i===23;
    const bearer=i===1||i===7||i===17||i===22||i===33;
    const painted=rider||!bearer&&(i%4===0||i===13);
    let kind=bearer?1:Math.floor(r()*4);if(kind===1&&!bearer)kind=0;
    let dx=-sign*(93-(i%6)*38+(r()-.5)*28),dy=(Math.floor(i/6)-(n/6-1)*.5)*27+(r()-.5)*24;
    if(lord){dx=0;dy=5}if(bearer){dx=sign*(50+r()*69);dy=(i===1?-7:i===7?-45:i===17?34:58)+r()*9}
    if(i===3){dx=-sign*64;dy=15}if(i===9){dx=-sign*23;dy=-45}
    let actor={u,i,key:this.count++,dx,dy,seed:r()*12,x:u.x+dx,y:u.y+dy,face:-sign,kind,rider,painted,bearer,lord,
      size:(lord?1.25:.89+r()*.26),variant:i===1?0:i===17?2:i===22?1:0,
      tint:u.id===10?8:(u.side===E?4:0)+[0,1,2,3][(i+u.id)%4],phase:r()*5,cadence:.75+r()*.51,
      hit:0,shock:0,vx:0,vy:0,charge:0,foe:null,walk:r()*10,pace:0,life:1,flight:false,run:0,fall:false};
    this.agents.push(actor);group.push(actor)
   }
  }
 }
 matchFighters(){
  let front=this.agents.filter(a=>a.life>0&&!a.flight&&!a.bearer&&!a.lord&&a.u.side!==0);
  const pairs=[];
  for(let a of front){
   if(a.u.side!==W)continue;
   for(let b of front){
    if(b.u.side!==E||Math.abs(a.u.x-b.u.x)>273||Math.abs(a.u.y-b.u.y)>209)continue;
    let dx=a.x-b.x,dy=a.y-b.y;
    let d=dx*dx+dy*dy*2.6;
    if(d>188*188)continue;
    if(a.foe===b)d*=.24;
    pairs.push({a,b,d})
   }
  }
  pairs.sort((p,q)=>p.d-q.d);
  for(let a of front){a.foe=null;a.load=0}
  for(let p of pairs)if(!p.a.foe&&!p.b.foe){p.a.foe=p.b;p.b.foe=p.a;p.a.load++;p.b.load++}
  for(let {a,b,d} of pairs){
   if(!a.foe&&b.load<2&&d<12300){a.foe=b;b.load++}
   if(!b.foe&&a.load<2&&d<12300){b.foe=a;a.load++}
  }
 }
 update(dt){
  this.t+=dt;this.match-=dt;
  if(this.match<=0){this.match=.35;this.matchFighters()}
  const t=this.t,grid=new Map();
  for(let a of this.agents){
   if(!a.life)continue;
   let {u,i,seed,rider,lord}=a;
   let sign=u.side||1;
   const n=this.units[u.id].length, keep=u.hp>0?Math.max(1,Math.ceil(n*Math.pow(u.hp/u.cap,.78))):0;
   if(i>=keep&&!a.flight){
    a.flight=true;a.run=0;a.fall=u.hp>0&&!a.rider&&!a.bearer&&a.key%3!==0;
    a.foe=null;
   }
   a.shock=Math.max(0,a.shock-dt*3.8);
   let tx=u.x+a.dx,ty=u.y+a.dy,foe=a.foe;
   let combat=false,velocity=rider?86:57,dx=0,dy=0;
   // Formations breathe and break into small, persistent one-to-one contests on contact.
   if(a.flight){
    a.run+=dt;a.face=sign;
    if(a.fall){tx=a.x;ty=a.y;a.life=clamp(1-(a.run-3)*.4,0,1)}
    else{tx=a.x+sign*130;ty=a.y+sn(seed)*60;a.life=clamp(1-(a.run-4)/2,0,1);velocity*=1.16}
   }else if(foe&&foe.life&&!foe.flight&&dist(a.u,foe.u)<250&&u.order!=='move'&&dist(a,u)<173){
    let sep=(a.rider?22:13)+(foe.rider?22:13);
    let dir=Math.sign(foe.x-a.x)||-sign;if(Math.abs(foe.x-a.x)<8)dir=a.face;
    a.face=dir;
    let cycle=t*2.4+a.seed;
    tx=foe.x-dir*(sep+sn(cycle)*6+4);ty=foe.y+sn(cycle*.62)*6;
    let vanguard=sign===1?foe:a;
    const lineX=(u.x+foe.u.x)*.5+sn(vanguard.seed*9.7)*73+sn(t*.33+vanguard.phase)*14;
    const lineY=(u.y+foe.u.y)*.5+clamp(vanguard.dy*1.62,-95,95)+sn(t*.45+vanguard.seed)*20;
    tx=lerp(tx,lineX-dir*sep*.54,.32);
    ty=lerp(ty,lineY,.34);
    if(dist(a,foe)<sep+14){
     combat=true;a.charge+=dt*(.58+a.cadence*.27);
     let beat=a.charge%1;
     if(beat>.38&&beat<.56&&Math.floor(a.charge)!==a.hit){
      a.hit=Math.floor(a.charge);foe.shock=1;
      this.hits.push({time:t,x:(a.x+foe.x)*.5,y:(a.y+foe.y)*.5-12,side:dir,seed:a.key})
     }
     tx+=dir*9*sn(Math.PI*2*beat-.95);velocity=38
    }
   }else{
    a.foe=null;
    let enemy=u.contact?this.b.units[u.engaged]:null;
    let face=enemy?Math.sign(enemy.x-u.x)||-sign:u.facing;
    if(u.contact&&enemy){
      tx=u.x+a.dx*.7;ty=u.y+a.dy*1.39;
      if(a.bearer||lord){tx=u.x-face*(a.bearer?38+(a.i%4)*22:42);ty=u.y+a.dy*1.65}
    }
    if(!a.bearer&&!lord){
     let r=seed+t*(.4+a.cadence*.22);
     tx+=sn(r)*12+sn(r*.35)*8;ty+=cs(.73*r)*9;
    }
    if(!u.moving&&rider&&!lord){tx+=sn(seed+t*.38)*18;ty+=cs(seed+t*.29)*12}
    if(u.moving&&Math.abs(tx-a.x)>10)a.face=Math.sign(tx-a.x);
    else if(face)a.face=face
   }
   if(!a.flight){tx=clamp(tx,20,1480);ty=clamp(ty,56,612)}
   a.fighting=combat;
   dx=tx-a.x;dy=ty-a.y;
   let d=Math.hypot(dx,dy),v=Math.min(d*(a.flight?4:combat?6.4:2.9),velocity*a.cadence);
   let vx=d?dx*v/d:0,vy=d?dy*v/d:0;
   if(a.shock>0){vx-=a.face*a.shock*39}
   let k=1-Math.exp(-dt*10);a.vx=lerp(a.vx,vx,k);a.vy=lerp(a.vy,vy,k);
   a.x+=a.vx*dt;a.y+=a.vy*dt;
   a.pace=Math.hypot(a.vx,a.vy);
   a.walk+=dt*Math.max(a.pace*.051,a.pace>9?.92:.09);
   if(a.flight)continue;
   const gx=Math.floor(a.x/34),gy=Math.floor(a.y/34);
   for(let j=gy-1;j<=gy+1;j++)for(let i=gx-1;i<=gx+1;i++){
    let list=grid.get(j*100+i);if(!list)continue;
    for(let b of list){
     let dx=a.x-b.x,dy=(a.y-b.y)*1.38,dd=dx*dx+dy*dy;
     const req=(rider?20:11.2)+(b.rider?20:11.2);
     if(dd>=req*req||dd<.0001)continue;
     const q=Math.sqrt(dd),p=(req-q)/q*Math.min(.44,dt*11);
     a.x+=dx*p;a.y+=dy*p*.74;b.x-=dx*p;b.y-=dy*p*.74
    }
   }
   let key=gy*100+gx;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(a)
  }
  this.hits=this.hits.filter(h=>t-h.time<.65)
 }
}
function paintView(w,h,z,ox,oy,rotated=false){
 const pw=w*z,ph=h*z;
 const factor=rotated?Math.min(w/690,h/1120):Math.min(w/1500,h/640);
 return {z,w,h,ox,oy,rotated,pw,ph,unit:factor*z,
  point:(p)=>rotated?{x:ox+pw*(.06+.88*p.y/650),y:oy+ph*(.067+.86*p.x/1500)}:{x:ox+pw*p.x/1500,y:oy+ph*(.123+.823*p.y/650)},
  inverse:(x,y)=>rotated?{x:((y-oy)/ph-.067)*1500/.86,y:((x-ox)/pw-.06)*650/.88}:{x:(x-ox)*1500/pw,y:((y-oy)/ph-.123)*650/.823}
 }
}
function emakiCamera(scene,time,w,h,title=false){
 const shots=[
 [0,752,298,1.09,741,289,1.35,'慶長五年','九月十五日'],
 [4.8,1018,233,2.28,776,245,3.04,'井伊直政','先陣を駆ける'],
 [10,745,228,3.85,685,200,3.16,'',''],
 [15.4,455,418,1.98,845,446,2.65,'関ヶ原','両軍激突'],
 [20.5,1275,326,3.74,1328,302,3.16,'徳川家康','東軍を指揮'],
 [25.5,173,320,3.04,212,300,3.54,'石田三成','西軍を率いる'],
 [30.5,736,504,2.3,718,427,2.85,'',''],
 [35.2,661,288,1.62,750,324,1.02,'天下分け目','関ヶ原'],
 [41,0,0,1,0,0,1,'','']];
 const t=time%41;
 let i=0;while(i<shots.length-2&&t>=shots[i+1][0])i++;
 let [start,x,y,z,xx,yy,zz,head,sub]=shots[i],dur=shots[i+1][0]-start;
 let f=(t-start)/dur,e=easing(f)*.54+f*.46;
 let tx=lerp(x,xx,e),ty=lerp(y,yy,e),zoom=lerp(z,zz,e);
 if(title){
  tx=733+sn(time*.19)*64;ty=318+sn(time*.25)*58;
  zoom=1.32+.24*(.5+.5*sn(time*.18-.9));head='';sub='';
 }else if(time>=41||scene.resumeShot){
  const b=scene.b, key=Math.floor(time/41)*8+i;
  const live=b.units.filter(u=>u.hp&&u.side),front=live.filter(u=>u.contact);
  const pair=front.length?front:live;
  if(scene.lens?.key!==key||!scene.lens?.focus.hp){
   const focus=(i===4?b.units[0]:i===5?b.units[5]:i===6&&b.units[10].side&&b.units[10].hp?b.units[10]:pair[(i+Math.floor(time/41)*3)%pair.length])||b.units[0];
   scene.lens={key,focus}
  }
  const u=scene.lens.focus,foe=u.contact&&b.units[u.engaged];
  if(i===0||i===7){head='関ヶ原';sub=['辰の刻','巳の刻','午の刻','未の刻','申の刻'][Math.floor((b.t+30)/60)];}
  else{
   tx=(foe?(u.x+foe.x)*.5:u.x)+(e-.5)*78;ty=(foe?(u.y+foe.y)*.5:u.y)-22;
   head=i===2||i===6?'':u.name;sub=army(u.side)+(u.leader?'大将':u.contact?'交戦中':u.moving?'進軍中':'布陣');
  }
 }else if((i===2||i===6||i===1||i===3)&&scene.b.t>4){
  let a=i===2||i===1?scene.b.units[6]:scene.b.units[7];
  if(!a.hp||!a.contact)a=scene.b.units.find(u=>u.hp&&u.contact&&u.side===-1)||a;
  if(a&&a.contact){
   let b=scene.b.units[a.engaged];tx=lerp(tx,(a.x+b.x)/2,.65);ty=lerp(ty,(a.y+b.y)/2-24,.64);
  }
 }
 if(w/h<1.5){zoom*=Math.min(2.7,1.7/(w/h))}
 let ww=w*zoom,hh=ww/2.1;
 if(hh<h){hh=h;ww=h*2.1}
 let l=clamp(w/2-tx/1500*ww,w-ww,0),top=clamp(h*.5-(.123+ty/650*.823)*hh,h-hh,0);
 let view=paintView(ww,hh,1,l,top);
 view.w=w;view.h=h;view.caption={head,sub,alpha:Math.min(easing((t-start)*2),easing((dur-t+start)*2.15)),shot:i};
 return view
}
class Panorama{
 constructor(kit){this.art=kit;this.retainers=[];this.press=[];this.hitboxes=[];
  const r=seeded(91916);
  // A rear guard and each lord's curtain enclosures. The runners use separate paths.
  for(let [id,x,y,z] of [[5,145,297,1],[0,1351,300,1],[9,282,76,.64],[3,1189,82,.65],[10,756,568,.64]]){
   this.press.push({x,y,id,z});
   for(let j=0;j<15;j++)this.retainers.push({x:x+(j%8-3.55)*26*z+(r()-.5)*13,y:y+z*(r()*16+Math.floor(j/8)*19-5),
    id,z:z*.86,seed:r()*7,flag:j===0||j===7||j===2||j===5,side:id<5?1:-1})
  }
  for(let j=0;j<55;j++){
   let right=j>26,x=right?1240+(j-27)*8.9:28+j*10;
   this.retainers.push({x,y:476+sn(j*.29)*12+r()*16,id:right?4:8,side:right?1:-1,z:.7+r()*.1,seed:r()*8,flag:j%4===0})
  }
  this.leaves=Array.from({length:60},()=>[r(),r(),r(),r()])
 }
 draw(c,v,s,t,pixel=true,select=-1,adrift=true){
  let {w,h,unit,point,ox,oy,pw,ph}=v;
  const art=this.art, deck=[],trails=[],tm=s.t;
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';
  c.drawImage(pixel?art.img.silk:art.img.field,ox,oy,pw,ph);
  c.imageSmoothingEnabled=!pixel;
  let visible=(p,r)=>p.x>-r&&p.x<w+r&&p.y>-r&&p.y<h+r;
  if(!v.rotated){
   for(let camp of this.press){
    let p=point(camp),k=unit*camp.z;
    if(!visible(p,168*k))continue;
    let panel=art.curtain(camp.id);c.drawImage(panel,p.x-131*k,p.y-61*k,265*k,101*k)
   }
   for(let a of this.retainers){
    let x=a.x+sn(a.seed+t*.65)*3,y=a.y+cs(a.seed+t*.32)*2,p=point({x,y});
    if(!visible(p,unit*85))continue;
    deck.push({p,k:unit*a.z,guard:a})
   }
   for(let j=0;j<14;j++){
    const d=j%2?1:-1,group=j%2?5:0;
    const f=((tm*.068+j*.183)%1);
    let p=point({x:d===1?96+f*444:1404-f*444,y:318+sn(j*2.1)*120+sn(f*4.4+j)*40});
    if(visible(p,unit*56))deck.push({p,k:unit*.87,messenger:{d,group,j}})
   }
  }
  for(let a of s.agents){
   if(!a.life)continue;
   let p=point(a),k=unit*a.size*clamp(.81+(p.y-oy)/ph*.32,.79,1.2);
   if(!visible(p,110*k))continue;
   deck.push({p,k,a});
   if((a.pace>14||a.fighting)&&!a.fall&&(a.key%3===1||a.rider))trails.push({p,k,a})
  }
  if(select>=0){
   let a=s.units[select][0],p=point(a);
   c.save();c.translate(p.x,p.y);c.scale(unit,unit);
   oval(c,'rgba(252,223,126,.26)',0,1,48,14);
   c.beginPath();c.ellipse(0,1,47,13,0,0,TAU);c.strokeStyle='#503416';c.lineWidth=3;c.stroke();c.strokeStyle='#fff5bc';c.lineWidth=1.6;c.stroke();
   c.restore()
  }
  for(let {p,k,a} of trails){
   const q=(a.seed+tm*.82)%1;
   let ww=(36+q*42)*k; c.globalAlpha=.52*(1-q);
   c.drawImage(art.dust[a.key%6],p.x-ww*.5-a.face*q*27*k,p.y-(10+q*13)*k,ww,ww*.44)
  }
  c.globalAlpha=1;
  deck.sort((a,b)=>a.p.y-b.p.y);this.hitboxes=[];
  for(let {p,k,a,guard,messenger} of deck){
   if(guard){
    let {id,side,seed,flag}=guard;
    c.save();c.translate(p.x,p.y);c.scale(-side*k,k);
    if(flag)c.drawImage(art.banner(id,Math.floor(t*3+seed)%10,0,pixel),-23,-75,44,78);
    c.drawImage(art.foot(id===10?8:side===1?6:1,20,flag?1:2,pixel),-30,-42+sn(t*2+seed)*.8,75,45);c.restore();continue
   }
   if(messenger){
    let {d,j}=messenger;
    c.save();c.translate(p.x,p.y);c.scale(d*k,k);
    let run=Math.floor(tm*6+j*7)%4;
    if(j%3===0)c.drawImage(art.cel(true,d===1?1:3,[0,1,2,0][run],pixel),-29,-43,55,44);
    else c.drawImage(art.foot(d===1?2:4,Math.floor(tm*10+j*7)%10,2,pixel),-29,-41,74,44);
    c.restore();continue
   }
   let face=a.face,u=a.u;
   if(v.rotated&&u.contact&&u.engaged>=0)face=Math.sign(s.b.units[u.engaged].y-a.y)||face;
   if(!a.flight)this.hitboxes.push([a.u.id,p.x,p.y,k,a.rider?27:10,a.bearer?74:a.rider?47:24]);
   c.save();c.translate(Math.round(p.x),Math.round(p.y));c.scale(k*face,k);
   if(a.life!==1)c.globalAlpha=a.life;
   const moving=a.pace>9&&!a.fall,walk=a.walk%1,blow=a.charge%1;
   const height=a.lord?57:a.rider?50:32;
   if(a.fall){
    c.translate(0,-2);c.rotate(-1.39*easing(a.run*2.8));c.translate(0,4);
   }else oval(c,'rgba(75,45,23,.17)',0,0,a.rider?22:8,a.rider?3:1.5);
   const idle=sn(t*2.1+a.seed)*.69;
   const stride=moving?sn(walk*TAU)*1.4:idle;
   if(a.bearer){
    const sign=u.id===10&&u.side!==0?general(u.side):u.id;
    const flag=art.banner(sign,Math.floor(t*5+a.seed)%10,a.variant,pixel);
    c.save();c.translate(3,-2+stride*.65);c.rotate((moving?-.16:-.02)+.035*sn(t*2+a.seed));c.drawImage(flag,-32,-84,51,90);c.restore()
   }
   if(a.rider||a.painted){
    const r=a.rider?(a.lord?0:1):a.i%3===0?1:0;
    let row=(u.side===1||u.id===10&&u.side===0?2:0)+r;
    if(u.id===1&&a.rider)row=1;
    else if(a.rider&&a.lord&&!u.leader&&u.id!==10)row=u.side===1?3:1;
    let pose=0;
    if(a.rider){
     pose=a.fighting?[0,3,3,0,2,0][Math.floor(blow*6)]:
      moving?[2,0,1,1,0,2][Math.floor(walk*6)]:((t*.13+a.seed)%1>.92&&a.lord?3:0)
    }else if(a.fighting)pose=r?[1,2,2,3,3,0,0,0][Math.floor(blow*8)]:[1,0,0,3,3,3,2,0][Math.floor(blow*8)];
    else if(moving)pose=(r?[0,1,0,1]:[0,1,2,1])[Math.floor(walk*4)];
    else pose=r?1:0;
    let tile=art.cel(a.rider,row,pose,pixel);
    let hh=height*(a.rider?1.05:r?1.17:1.19),ww=hh*(a.rider?1.25:1);
    let bias=a.rider?.5:r?[.39,.46,.46,.4][pose]:[.43,.43,.40,.35][pose];
    let baseline=a.rider?(pose===1?.9:.963):(r?.905:.88);
    c.drawImage(tile,-bias*ww,-baseline*hh+stride-a.shock*2,ww,hh);
   }else{
    let pose=a.fighting?10+Math.floor(blow*10):moving?Math.floor(walk*10):20;
    let tile=art.foot(a.tint,pose,a.kind,pixel);
    c.drawImage(tile,-32,-45+(moving?0:idle)-a.shock*2,80,48)
   }
   c.restore()
  }
  for(let item of s.hits){
   let p=point(item),f=(tm-item.time)/.65;
   if(!visible(p,60*unit))continue;
   c.save();c.globalAlpha=.77*(1-f);
   c.drawImage(art.dust[item.seed%6],p.x-(23+14*f)*unit,p.y-(7+16*f)*unit,(42+28*f)*unit,22*unit);
   if(f<.46)for(let j=0;j<6;j++){
    let angle=j*2.4+item.seed,r=unit*(1+28*f);
    c.fillStyle=j%2?'#fff7cc':'#eba337';
    c.fillRect(p.x+r*cs(angle),p.y+sn(angle)*r,unit*2.1,unit*1.46)
   }
   c.restore()
  }
  if(adrift)for(let [x,y,r,z] of this.leaves){
   let xx=(x*pw+t*(6+r*9))%pw+ox,yy=oy+(y*ph+t*7+8*sn(t*.93+z*9))%ph;
   if(xx<0||xx>w||yy<0||yy>h)continue;
   c.globalAlpha=.3+.25*sn(t+z*7);c.fillStyle=r<.46?'#fdf2cc':'#b34023';c.fillRect(xx,yy,unit*2.3,unit*1.46)
  }
  c.restore()
 }
 finish(c,w,h,film,cap,captionFont='Sen, "Noto Serif CJK JP"'){
  c.save();
  let wash=c.createRadialGradient(.5*w,.47*h,.16*h,.5*w,.47*h,Math.hypot(w,h)*.55);
  wash.addColorStop(0,'rgba(90,47,11,0)');wash.addColorStop(.7,'rgba(61,39,17,.03)');wash.addColorStop(1,film?'rgba(34,24,16,.42)':'rgba(50,35,19,.25)');
  c.fillStyle=wash;c.fillRect(0,0,w,h);
  if(film){
   const band=Math.min(h*.056,w*.063);
   c.fillStyle='#0c0b0aeF';c.fillRect(0,0,w,band);c.fillRect(0,h-band,w,band);
   if(cap&&cap.head){
    const size=Math.min(h*.112,w*.09);
    c.globalAlpha=cap.alpha;
    c.textAlign='center';c.textBaseline='middle';c.shadowColor='#201c13a0';c.shadowBlur=size*.17;
    function vertical(str,x,y,fs,fill){
     c.fillStyle=fill;c.font='bold '+fs+'px '+captionFont;
     for(let [i,l] of [...str].entries())c.fillText(l,x,y+i*fs*1.08)
    }
    vertical(cap.head,w-size*1.18,band+size*1.05,size,'#fff9e9');
    vertical(cap.sub,size*1.13,h-band-size*.9-(cap.sub.length-1)*size*.75,size*.695,'#fff9e9')
   }
  }
  c.restore()
 }
}
