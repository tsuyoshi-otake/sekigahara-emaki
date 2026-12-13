// Shared canvas renderer. The army centroid follows orders. Each retainer has his own
// position, gait, opponent, recovery interval and escape route.
const TAU=Math.PI*2,sn=Math.sin,cs=Math.cos,lerp=(a,b,t)=>a+(b-a)*t;
const easing=t=>clamp(t,0,1)**2*(3-2*clamp(t,0,1));
function line(c,col,w,...p){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()
}
function poly(c,col,...p){
 c.fillStyle=col;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()
}
function oval(c,col,x,y,w,h){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()}
const ink='#282323',cream='#e6ddc6',wine='#924335',steel='#405665',ocher='#b1905c';
class Workshop{
 constructor(images,create){
  this.img=images;this.injuryLevel=2;this.mist=false;this.historicFlags=false;this.make=create;this.cache=new Map();
  this.dust=[];this.rng=seeded(3146);
  for(let i=0;i<6;i++)this.dust.push(this.smoke(i));
  this.cacheBytes=0;this.limit=52*1024*1024;
  // Two small, stationary pigment tiles. Only newly painted cels incur a
  // compositing pass. The grain never advances when the animation ticks.
  this.weave=[false,true].map(silk=>{
   const tile=this.make(96,96),ctx=tile.getContext('2d'),r=seeded(1610);
   ctx.fillStyle=silk?'#c9b39422':'#cd94470a';ctx.fillRect(0,0,96,96);
   for(let i=0;i<3456;i++){
    ctx.fillStyle=i%2?'#fff7cd30':'#46382b25';
    ctx.fillRect(r()*96,r()*96,.65+r()*1.55,.5+r())
   }
   for(let i=0;i<96;i++){
    ctx.fillStyle=i%2?'#66311b16':'#feffec22';
    ctx.fillRect(i,r()*96,.5,4+r()*10)
   }
   return tile
  })
 }
 paper(pixel,terrain){
  return preparedPaper(this,pixel,terrain)
 }
 cached(key,render){
  const old=this.cache.get(key);
  if(old){this.cache.delete(key);this.cache.set(key,old);return old}
  const can=render();
  this.cache.set(key,can);this.cacheBytes+=can.width*can.height*4;
  while(this.cacheBytes>this.limit&&this.cache.size>1){
   const first=this.cache.keys().next().value,tile=this.cache.get(first);
   this.cacheBytes-=tile.width*tile.height*4;this.cache.delete(first)
  }
  return can
 }
 sheet(key,w,h,paint){
  return this.cached(key,()=>{
   const can=this.make(w,h);paint(can.getContext('2d'));return can
  })
 }
 figure(key,w,h,pixel,paint){
  const small=pixel||this.overview;
  const prefix=pixel?'silk/':small?'wide/':'gold/';
  return this.cached(prefix+key,()=>makeCel(this,key,w,h,pixel,small,paint))
 }
 banner(id,step,variant,pixel,mirror=false){
  return paintedBanner(this,id,step,variant,pixel,mirror)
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
 curtain(id,pixel){
  return this.sheet('camp'+id+pixel,530,304,c=>{
   c.scale(2,2);c.translate(132,115);
   const [bg,fg]=silks[id],knot='#725138',y=[12,6,0,4,8,12,16];
   // The two headquarters are marked above the curtains by a fan of
   // streamers and one broad, slightly tilted command standard.
   if(id===0||id===5){
    for(let j=0;j<6;j++){
     const x=(id===0?1:-1)*(j*24-68),t=-82+j*4;
     line(c,ink,1,x,2,x,t);
     line(c,knot,.6,x-1,t+3,x+13,t+3);
     poly(c,id===0?'#e5e1d6':j%2?'#433938':'#9c4336',x+.6,t+3,x+12,t+3,x+11,t+42,x+1,t+41);
     poly(c,cream,x,t,x+14,t-.6,x+11,t+.9,x+13,t+1.7,x,t+2);
     if(j%2===0)mon(c,id,x+6,t+11,4,id===0?ink:cream,bg)
    }
    c.save();c.translate(id===0?-93:93,-22);c.rotate(id===0?-.26:.26);
    if(id===5)c.scale(-1,1);
    line(c,ink,1.55,0,20,0,-87);line(c,knot,1,-2,-85,39,-85);
    poly(c,bg,1,-84,37,-84,36,-71,38,-54,36,-33,1,-35);
    line(c,fg,2.2,1,-44,10,-44,28,-42,37,-43);
    mon(c,id,18,-65,12,fg,bg);c.restore()
   }
   for(let j=0;j<7;j++){
    const x=-114+j*38;
    line(c,ink,1.4,x,y[j]+20,x,y[j]-38);
    line(c,'#a4764d',.54,x-.32,y[j]+19,x-.32,y[j]-37);
    oval(c,'#a98652',x,y[j]-38,1,1);
    if(j===6)break;
    c.save();c.translate(x,y[j]);c.transform(1,(y[j+1]-y[j])/38,0,1,0,0);
    c.beginPath();c.moveTo(.6,-33);c.quadraticCurveTo(19,-28,37.5,-33);
    c.lineTo(37,12);c.quadraticCurveTo(18,16,1,12);c.closePath();
    c.fillStyle=bg;c.fill();c.strokeStyle=knot;c.lineWidth=.55;c.stroke();
    const folds=c.createLinearGradient(0,0,38,0);
    for(const [t,col] of [[0,'#361e1870'],[.08,'#5a382839'],[.15,'#fffbdb28'],
       [.22,'#4d311922'],[.46,'#fffee722'],[.78,'#633a2618'],[.89,'#fff7d424'],[1,'#432d1c62']])
     folds.addColorStop(t,col);
    c.fillStyle=folds;c.fill();
    if(id===0||id===5){
     const dye=id===0?'#74899899':'#8d4333b0';
     for(const t of [-30,3]){
      c.beginPath();c.moveTo(1,t);c.quadraticCurveTo(19,t+4,37,t);
      c.lineWidth=4;c.strokeStyle=dye;c.stroke()
     }
    }
    if((id!==0&&id!==5)||j%2===id%2){
     c.save();c.globalAlpha=.88;mon(c,id,19,-10,id===0||id===5?8.8:10.7,fg,bg);c.restore()
    }
    for(let i=0;i<7;i++){
     const x=3+i*5.3,t=-33+1.9*sn(x/38*Math.PI);
     line(c,cream,.85,x,t+1,x,t-1,x+1.1,t-.9)
    }
    for(const edge of [-32,11.1]){
     c.beginPath();c.moveTo(1,edge);c.quadraticCurveTo(19,edge+4.5,37,edge);
     c.lineWidth=.7;c.strokeStyle='#89694f91';c.stroke()
    }
    for(const t of [-33,9])line(c,knot,.8,-1,t,2,t+.8,0,t+1.5);
    c.restore()
   }
   c.globalCompositeOperation='source-atop';
   c.fillStyle=c.createPattern(this.weave[+pixel],'repeat');c.fillRect(-132,-115,265,152)
  })
 }
}
const portraitField=(w,h)=>h>w*.94;
// Leave room for the mountains and the rear camps in either orientation.
// pw/ph describe the pannable viewport. The actual field fits inside it,
// with a single scale for ground, figures and pointer coordinates.
const landscapeFrame={w:1500,h:790,left:0,top:97};
const portraitFrame={w:740,h:1740,left:45,top:120};
function paintView(w,h,z,ox,oy,rotated=false,constrain=false){
 const frame=rotated?portraitFrame:landscapeFrame,pw=w*z,ph=h*z;
 const unit=Math.min(pw/frame.w,ph/frame.h);
 // In command mode, a wide or square display may have more space than
 // the map on one axis. Panning should never leave only the border in view.
 if(constrain){
  const pan=(offset,viewport,available,field)=>{
   const center=(viewport-available)*.5,extent=Math.max(0,field-viewport)*.5;
   return clamp(offset,center-extent,center+extent)
  };
  ox=pan(ox,w,pw,frame.w*unit);oy=pan(oy,h,ph,frame.h*unit)
 }
 const stage={ox:ox+(pw-frame.w*unit)*.5,oy:oy+(ph-frame.h*unit)*.5,pw:frame.w*unit,ph:frame.h*unit};
 const left=stage.ox+frame.left*unit,top=stage.oy+frame.top*unit;
 return {z,w,h,ox,oy,rotated,pw,ph,stage,unit,
  point:p=>rotated?{x:left+p.y*unit,y:top+p.x*unit}:{x:left+p.x*unit,y:top+p.y*unit},
  inverse:(x,y)=>rotated?{x:(y-top)/unit,y:(x-left)/unit}:{x:(x-left)/unit,y:(y-top)/unit}
 }
}
// The gold screen stays at full extent. Keep its projection independent of
// command zoom and reuse it so the ground layer can be cached between frames.
function watchCamera(scene,time,w,h,pixel){
 if(pixel)return emakiCamera(scene,time,w,h);
 let v=scene.overview;
 if(!v||v.w!==w||v.h!==h){
  v=paintView(w,h,1,0,0,portraitField(w,h));
  v.overview=true;scene.overview=v
 }
 return v
}
function watchEvent(b){
 const join=b.units[10],contact=b.firstContact;
 if(b.t-join.joinAt<5)return {unit:join,head:join.name,sub:army(join.side)+'に参戦',zoom:2.65};
 if(contact&&b.t-contact.time<3.8){
  const unit=b.units[contact.id];
  return {unit,head:unit.name,sub:'先陣が激突',zoom:3.15}
 }
 return null
}
function emakiCamera(scene,time,w,h,title=false){
 const shots=[
 [0,752,298,1.09,741,289,1.35,'慶長五年','九月十五日'],
 [4.8,1018,233,2.28,776,245,3.04,'井伊直政','先陣を駆ける'],
 [10,745,228,3.85,685,200,3.16,'',''],
 [15.4,455,418,1.98,845,446,2.65,'関ヶ原','両軍激突'],
 [20.5,1230,264,2.68,1295,280,2.79,'徳川家康','東軍を指揮'],
 [25.5,172,264,2.63,209,272,2.85,'石田三成','西軍を率いる'],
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
 }else{
  const b=scene.b,units=b.units,join=units[10],now=b.t,event=watchEvent(b);
  const cycle=Math.floor(time/41),dynamic=cycle>0||scene.resumeShot,key=cycle*8+i;
  if(event){
   tx=event.unit.x;ty=event.unit.y-25;zoom=event.zoom;head=event.head;sub=event.sub;
  }else if(i===0||i===7){
   if(dynamic){head='関ヶ原';sub=['辰の刻','巳の刻','午の刻','未の刻','申の刻'][Math.floor((now+30)/60)]}
  }else if(dynamic||((i<=3||i===6)&&now>4)){
   // Keep the same subject for a cut, even if it briefly leaves contact.
   const lens=scene.lens?.key===key?scene.lens:(scene.lens={key});
   if(!lens.focus?.hp){
    const live=units.filter(u=>u.hp&&u.side),front=live.filter(u=>u.contact);
    const pool=front.length?front:live,opening=units[i<=2?6:7];
    if(dynamic)lens.focus=(i===4?units[0]:i===5?units[5]:i===6&&join.side&&join.hp?join:pool[(i+cycle*3)%pool.length])||units[0];
    else lens.focus=opening.hp&&opening.contact?opening:front.find(u=>u.side===W)||opening;
    lens.foe=null;lens.caption=''
   }
   const u=lens.focus,enemy=u.contact&&units[u.engaged],hold=.28;
   // A short release delay keeps both framing and caption stable near the
   // engagement boundary. These timers are in film seconds, even at 4x.
   if(!lens.foe?.hp||time>lens.until)lens.foe=null;
   if(enemy?.hp&&(!lens.foe||lens.foe===enemy)){lens.foe=enemy;lens.until=time+hold}
   const foe=lens.foe,x=foe?(u.x+foe.x)*.5:u.x,y=foe?(u.y+foe.y)*.5:u.y;
   if(dynamic){
    tx=x+(e-.5)*78;ty=y-22;
    head=i===2||i===6?'':u.name;
    const status=u.leader?'大将':foe?'交戦中':u.moving?'進軍中':'布陣';
    if(lens.pending!==status){lens.pending=status;lens.since=time}
    if(!lens.caption||time-lens.since>=hold)lens.caption=status;
    sub=army(u.side)+lens.caption
   }else if(foe){tx=lerp(tx,x,.65);ty=lerp(ty,y-24,.64)}
   // Sound and drawing can request the same frame. A zero delta must not
   // advance the pan twice. New cuts start directly on their own subject.
   const dt=time-lens.time;
   if(dt>=0&&dt<.5){
    const blend=Math.min(1-Math.exp(-dt*6),dt*140/(Math.hypot(tx-lens.x,ty-lens.y)||1));
    tx=lerp(lens.x,tx,blend);ty=lerp(lens.y,ty,blend)
   }
   lens.x=tx;lens.y=ty;lens.time=time
  }
 }
 if(w/h<1.5){zoom*=Math.min(2.7,1.7/(w/h))}
 const frame=landscapeFrame,scale=Math.max(w*zoom/frame.w,h/frame.h);
 const ww=scale*frame.w,hh=scale*frame.h;
 const l=clamp(w*.5-(tx+frame.left)*scale,w-ww,0),top=clamp(h*.5-(ty+frame.top)*scale,h-hh,0);
 let view=paintView(ww,hh,1,l,top);
 view.w=w;view.h=h;view.caption={head,sub,alpha:Math.min(easing((t-start)*2),easing((dur-t+start)*2.15)),shot:i};
 return view
}
// Render between the last two fixed ticks, never writing a visual coordinate
// back to collision detection, path finding or the combat state.
function displayPosition(a,alpha){
 if(alpha===1||a.prevX===undefined)return a;
 return {x:lerp(a.prevX,a.x,alpha),y:lerp(a.prevY,a.y,alpha)}
}
// Keep a seated commander at the original camp scale. A mounted commander
// uses the same ground perspective as the cavalry in his company.
function figureScale(v,a,p,t){
 const seated=a.lord&&(a.u.id===0||a.u.id===5)&&riderInk.inCamp(a,Motion.pose(a,t).state);
 return v.unit*(seated?1.04*figureRatio:a.size)*depthScale((p.y-v.stage.oy)/v.stage.ph)
}
function drawBearerStandard(c,art,a,pixel,face,step,lean,y,flatten=1){
 const {u,variant=0}=a,scale=[1,.86,.82][variant];
 const cloth=art.banner(u.id,step,variant,pixel,face<0);
 c.save();c.translate(3,y);c.rotate(lean);c.scale(scale*flatten,scale);
 drawCel(c,cloth,-32,-84,51,90);
 if(u.id===10&&u.side){
  // Add a small ally streamer, never replace Kobayakawa's crest.
  const color=u.side===E?'#364f61':'#8b392d';
  poly(c,color,-1,-69,16,-66,12,-62,16,-57,-1,-59);
  mon(c,general(u.side),6,-63,3.7,cream,color)
 }
 c.restore()
}
// Follow the foot cel through recoil, kneeling and contact. A dropped
// standard settles behind the body and no longer responds to wind or orders.
function drawFallBase(c,art,a,m,pixel,face,dir){
 const t=m.state==='fall'?m.frame/(m.frames-1):0;
 const down=easing((t-.18)/.82);
 if(a.role==='horse'){
  drawMountShadow(c,dir);
  if(down)oval(c,'#412c1b24',-9*down,1.5*down,20*down,3.7*down);
  return
 }
 const x=-3*down,y=-3.2*down,w=8+9*down,h=1.6+1.8*down;
 oval(c,'#563e2615',x,y,w+1.6,h+.65);
 oval(c,'#412c1b24',x,y,w,h);
 if(a.role==='flag'){
  const lean=lerp(-.09,-1.52,down);
  drawBearerStandard(c,art,a,pixel,face,Math.round(4*t),lean,-2-2*down,1-.62*down*down)
 }
}
class Panorama{
 constructor(kit){this.bearings=new WeakMap();this.art=kit;this.layers=new Layers(kit);this.retainers=[];this.press=[];this.hitboxes=[];
  const r=seeded(91916);
  // A rear guard and each lord's curtain enclosures. The runners use separate paths.
  for(let [id,x,y,z] of [[5,145,297,1],[0,1351,300,1],[9,282,76,.64],[3,1189,82,.65],[10,756,568,.64]]){
   this.press.push({x,y,id,z});
   for(let j=0;j<15;j++)this.retainers.push({x:x+(j%8-3.55)*26*z+(r()-.5)*13,y:y+z*(r()*14+Math.floor(j/8)*19+10),
    id,z:z*.67,seed:r()*7,flag:j===0||j===7,side:id<5?1:-1})
  }
  for(let j=0;j<38;j++){
   let right=j>=19,x=right?1230+(j-19)*13:38+j*14;
   this.retainers.push({x,y:476+sn(j*.29)*12+r()*16,id:right?4:8,side:right?1:-1,z:.64+r()*.1,seed:r()*8,flag:j%6===0})
  }
  this.fieldGuards=this.retainers.filter(a=>Farmland.passable(a)&&Farmland.clearOfTrees(a,!a.flag&&a.seed<.64));
  this.leaves=Array.from({length:60},()=>[r(),r(),r(),r()])
 }
 draw(c,v,s,t,pixel=false,select=-1,adrift=true,alpha=1){
  let {w,h,unit,point,ox,oy,pw,ph}=v;
  const art=this.art,trails=[],tm=Math.max(0,s.t-(1-alpha)/30);
  // Treat a close-up as detail even on a small phone. The tracking camera
  // grows the projected paper while a command zoom scales both dimensions.
  art.overview=unit*c.canvas.width/w<=1.53&&Math.min(pw/w,ph/h)<1.6;
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';
  const deck=this.layers.ground(c,v,pixel,tm,s.b.terrain);
  c.imageSmoothingEnabled=!pixel||unit<1.65;
  let visible=(p,r)=>p.x>-r&&p.x<w+r&&p.y>-r&&p.y<h+r;
  if(!v.rotated){
   for(let camp of this.press){
    let p=point(camp),k=unit*camp.z;
    if(!visible(p,182*k))continue;
    const panel=art.curtain(camp.id,pixel);
    deck.push({p,kind:'curtain',scenery:ctx=>ctx.drawImage(panel,p.x-132*k,p.y-145*k,265*k,152*k)})
   }
   for(let a of s.b.terrain===Farmland?this.fieldGuards:this.retainers){
    const p=point(a);
    if(!visible(p,unit*85))continue;
    deck.push({p,k:unit*a.z*figureRatio,guard:a})
   }
  }
  for(let a of s.agents){
   if(!a.life)continue;
   let p=point(displayPosition(a,alpha)),k=figureScale(v,a,p,s.t);
   if(!visible(p,110*k))continue;
   deck.push({p,k,a});
   if((a.stride>14||a.fighting)&&!a.fall&&(a.key%15===1||a.rider&&a.key%5===0))trails.push({p,k,a})
  }
  if(select>=0){
   let a=s.units[select][0],p=point(displayPosition(a,alpha));
   const k=figureScale(v,a,p,s.t);
   c.save();c.translate(p.x,p.y);c.scale(k,k);
   oval(c,'rgba(238,220,170,.34)',0,1,39,11);
   c.beginPath();c.ellipse(0,1,38,10,0,0,TAU);c.strokeStyle='#503416';c.lineWidth=3;c.stroke();c.strokeStyle='#f4e7c8';c.lineWidth=1.6;c.stroke();
   c.restore()
  }
  for(let {p,k,a} of trails){
   const q=(a.seed+tm*.82)%1;
   if(s.b.terrain.kind(a)==='stream'){
    for(let j=-1;j<=1;j++){
     const f=(q+j*.33+1)%1;
     oval(c,'#fffcdecb',p.x+j*f*12*k,p.y-24*k*f*(1-f),1.15*k,1.6*k)
    }
    continue
   }
   let ww=(36+q*42)*k; c.globalAlpha=.47*(1-q);
   c.drawImage(art.dust[a.key%6],p.x-ww*.5-a.face*q*27*k,p.y-(10+q*13)*k,ww,ww*.44)
  }
  c.globalAlpha=1;
  if((v.overview||v.caption)&&!pixel&&art.mist)queueMist(deck,v,art.img,adrift?tm:0);
  deck.sort((a,b)=>a.p.y-b.p.y);this.hitboxes=[];
  for(let {p,k,a,guard,scenery} of deck){
   if(scenery){scenery(c);continue}
   if(guard){
    let {id,side,seed,flag}=guard;
    c.save();c.translate(p.x,p.y);c.scale(-side*k,k);
    if(flag)drawCel(c,art.banner(id,Math.floor(t*3+seed)%10,0,pixel,side>0),-23,-75,44,78);
    const role=flag?'flag':seed<.64?'horse':seed<4?'spear':'bow';
    const rider=role==='horse',frames=rider?6:4;
    const anim={state:'idle',variant:flag?0:Math.floor(seed)%3,frames,frame:Math.floor(t*2+seed)%frames};
    const draw=rider?drawRider:drawInfantry;
    if(rider)drawMountShadow(c,2);
    draw(c,art,{role,u:guard,i:Math.floor(seed)},anim,pixel);
    c.restore();continue
   }
   const u=a.u,dir=actorBearing(v,a,s.t,this.bearings),face=directionFace(dir);
   if(!a.flight)this.hitboxes.push([a.u.id,p.x,p.y,k,a.rider?27:10,a.bearer?74:a.rider?47:24]);
   c.save();c.translate(p.x,p.y);c.scale(k*face,k);
   if(a.life!==1)c.globalAlpha=a.life;
   const anim=Motion.pose(a,s.t||t);
   // Appearance preferences never enter the damage or motion clocks.
   const level=art.injuryLevel;
   const inked=a.fall&&level?{...a,wound:level===2?a.injury||'blood':'blood'}:a;
   if(a.fall){
    if(level)drawBloodStain(c,inked,anim);
    drawFallBase(c,art,a,anim,pixel,face,dir)
   }
   else if(a.horse&&!riderInk.inCamp(a,anim.state))drawMountShadow(c,dir);
   else{
    const w=a.rider?21:8;
    poly(c,'#49372726',-w-3,-.8,-w*.6,-2,w*.7,-1,w+2,.3,w*.4,1.8,0,1,-w,2)
   }
   if(a.bearer&&!a.fall){
    const lift=anim.state==='signal'?(u.id===5?9:4)*sn(anim.frame*Math.PI/8):0;
    const delay=u.id===1?[.44,0,.22][a.variant]:0;
    const wave=u.id===1?sn(Math.PI*clamp((tm-u.signalAt-delay)/.85,0,1)):0;
    const lean=(a.flight?-.65:lerp(-.02,-.16,clamp(a.stride/32,0,1)))-(1-u.morale/100)*.34-wave*.34;
    drawBearerStandard(c,art,a,pixel,face,Math.floor(tm*5+a.seed)%10,lean+.035*sn(tm*2+a.seed),-2-lift)
   }
   if(a.lord&&u.id===8&&s.b.terrain.kind(a)==='hill')c.rotate(clamp(a.vy/280,-.1,.1));
   const drawn=drawCrowdFacing(c,art,inked,anim,pixel,dir)||inked;
   if(level&&a.lastImpact)ImpactInk.draw(c,a,drawn.renderPose||anim,pixel,dir,v,tm,level);
   if(level&&a.fall)drawWound(c,drawn,anim,pixel,dir,art);
   c.restore()
  }
  drawVolleys(c,v,s,adrift,art,tm);
  for(let item of s.hits){
   let p=point(item),f=Math.max(0,(tm-item.time)/.65);
   if(!visible(p,60*unit))continue;
   c.save();c.globalAlpha=.56*(1-f);
   c.drawImage(art.dust[item.seed%6],p.x-(23+14*f)*unit,p.y-(7+16*f)*unit,(42+28*f)*unit,22*unit);
   if(!item.dustOnly&&f<.36)for(let j=0;j<4;j++){
    let angle=j*2.4+item.seed,r=unit*(1+28*f);
    c.fillStyle=j%2?'#fff7cc':'#c68d57';
    c.fillRect(p.x+r*cs(angle),p.y+sn(angle)*r,unit*2.1,unit*1.46)
   }
   c.restore()
  }
  if(adrift)for(let [x,y,r,z] of this.leaves){
   let xx=(x*pw+t*(6+r*9))%pw+ox,yy=oy+(y*ph+t*7+8*sn(t*.93+z*9))%ph;
   if(xx<0||xx>w||yy<0||yy>h)continue;
   c.globalAlpha=.3+.25*sn(t+z*7);c.fillStyle=r<.46?'#fdf2cc':'#914333';c.fillRect(xx,yy,unit*2.3,unit*1.46)
  }
  c.restore()
 }
 finish(c,w,h,film,cap,captionFont='Yuji, Sen, "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif CJK JP", serif'){
  c.save();
  this.layers.vignette(c,w,h,film);
  if(film){
   const band=Math.min(h*.056,w*.063);
   c.fillStyle='#0c0b0aeF';c.fillRect(0,0,w,band);c.fillRect(0,h-band,w,band);
   if(cap?.head)this.layers.captions(c,w,h,band,cap,captionFont)
  }
  c.restore()
 }
}

function drawVolleys(c,v,s,animated,art,tm){
 for(const shot of s.shots){
  const origin=v.point(shot),dest=v.point(shot.end),k=v.unit*shot.a.size*depthScale((origin.y-v.stage.oy)/v.stage.ph);
  const dir=screenBearing(v,shot.end.x-shot.x,shot.end.y-shot.y),face=directionFace(dir);
  const tip=effectOrigin(shot.role,shot.variant,dir);
  const x=origin.x+tip.x*face*k,y=origin.y+tip.y*k;
  const time=Math.max(0,tm-shot.start),phase=clamp(time/(shot.impact-shot.start),0,1);
  const dx=dest.x-x,dy=dest.y-y-13*k;
  c.save();
  if(shot.role==='bow'&&phase<1){
   const arc=arrowPath(phase,dx,dy,face===1?tip.angle:Math.PI-tip.angle,k);
   c.translate(x+arc.x,y+arc.y);c.rotate(arc.angle);c.scale(k,k);
   line(c,'#3c2616',1.3,-17,0,0,0);
   poly(c,ink,3,0,-2,-1.7,-1,0,-2,1.7);
   poly(c,cream,-13,0,-18,-1.8,-17,0,-18,1.8)
  }else if(shot.role==='gun'){
   c.translate(x,y);c.scale(k*face,k);c.rotate(tip.angle);
   if(animated&&time<.105)poly(c,'#ffdb78',-2,0,7,-3,5,-1,14,0,5,1,8,4);
   for(let j=0;j<4;j++){
    const f=clamp(time*1.55-j*.055,0,1),r=4+f*(8+j);
    c.globalAlpha=.72*(1-f);
    const w=5*r;
    c.drawImage(art.dust[(shot.a.key+j)%6],4+f*(18+j*4)-w*.5,-f*(11+j*5)+j-2-r,w,2*r)
   }
  }
  c.restore();
  if(shot.struck&&tm>=shot.impact&&tm-shot.impact<.22){
   const f=(tm-shot.impact)/.22;
   c.save();c.globalAlpha=1-f;
   for(let j=-1;j<=1;j++)line(c,cream,1.25*k,dest.x,dest.y-8*k,dest.x+j*12*k*f,dest.y-k*(10+f*13));
   c.restore()
  }
 }
}
