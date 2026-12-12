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
  this.cacheBytes=0;this.limit=52*1024*1024
 }
 sheet(key,w,h,paint){
  const old=this.cache.get(key);
  if(old){this.cache.delete(key);this.cache.set(key,old);return old}
  const can=this.make(w,h);paint(can.getContext('2d'));
  this.cache.set(key,can);this.cacheBytes+=w*h*4;
  // Bound expanded RGBA surfaces when many styles/frames have been seen.
  while(this.cacheBytes>this.limit&&this.cache.size>1){
   const first=this.cache.keys().next().value,tile=this.cache.get(first);
   this.cacheBytes-=tile.width*tile.height*4;this.cache.delete(first)
  }
  return can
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
 if(!title){
  const crossing=scene.b.firstCrossing,join=scene.b.units[10],now=scene.b.t;
  if(now-join.joinAt<5){
   tx=join.x;ty=join.y-25;zoom=2.65;head='小早川秀秋';sub=army(join.side)+'に参戦';
  }else if(crossing&&now-crossing.time<3.8){
   const unit=scene.b.units[crossing.id];
   tx=unit.x;ty=unit.y-25;zoom=3.15;head=unit.name;sub=crossing.kind==='bridge'?'橋に迫る':'浅瀬を渡る';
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
  drawLandscape(c,v,art,pixel,tm);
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
    if(!visible(p,unit*85)||!Terrain.passable({x,y}))continue;
    deck.push({p,k:unit*a.z,guard:a})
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
   if(Terrain.kind(a)==='ford'){
    for(let j=-1;j<=1;j++){
     const f=(q+j*.33+1)%1;
     oval(c,'#fffcdecb',p.x+j*f*12*k,p.y-24*k*f*(1-f),1.15*k,1.6*k)
    }
    continue
   }
   let ww=(36+q*42)*k; c.globalAlpha=.52*(1-q);
   c.drawImage(art.dust[a.key%6],p.x-ww*.5-a.face*q*27*k,p.y-(10+q*13)*k,ww,ww*.44)
  }
  c.globalAlpha=1;
  deck.sort((a,b)=>a.p.y-b.p.y);this.hitboxes=[];
  for(let {p,k,a,guard} of deck){
   if(guard){
    let {id,side,seed,flag}=guard;
    c.save();c.translate(p.x,p.y);c.scale(-side*k,k);
    if(flag)c.drawImage(art.banner(id,Math.floor(t*3+seed)%10,0,pixel),-23,-75,44,78);
    if(flag)drawInfantry(c,art,{role:'flag',u:guard},{state:'idle',variant:0,frames:4,frame:Math.floor(t*2+seed)%4},pixel);
    else{
     // Keep the original painted figures as attendants at the camps.
     const mounted=seed<.65,row=(side===1?2:0)+(mounted||seed>4?1:0);
     const tile=art.cel(mounted,row,0,pixel);
     if(mounted)c.drawImage(tile,-29,-43,55,44);
     else c.drawImage(tile,-15,-31+sn(t*2+seed)*.8,35,35)
    }
    c.restore();continue
   }
   let face=a.face,u=a.u;
   if(v.rotated){
    const target=a.foe||s.b.units[a.volley?.target]||s.b.units[u.engaged];
    face=(target&&target.hp!==0?Math.sign(target.y-a.y):Math.abs(a.vy)>4?Math.sign(a.vy):0)||face;
   }
   if(!a.flight)this.hitboxes.push([a.u.id,p.x,p.y,k,a.rider?27:10,a.bearer?74:a.rider?47:24]);
   c.save();c.translate(Math.round(p.x),Math.round(p.y));c.scale(k*face,k);
   if(a.life!==1)c.globalAlpha=a.life;
   if(!a.fall)oval(c,'rgba(75,45,23,.19)',0,0,a.rider?22:8,a.rider?3:1.5);
   const anim=Motion.pose(a,tm||t);
   if(a.bearer){
    const cloth=art.banner(u.id,Math.floor(tm*5+a.seed)%10,a.variant,pixel);
    const lift=anim.state==='signal'?(u.id===5?9:4)*sn(anim.frame*Math.PI/8):0;
    const delay=u.id===1?[.44,0,.22][a.variant]:0;
    const wave=u.id===1?sn(Math.PI*clamp((tm-u.signalAt-delay)/.85,0,1)):0;
    const lean=(a.flight?-.65:a.pace>9?-.16:-.02)-(1-u.morale/100)*.34-wave*.34;
    c.save();c.translate(3,-2-lift);c.rotate(lean+.035*sn(tm*2+a.seed));
    c.drawImage(cloth,-32,-84,51,90);
    if(u.id===10&&u.side){
     // Add a small ally streamer, never replace Kobayakawa's crest.
     const color=u.side===E?'#215985':'#a82418';
     poly(c,color,-1,-69,16,-66,12,-62,16,-57,-1,-59);
     mon(c,general(u.side),6,-63,3.7,cream,color);
    }
    c.restore()
   }
   if(a.lord&&u.id===8&&Terrain.kind(a)==='hill')c.rotate(clamp(a.vy/280,-.1,.1));
   if(a.rider)drawRider(c,art,a,anim,pixel);
   else drawInfantry(c,art,a,anim,pixel);
   c.restore()
  }
  drawVolleys(c,v,s,adrift);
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

function drawVolleys(c,v,s,animated){
 for(const shot of s.shots){
  const origin=v.point(shot),dest=v.point(shot.end),k=v.unit*shot.a.size*clamp(.81+(origin.y-v.oy)/v.ph*.32,.79,1.2);
  const face=Math.sign(dest.x-origin.x)||shot.face;
  const tip=infantryEffectOrigin(shot.role,shot.variant);
  const x=origin.x+tip.x*face*k,y=origin.y+tip.y*k;
  const time=Math.max(0,s.t-shot.start),phase=clamp(time/(shot.impact-shot.start),0,1);
  const dx=dest.x-x,dy=dest.y-y-13*k;
  c.save();
  if(shot.role==='bow'&&phase<1){
   const lift=Math.min(85*k,Math.hypot(dx,dy)*.3);
   c.translate(x+phase*dx,y+phase*dy-4*lift*phase*(1-phase));
   c.rotate(Math.atan2(dy-4*lift*(1-2*phase),dx));c.scale(k,k);
   line(c,'#3c2616',1.3,-17,0,0,0);
   poly(c,ink,3,0,-2,-1.7,-1,0,-2,1.7);
   poly(c,cream,-13,0,-18,-1.8,-17,0,-18,1.8)
  }else if(shot.role==='gun'){
   c.translate(x,y);c.scale(k*face,k);
   if(animated&&time<.105)poly(c,'#ffdb78',-2,0,7,-3,5,-1,14,0,5,1,8,4);
   for(let j=0;j<4;j++){
    const f=clamp(time*1.55-j*.055,0,1),r=4+f*(8+j);
    c.globalAlpha=.66*(1-f);
    oval(c,j%2?'#fff6da':'#c7baa2',4+f*(20+j*4),-f*(12+j*5)+j-2,r*1.35,r)
   }
  }
  c.restore();
  if(shot.event.hit&&s.t-shot.impact<.22){
   const f=(s.t-shot.impact)/.22;
   c.save();c.globalAlpha=1-f;
   for(let j=-1;j<=1;j++)line(c,cream,1.25*k,dest.x,dest.y-8*k,dest.x+j*12*k*f,dest.y-k*(10+f*13));
   c.restore()
  }
 }
}
