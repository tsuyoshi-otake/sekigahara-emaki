const $=s=>document.getElementById(s),field=$('field'),canvas=$('stage'),ctx=canvas.getContext('2d');
const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#'+id+'"/></svg>';
const portrait=id=>'--px:'+(id%4)*100/3+'%;--py:'+Math.floor(id/4)*50+'%';
const faction=s=>s===E?'east':s===W?'west':'neutral';
const fmt=n=>Math.round(n).toLocaleString('ja-JP');
let fw,fh,dpr,scale=1,ox=0,oy=0,rotated=false,us=1,tall=false,compact=false;
let labels=[],anchors=[],fx=[],lastPaint=0,tokenLayer=$('tokens');
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let view,art,painter,company,screenMode='title',pixel=true,cinemaStart=0,filmClock=0,mouseAt=0,namesVisible=true;
const gameEl=$('game');
const makeCanvas=(w,h)=>{let f=document.createElement('canvas');f.width=w;f.height=h;return f};
let blurProxy=makeCanvas(24,24),blurLayer=makeCanvas(24,24),blurGrad;
function buildMarkers(){
 tokenLayer.replaceChildren();labels=[];anchors=[];company=new Procession(sim);
 for(let u of sim.units){
  const el=document.createElement('button');el.className='unit '+faction(u.side);el.dataset.id=u.id;
  el.innerHTML='<span class="txt"><b>'+u.name+'</b><span class="num"></span></span><span class="bar"><i></i></span>';
  el.setAttribute('aria-label',u.name);tokenLayer.append(el);
  labels.push({u,el,num:el.querySelector('.num'),bar:el.querySelector('.bar i')})
 }
 resizeStage()
}
function resizeStage(){
 fw=field.clientWidth;fh=field.clientHeight;
 dpr=Math.min(screenMode==='play'?1.7:1.4,window.devicePixelRatio||1);
 canvas.width=fw*dpr;canvas.height=fh*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
 blurProxy.width=Math.ceil(fw/7);blurProxy.height=Math.ceil(fh/7);
 blurLayer.width=fw;blurLayer.height=fh;
 blurGrad=blurLayer.getContext('2d').createLinearGradient(0,0,0,fh);
 for(const [y,a] of [[0,.86],[.1,.56],[.32,0],[.72,0],[.92,.57],[1,.9]])blurGrad.addColorStop(y,'rgba(0,0,0,'+a+')');
 rotated=fh>fw*.94;compact=fw<611;tall=innerHeight>570||innerWidth<innerHeight;
 us=rotated?clamp(fw/39,11,15.5):clamp(Math.min(fw/90,fh/30),11,19);
 field.style.setProperty('--unitFont',us+'px');
 for(const l of labels){
  l.vertical=fh>413&&fw>570;
  l.w=l.vertical?us*1.68:us*((fw<=490?1.25:4.9)+l.u.name.length);l.h=l.vertical?(l.u.name.length*1.1+1.25)*us:us*1.75;
  l.el.style.width=l.w+'px';l.el.style.height=l.h+'px';l.drawX=null
 }
 setView(1,0,0)
}
function setView(s,x,y){
 scale=clamp(s,1,5);ox=clamp(x,fw*(1-scale),0);oy=clamp(y,fh*(1-scale),0);
 view=paintView(fw,fh,scale,ox,oy,rotated);
 $('zoom').firstElementChild.disabled=scale<=1;$('zoom').lastElementChild.disabled=scale>=5
}
function zoomAt(n,x=fw/2,y=fh/2){
 let s=clamp(n,1,5);setView(s,x-(x-ox)*s/scale,y-(y-oy)*s/scale)
}
function projected(u){return view.point(u)}
function unproject(x,y){return view.inverse(x,y)}
function centerOn(u){const p=projected(u);setView(scale,ox+fw*.5-p.x,oy+fh*.51-p.y)}
function placeMarkers(){
 const pool=[];
 for(let l of labels){
  let {u,el}=l,p=projected(company.units[u.id][0]);anchors[u.id]=p;
  if(!u.hp||!namesVisible||p.x<0||p.x>fw||p.y<0||p.y>fh+20){el.style.display='none';l.drawX=null;continue}
  el.style.display='flex';
  let k=view.unit;
  l.p=p;l.x=p.x;l.y=p.y-79*k-us*.92;
  if(l.vertical){
   l.x=p.x+(u.side||1)*Math.max(29,38*k);l.y=p.y-55*k-l.h*.44;
  }
  if(u.contact&&!rotated){
   l.x+=u.side*Math.max(l.w*.56,43*k);
  }
  l.min=l.h*.5+(tall&&Math.abs(l.x-fw*.5)<205?42:5);l.max=fh-(fw<=490?84:tall?49:34)-l.h*.5;
  pool.push(l);
  let cl='unit '+faction(u.side)+(u.id===selected?' chosen':'')+(l.vertical?' slip':'')+(u.leader?' lordTag':'');
  if(el.className!==cl)el.className=cl;
  let val=u.side===0?(sim.pact?'密約':'静観'):fmt(u.hp);
  if(l.num.textContent!==val)l.num.textContent=val;
  l.bar.style.transform='scaleX('+u.hp/u.cap+')';
 }
 function cap(l){l.x=clamp(l.x,l.w/2+5,fw-l.w/2-5);l.y=clamp(l.y,l.min,l.max)}
 pool.forEach(cap);
 for(let pass=0;pass<21;pass++){
  let moved=false;
  for(let i=0;i<pool.length;i++)for(let j=0;j<i;j++){
   let a=pool[i],b=pool[j],dx=b.x-a.x,dy=b.y-a.y;
   let xx=(a.w+b.w)*.5+8-Math.abs(dx),yy=(a.h+b.h)*.5+10-Math.abs(dy);
   if(xx<.1||yy<.1)continue;
   moved=true;
   if(xx<1.85*yy){let v=Math.sign(dx||1)*xx*.52;a.x-=v;b.x+=v}
   else{let v=Math.sign(dy||1)*yy*.52;a.y-=v;b.y+=v}
   cap(a);cap(b)
  }
  if(!moved)break
 }
 for(let l of pool){
  let {el,p,u}=l,k=l.drawX==null||held||phase!=='running'?1:.28;
  l.drawX=k===1?l.x:lerp(l.drawX,l.x,k);l.drawY=k===1?l.y:lerp(l.drawY,l.y,k);
  el.style.zIndex=u.id===selected?15:1+u.id;
  el.style.transform='translate3d('+Math.round(l.drawX-l.w/2)+'px,'+Math.round(l.drawY-l.h/2)+'px,0)';
  if(Math.abs(p.x-l.drawX)>view.unit*67||l.drawY>p.y||u.id===selected){
   let end=p.y-42*view.unit;
   line(ctx,'rgba(44,23,10,.72)',1.6,l.drawX,l.drawY,p.x,end);line(ctx,'#efd496',.62,l.drawX,l.drawY,p.x,end);
   oval(ctx,'#3c2815',p.x,end,3,3);oval(ctx,'#ffe295',p.x,end,2,2)
  }
 }
}
function pickedUnit(x,y){
 let score=Infinity,found=-1;
 for(let [id,px,py,k,w,h] of painter.hitboxes){
  let dx=(x-px)/(w*k+4),dy=(y-py+k*h*.48)/(h*k*.57+4),d=dx*dx+dy*dy;
  if(d<1.2&&d<score){score=d;found=id}
 }
 return found
}
function ellipse(x,y,rx,ry,stroke,width){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()
}
function route(u,t){
 if(u.order!=='move'&&u.order!=='attack'||!u.goal||!u.hp||u.side!==sim.side||u.id!==selected)return;
 const a=projected(u),b=projected(u.goal);const col=u.order==='attack'?'#ba361a':'#fbecb4';
 ctx.save();ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(a.x,a.y);
 const path=u.via?u.path.concat(u.afterVia):u.path;
 for(const waypoint of path){
  const p=projected(waypoint);ctx.lineTo(p.x,p.y)
 }
 ctx.lineTo(b.x,b.y);ctx.lineWidth=3.4;ctx.strokeStyle='#432c18a6';ctx.stroke();ctx.setLineDash([7,7]);ctx.lineDashOffset=-t*13;ctx.lineWidth=2.3;ctx.strokeStyle=col;ctx.stroke();ctx.setLineDash([]);
 ellipse(b.x,b.y,14,7,'#3d2316',4);ellipse(b.x,b.y,14,7,col,2);
 if(u.order==='move'){ctx.fillStyle=col;ctx.fillRect(b.x-1,b.y-24,2,24);ctx.fillRect(b.x,b.y-24,12,7)}
 ctx.restore();
}
function floatAt(u,text,color='#ffed92'){fx.push({x:u.x,y:u.y,text,color,start:performance.now()/1000,life:1.45})}
function tiltShift(){
 const a=blurProxy.getContext('2d'),b=blurLayer.getContext('2d');
 a.drawImage(canvas,0,0,blurProxy.width,blurProxy.height);
 b.globalCompositeOperation='source-over';b.drawImage(blurProxy,0,0,fw,fh);
 b.globalCompositeOperation='destination-in';b.fillStyle=blurGrad;b.fillRect(0,0,fw,fh);
 ctx.drawImage(blurLayer,0,0,fw,fh)
}
function draw(t){
 if(!painter||!company||!fw||!fh)return;
 const film=screenMode!=='play',title=screenMode==='title';
 let camera=film?emakiCamera(company,filmClock,fw,fh,title):view;
 const animTime=phase==='ready'&&!reduced?t:sim.t;
 painter.draw(ctx,camera,company,animTime,pixel,film?-1:selected,!reduced);
 if(film)tiltShift();
 painter.finish(ctx,fw,fh,screenMode==='watch',camera.caption);
 if(film)return;
 placeMarkers();
 for(let u of sim.units)route(u,sim.t);
 fx=fx.filter(f=>t-f.start<f.life);
 for(let f of fx){
  let k=(t-f.start)/f.life,p=projected(f);
  ctx.save();ctx.globalAlpha=Math.min(1,(1-k)*2);ctx.font='bold '+(us+5)+'px Sen,serif';ctx.textAlign='center';ctx.lineWidth=3.6;ctx.strokeStyle='#361807';ctx.fillStyle=f.color;
  ctx.strokeText(f.text,p.x,p.y+14-56*k);ctx.fillText(f.text,p.x,p.y+14-56*k);ctx.restore()
 }
}
