const $=s=>document.getElementById(s),field=$('field'),canvas=$('stage'),ctx=canvas.getContext('2d',{alpha:false});
const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#'+id+'"/></svg>';
const faction=s=>s===E?'east':s===W?'west':'neutral';
const fmt=n=>Math.round(n).toLocaleString('ja-JP');
let fw,fh,dpr,scale=1,ox=0,oy=0,rotated=false,us=1,tall=false,compact=false;
let labels=[],anchors=[],fx=[],dirty=true,tokenLayer=$('tokens');
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let view,art,painter,company,screenMode='title',pixel=false,cinemaStart=0,filmClock=0,namesVisible=true;
const gameEl=$('game'),viewportEl=$('viewport');
let sideways=false;
const makeCanvas=(w,h)=>{let f=document.createElement('canvas');f.width=w;f.height=h;return f};
const blurProxy=makeCanvas(24,24);
let blurGrad;
function buildMarkers(){
 tokenLayer.replaceChildren();labels=[];anchors=[];company=new Procession(sim);
 for(let u of sim.units){
  const el=document.createElement('button');el.className='unit '+faction(u.side);el.dataset.id=u.id;
  el.innerHTML='<span class="txt"><b>'+u.name+'</b><span class="num"></span></span><span class="bar"><i></i></span>';
  if(u.inactive){el.disabled=true;el.title=u.name+'　不参戦'}
  el.setAttribute('aria-label',u.name+(u.inactive?'　不参戦':''));tokenLayer.append(el);
  labels.push({u,el,num:el.querySelector('.num'),bar:el.querySelector('.bar i')})
 }
 resizeStage()
}
function resizeStage(restore){
 fw=field.clientWidth;fh=field.clientHeight;
 dpr=Math.min(screenMode==='play'?1.7:1.4,window.devicePixelRatio||1);
 canvas.width=fw*dpr;canvas.height=fh*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
 blurProxy.width=Math.ceil(fw/7);blurProxy.height=Math.ceil(fh/7);
 blurGrad=blurProxy.getContext('2d').createLinearGradient(0,0,0,blurProxy.height);
 for(const [y,a] of [[0,.86],[.1,.56],[.32,0],[.72,0],[.92,.57],[1,.9]])blurGrad.addColorStop(y,'rgba(0,0,0,'+a+')');
 // The phone viewport can turn as a whole, independently of map projection.
 sideways=getComputedStyle(viewportEl).getPropertyValue('--turn').trim()==='90deg';
 rotated=portraitField(fw,fh);compact=fw<611;
 tall=viewportEl.clientHeight>570||viewportEl.clientWidth<viewportEl.clientHeight;
 us=rotated?clamp(fw/39,11,15.5):clamp(Math.min(fw/90,fh/30),11,19);
 field.style.setProperty('--unitFont',us+'px');
 for(const l of labels){
  l.vertical=fh>413&&fw>570;
  // In the short command view, keep the gauge and move the head count
  // to the selection panel. On the smallest screens use family names.
  const label=!l.vertical&&(fh<240||fw<780)?BATTLE_ROSTER[l.u.id][0].split(' ')[0]:l.u.name;
  const count=!l.vertical&&fw>=1140&&fh>=310;
  l.el.querySelector('b').textContent=label;
  l.num.style.display=count?'':'none';
  l.w=l.vertical?us*1.68:us*((count?4.9:2.1)+label.length);
  l.h=l.vertical?(label.length*1.1+1.25)*us:us*1.75;
  l.el.style.width=l.w+'px';l.el.style.height=l.h+'px';l.drawX=null
 }
 if(!restore||restore.z===1){setView(1,0,0);return}
 if(restore.w===fw&&restore.h===fh){setView(restore.z,restore.ox,restore.oy);return}
 // The phone may have rotated during the film. Preserve the map point at
 // the centre of the previous command view, not its old screen offsets.
 const focus=restore.inverse(restore.w/2,restore.h/2);
 const p=paintView(fw,fh,restore.z,0,0,rotated).point(focus);
 setView(restore.z,fw/2-p.x,fh/2-p.y)
}
function setView(s,x,y){
 dirty=true;
 scale=clamp(s,1,5);
 view=paintView(fw,fh,scale,x,y,rotated,true);
 ox=view.ox;oy=view.oy;
 $('zoom').firstElementChild.disabled=scale<=1;$('zoom').lastElementChild.disabled=scale>=5
}
function zoomAt(n,x=fw/2,y=fh/2){
 let s=clamp(n,1,5);setView(s,x-(x-ox)*s/scale,y-(y-oy)*s/scale)
}
function projected(u){return view.point(u)}
function unproject(x,y){return view.inverse(x,y)}
function centerOn(u){const p=projected(u);setView(scale,ox+fw*.5-p.x,oy+fh*.51-p.y)}
function placeMarkers(alpha){
 const pool=[];
 for(let l of labels){
  let {u,el}=l,p=projected(displayPosition(company.units[u.id][0],alpha));anchors[u.id]=p;
  if(!u.hp||!namesVisible||p.x<0||p.x>fw||p.y<0||p.y>fh+20){
   if(l.show!==false){el.style.display='none';l.show=false}
   l.drawX=null;continue
  }
  if(!l.show){el.style.display='flex';l.show=true}
  const k=view.unit,body=figureScale(view,company.units[u.id][0],p,company.t);
  l.p=p;l.x=p.x;l.y=p.y-76*body-us*.92;l.body=body;
  if(l.vertical){
   l.x=p.x+(u.side||1)*Math.max(29,38*body);l.y=p.y-53*body-l.h*.44;
  }
  if(u.contact&&!rotated){
   l.x+=u.side*Math.max(l.w*.56,43*k);
  }
  l.min=l.h*.5+(tall&&Math.abs(l.x-fw*.5)<205?42:5);l.max=fh-(fw<=490?84:tall?49:34)-l.h*.5;
  pool.push(l);
  let cl='unit '+faction(u.side)+(u.id===selected?' chosen':'')+(l.vertical?' slip':'')+(u.leader?' lordTag':'');
  if(el.className!==cl)el.className=cl;
  if(l.hp!==u.hp||l.pact!==sim.pact||l.side!==u.side){
   l.hp=u.hp;l.pact=sim.pact;l.side=u.side;
   const val=u.inactive?'不参戦':u.side===0?(sim.pact?'密約':'静観'):fmt(u.hp);
   if(l.num.textContent!==val)l.num.textContent=val;
   l.bar.style.transform='scaleX('+u.hp/u.cap+')'
  }
 }
 function cap(l){l.x=clamp(l.x,l.w/2+5,fw-l.w/2-5);l.y=clamp(l.y,l.min,l.max)}
 pool.forEach(cap);
 for(let pass=0;pass<21;pass++){
  let moved=false;
  for(let i=0;i<pool.length;i++)for(let j=0;j<i;j++){
   let a=pool[i],b=pool[j],dx=b.x-a.x,dy=b.y-a.y;
   let xx=(a.w+b.w)*.5+(a.vertical?8:5)-Math.abs(dx),yy=(a.h+b.h)*.5+(a.vertical?10:5)-Math.abs(dy);
   if(xx<.1||yy<.1)continue;
   moved=true;
   if(xx<(a.vertical?1.85:3)*yy){let v=Math.sign(dx||1)*xx*.52;a.x-=v;b.x+=v}
   else{let v=Math.sign(dy||1)*yy*.52;a.y-=v;b.y+=v}
   cap(a);cap(b)
  }
  if(!moved)break
 }
 for(let l of pool){
  let {el,p,u}=l,k=l.drawX==null||held||phase!=='running'?1:.28;
  l.drawX=k===1?l.x:lerp(l.drawX,l.x,k);l.drawY=k===1?l.y:lerp(l.drawY,l.y,k);
  const z=u.id===selected?labels.length+1:1+u.id;
  if(z!==l.z){el.style.zIndex=z;l.z=z}
  const x=Math.round(l.drawX-l.w/2),y=Math.round(l.drawY-l.h/2);
  if(l.left!==x||l.top!==y){
   el.style.transform='translate3d('+x+'px,'+y+'px,0)';l.left=x;l.top=y
  }
  if(Math.abs(p.x-l.drawX)>view.unit*67||l.drawY>p.y||u.id===selected){
   let end=p.y-42*l.body;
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
 const a=projected(u),b=projected(u.goal);const col=u.order==='attack'?'#9a4131':'#fbecb4';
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
function floatAt(u,text,color='#f2deb4'){fx.push({x:u.x,y:u.y,text,color,start:performance.now()/1000,life:1.45})}
function tiltShift(){
 // Mask before scaling, so the blur needs no second full-size framebuffer.
 const a=blurProxy.getContext('2d'),{width:w,height:h}=blurProxy;
 a.globalCompositeOperation='source-over';a.drawImage(canvas,0,0,w,h);
 a.globalCompositeOperation='destination-in';a.fillStyle=blurGrad;a.fillRect(0,0,w,h);
 ctx.drawImage(blurProxy,0,0,fw,fh)
}
function currentCamera(){
 if(screenMode==='play')return view;
 if(screenMode==='title')return emakiCamera(company,filmClock,fw,fh,true);
 return watchCamera(company,filmClock,fw,fh,pixel)
}
function draw(t,alpha=1){
 if(!painter||!company||!fw||!fh)return;
 dirty=false;
 const film=screenMode!=='play',camera=currentCamera();
 const animTime=phase==='ready'&&!reduced?t:sim.t;
 painter.draw(ctx,camera,company,animTime,pixel,film?-1:selected,!reduced,alpha);
 if(film&&!camera.overview)tiltShift();
 painter.finish(ctx,fw,fh,screenMode==='watch'&&!camera.overview,camera.caption);
 if(camera.overview){
  const event=watchEvent(sim);
  if(event)painter.layers.report(ctx,fw,fh,event)
 }
 // Floating orders belong only to the command view. Leaving them queued
 // keeps the renderer active even when the film is paused.
 if(film){fx.length=0;return}
 placeMarkers(alpha);
 for(let u of sim.units)route(u,sim.t);
 fx=fx.filter(f=>t-f.start<f.life);
 for(let f of fx){
  let k=(t-f.start)/f.life,p=projected(f);
  ctx.save();ctx.globalAlpha=Math.min(1,(1-k)*2);ctx.font='bold '+(us+5)+'px Sen,serif';ctx.textAlign='center';ctx.lineWidth=3.6;ctx.strokeStyle='#361807';ctx.fillStyle=f.color;
  ctx.strokeText(f.text,p.x,p.y+14-56*k);ctx.fillText(f.text,p.x,p.y+14-56*k);ctx.restore()
 }
}
