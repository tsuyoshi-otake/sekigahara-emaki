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
const ink='#282323',cream='#e6ddc6',wine='#924335',steel='#405665',ocher='#b1905c';
// Cloth, crest and edge colors for each of the eleven contingents.
const silks=[
 ['#e0ddd0','#242831','#222831'],['#953a31','#e3cfb4','#b48c58'],['#d8d1ba','#302d2b','#363337'],['#3b5568','#e4e1cf','#ddd3b7'],['#352e2b','#ded7bc','#a18a61'],
 ['#e1dbc6','#292623','#883729'],['#80342e','#ded3b8','#ceb69d'],['#536f79','#e1dbca','#abb5ac'],['#435e70','#e5decc','#d5cbb2'],['#dfdcd1','#292829','#242330'],['#b69d68','#322823','#563b2b']];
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
 else if(id===7){
  for(let j=0;j<3;j++){
   c.rotate(TAU/3);
   oval(c,fg,0,-.54,.23,.41);oval(c,bg,0,-.56,.084,.26);
   line(c,fg,.1,0,-.22,.2,.1)
  }
 }
 else circle(0,0,.78);
 c.restore()
}
class Workshop{
 constructor(images,create){
  this.img=images;this.make=create;this.cache=new Map();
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
 paper(pixel){
  return preparedPaper(this,pixel)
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
 figure(key,w,h,pixel,paint){
  // Sample the smaller silk sprites on a common square grid. The gallery
  // keeps their original brushwork so the individual cords remain visible.
  const step=pixel&&!this.detail?2:1;
  return this.sheet((pixel?'silk/':'gold/')+key,w/step,h/step,c=>{
   if(step>1){
    if(!this.work||this.work.width<w||this.work.height<h)
     this.work=this.make(Math.max(w,176),Math.max(h,180));
    const work=this.work,g=work.getContext('2d');
    g.clearRect(0,0,w,h);g.save();paint(g);g.restore();
    const x=w/step,y=h/step;
    if(!this.mini||this.mini.canvas.width<x||this.mini.canvas.height<y)
     this.mini=this.make(work.width/step,work.height/step).getContext('2d',{willReadFrequently:true});
    const d=this.mini;
    d.clearRect(0,0,x,y);
    d.drawImage(work,0,0,w,h,0,0,x,y);
    const data=d.getImageData(0,0,x,y),rgba=data.data;
    for(let i=0;i<rgba.length;i+=4){
     const a=rgba[i+3];
     if(a<42){rgba[i+3]=0;continue}
     // Bind the translucent edge to an ink shade. Keep thin crests and cords.
     const f=a<143?.76:1;
     rgba[i+3]=Math.min(255,2*a);
     for(let j=0;j<3;j++)rgba[i+j]=Math.round(((rgba[i+j]-109)*1.045+109)*f/8)*8
    }
    c.putImageData(data,0,0)
   }else{c.save();paint(c);c.restore()}
   c.globalAlpha=step===2?.52:1;
   c.globalCompositeOperation='source-atop';
   c.fillStyle=c.createPattern(this.weave[+pixel],'repeat');
   c.fillRect(0,0,w/step,h/step)
  })
 }
 banner(id,step,variant,pixel){
  const z=this.detail||2;
  return this.figure('b'+[id,step,variant,z],51*z,90*z,pixel,c=>{
   c.scale(z,z);c.translate(32,88);
   let [bg,fg,edge]=silks[id];
   if(id!==7&&id!==9){
    if(variant===1)[bg,fg]=[fg,bg];
    if(variant===2){bg=cream;fg=id<5?steel:wine}
   }
   const wave=step*TAU/10;
   const breadth=[16,12.5,20][variant];
   const r=j=>-j*(variant===2?.109:.046)+sn(j*.077+wave)*j*.018;
   line(c,ink,1.35,0,0,r(43),-43,r(82),-82);
   line(c,'#b38c63',.5,.35,0,r(82)+.35,-82);
   line(c,ink,1,r(79)+3,-79,r(79)-breadth-2,-79.8);
   if(variant===1)poly(c,cream,r(81),-81,r(81)+11,-82+sn(wave),r(81)+8,-80,r(81)+10,-79,r(81),-79);
   const pt=(a,i)=>[r(i)-1-a*(breadth+1.45*sn(i*.154+wave)), -i+a*(1.8*sn(i*.115+wave)+.4)];
   const hem=variant===2?40:variant===1?22:26;
   for(let i=hem;i<79;i+=2){
    let a=pt(0,i),b=pt(1,i),d=pt(1,i+2.3),e=pt(0,i+2.3);
    let col=bg;
    if(id===2&&i<48&&Math.floor(i/7)%2)col=fg;
    if(id===4&&i<44)col=fg;
    if(variant===1&&id!==9&&id!==4&&i>38&&i<56)col=fg;
    poly(c,col,...a,...b,...d,...e);
    if(id===9&&i<60){
     // Diagonal two-tone sashimono. Follow each fold of the moving cloth.
     const split=y=>clamp((y-30)/30,0,1);
     poly(c,fg,...a,...pt(1-split(i),i),...pt(1-split(i+2.3),i+2.3),...e)
    }
    const fold=sn(i*.154+wave);
    poly(c,fold>0?'rgba(255,246,200,'+.12*fold+')':'rgba(45,29,28,'+(-.16*fold)+')',...a,...b,...d,...e);
    line(c,'rgba(43,30,16,.5)',.55,...b,...d)
   }
   line(c,edge,.82,...pt(0,hem+2),...pt(1,hem+2));
   const t=pt(.5,variant===2?65:68);
   mon(c,id,t[0],t[1],breadth*.38,fg,bg);
   if(variant===2&&id!==9){
    for(let j=0;j<9;j++){
     const p=x=>pt(x,46+.9*sn(x*9+wave));
     line(c,fg,1.45,...p(j/9),...p((j+1)/9))
    }
   }
   if(id===5&&!variant){
    c.font='bold 7px Sen,"Noto Serif CJK JP",serif';c.fillStyle=fg;c.textAlign='center';
    for(let j=0;j<3;j++){let p=pt(.5,56-j*9);c.fillText(['大一','大万','大吉'][j],p[0],p[1]+3)}
   }else if(!variant&&(id===3||id===8||id===10)){
    const p=pt(.5,47);mon(c,id,p[0],p[1],5.2,fg,bg)
   }
   for(let j=hem+4;j<79;j+=10)line(c,ink,.68,...pt(0,j),r(j)+.6,-j)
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
   for(let j=0;j<15;j++)this.retainers.push({x:x+(j%8-3.55)*26*z+(r()-.5)*13,y:y+z*(r()*14+Math.floor(j/8)*19+10),
    id,z:z*.67,seed:r()*7,flag:j===0||j===7,side:id<5?1:-1})
  }
  for(let j=0;j<38;j++){
   let right=j>=19,x=right?1230+(j-19)*13:38+j*14;
   this.retainers.push({x,y:476+sn(j*.29)*12+r()*16,id:right?4:8,side:right?1:-1,z:.64+r()*.1,seed:r()*8,flag:j%6===0})
  }
  this.leaves=Array.from({length:60},()=>[r(),r(),r(),r()])
 }
 draw(c,v,s,t,pixel=true,select=-1,adrift=true){
  let {w,h,unit,point,ox,oy,pw,ph}=v;
  const art=this.art, deck=[],trails=[],tm=s.t;
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';
  const paper=paintedBounds(v,pixel);
  c.drawImage(art.paper(pixel),paper.ox,oy,paper.pw,ph);
  if(!v.rotated)preparedPaper.village(c,art,pixel,paper);
  drawLandscape(c,v,art,pixel,tm,deck);
  queueBorderTrees(art,pixel,paper,deck);
  c.imageSmoothingEnabled=!pixel||unit<1.65;
  let visible=(p,r)=>p.x>-r&&p.x<w+r&&p.y>-r&&p.y<h+r;
  if(!v.rotated){
   for(let camp of this.press){
    let p=point(camp),k=unit*camp.z;
    if(!visible(p,182*k))continue;
    const panel=art.curtain(camp.id,pixel);
    deck.push({p,kind:'curtain',scenery:ctx=>ctx.drawImage(panel,p.x-132*k,p.y-145*k,265*k,152*k)})
   }
   for(let a of this.retainers){
    const p=point(a);
    if(!visible(p,unit*85)||!Terrain.passable(a)||!Terrain.clearOfTrees(a,!a.flag&&a.seed<.64))continue;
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
   oval(c,'rgba(238,220,170,.34)',0,1,48,14);
   c.beginPath();c.ellipse(0,1,47,13,0,0,TAU);c.strokeStyle='#503416';c.lineWidth=3;c.stroke();c.strokeStyle='#f4e7c8';c.lineWidth=1.6;c.stroke();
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
   let ww=(36+q*42)*k; c.globalAlpha=.47*(1-q);
   c.drawImage(art.dust[a.key%6],p.x-ww*.5-a.face*q*27*k,p.y-(10+q*13)*k,ww,ww*.44)
  }
  c.globalAlpha=1;
  deck.sort((a,b)=>a.p.y-b.p.y);this.hitboxes=[];
  for(let {p,k,a,guard,scenery} of deck){
   if(scenery){scenery(c);continue}
   if(guard){
    let {id,side,seed,flag}=guard;
    c.save();c.translate(p.x,p.y);c.scale(-side*k,k);
    if(flag)c.drawImage(art.banner(id,Math.floor(t*3+seed)%10,0,pixel),-23,-75,44,78);
    const role=flag?'flag':seed<.64?'horse':seed<4?'spear':'bow';
    const rider=role==='horse',frames=rider?6:4;
    const anim={state:'idle',variant:flag?0:Math.floor(seed)%3,frames,frame:Math.floor(t*2+seed)%frames};
    const draw=rider?drawRider:drawInfantry;
    draw(c,art,{role,u:guard,i:Math.floor(seed)},anim,pixel);
    c.restore();continue
   }
   let face=a.face,u=a.u;
   if(v.rotated){
    const target=a.foe||s.b.units[a.volley?.target]||s.b.units[u.engaged];
    face=(target&&target.hp!==0?Math.sign(target.y-a.y):a.pace>9&&Math.abs(a.vy)>4?Math.sign(a.vy):0)||face;
   }
   if(!a.flight)this.hitboxes.push([a.u.id,p.x,p.y,k,a.rider?27:10,a.bearer?74:a.rider?47:24]);
   c.save();c.translate(Math.round(p.x),Math.round(p.y));c.scale(k*face,k);
   if(a.life!==1)c.globalAlpha=a.life;
   if(!a.fall){
    const w=a.rider?21:8;
    poly(c,'#49372726',-w-3,-.8,-w*.6,-2,w*.7,-1,w+2,.3,w*.4,1.8,0,1,-w,2)
   }
   const anim=Motion.pose(a,tm||t);
   if(a.bearer){
    const cloth=art.banner(u.id,Math.floor(tm*5+a.seed)%10,a.variant,pixel);
    const lift=anim.state==='signal'?(u.id===5?9:4)*sn(anim.frame*Math.PI/8):0;
    const delay=u.id===1?[.44,0,.22][a.variant]:0;
    const wave=u.id===1?sn(Math.PI*clamp((tm-u.signalAt-delay)/.85,0,1)):0;
    const lean=(a.flight?-.65:a.pace>9?-.16:-.02)-(1-u.morale/100)*.34-wave*.34;
    c.save();c.translate(3,-2-lift);c.rotate(lean+.035*sn(tm*2+a.seed));
    const scale=[1,.86,.82][a.variant];
    c.scale(scale,scale);c.drawImage(cloth,-32,-84,51,90);
    if(u.id===10&&u.side){
     // Add a small ally streamer, never replace Kobayakawa's crest.
     const color=u.side===E?'#364f61':'#8b392d';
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
  drawVolleys(c,v,s,adrift,art);
  for(let item of s.hits){
   let p=point(item),f=(tm-item.time)/.65;
   if(!visible(p,60*unit))continue;
   c.save();c.globalAlpha=.56*(1-f);
   c.drawImage(art.dust[item.seed%6],p.x-(23+14*f)*unit,p.y-(7+16*f)*unit,(42+28*f)*unit,22*unit);
   if(f<.36)for(let j=0;j<4;j++){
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
  let wash=c.createRadialGradient(.5*w,.47*h,.16*h,.5*w,.47*h,Math.hypot(w,h)*.55);
  wash.addColorStop(0,'rgba(90,47,11,0)');wash.addColorStop(.7,'rgba(61,39,17,.03)');wash.addColorStop(1,film?'rgba(34,24,16,.42)':'rgba(50,35,19,.25)');
  c.fillStyle=wash;c.fillRect(0,0,w,h);
  if(film){
   const band=Math.min(h*.056,w*.063);
   c.fillStyle='#0c0b0aeF';c.fillRect(0,0,w,band);c.fillRect(0,h-band,w,band);
   if(cap&&cap.head){
    const size=Math.min(h*.112,w*.09);
    c.globalAlpha=cap.alpha;
    c.textAlign='center';c.textBaseline='middle';c.shadowColor='#1f1916db';c.shadowBlur=size*.15;
    function vertical(str,x,y,fs,fill){
     c.fillStyle=fill;c.font='400 '+fs+'px '+captionFont;
     c.strokeStyle='#36281e55';c.lineWidth=Math.max(1,fs*.053);c.lineJoin='round';
     for(let [i,l] of [...str].entries()){
      const top=y+i*fs*1.08;c.strokeText(l,x,top);c.fillText(l,x,top)
     }
    }
    vertical(cap.head,w-size*1.18,band+size*1.05,size,'#f7f1e4');
    vertical(cap.sub,size*1.13,h-band-size*.9-(cap.sub.length-1)*size*.75,size*.695,'#f7f1e4')
   }
  }
  c.restore()
 }
}

function drawVolleys(c,v,s,animated,art){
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
    c.globalAlpha=.72*(1-f);
    const w=5*r;
    c.drawImage(art.dust[(shot.a.key+j)%6],4+f*(18+j*4)-w*.5,-f*(11+j*5)+j-2-r,w,2*r)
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
