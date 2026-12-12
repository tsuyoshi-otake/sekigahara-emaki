// A transparent sheet over the original silk or gold leaf. Paint earth in map
// coordinates and lift trees, boulders and posts in the direction of the sky.
const drawLandscape=(()=>{
 const sheets=new WeakMap();
 const region={x:40,y:-72,w:1340,h:772};
 const {x:left,y:top,w:width,h:height}=region;
 function paint(art,pixel,rotated){
  const res=2;
  const sheet=art.make((rotated?height:width)*res,(rotated?width:height)*res);
  const c=sheet.getContext('2d'),r=seeded(80915);
  const {features,river,crossings}=Terrain;
  const bridge=crossings.find(a=>a.kind==='bridge'),ford=crossings.find(a=>a.kind==='ford');
  const bark=pixel?'#56402a':'#614228',water=pixel?'#608785':'#528180';
  c.scale(res,res);
  if(rotated)c.transform(0,1,1,0,0,0);
  c.translate(-left,-top);
  c.lineJoin='round';c.lineCap='round';
  function upright(x,y){
   c.save();c.translate(x,y);
   if(rotated)c.transform(0,1,1,0,0,0)
  }
  function stroke(col,w,pts){
   c.strokeStyle=col;c.lineWidth=w;c.beginPath();
   for(const {x,y} of pts)c.lineTo(x,y);
   c.stroke()
  }
  function wash(x,y,w,h,col){
   c.save();c.translate(x,y);c.scale(w,h);
   const g=c.createRadialGradient(0,0,.04,0,0,1);
   g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  function rock(x,y,s){
   upright(x,y);c.scale(s*(r()<.5?1:-1),s*(.7+.6*r()));
   oval(c,'#392f2455',.1,.15,1.5,.46);
   poly(c,'#604832',-1,.02,-.8,-.8,-.26,-1.24,.49,-1.04,1,-.13,.63,.29,-.61,.26);
   poly(c,'#938165',-.89,-.06,-.74,-.75,-.31,-1.17,.4,-.95,.88,-.11,.52,.17,-.59,.14);
   poly(c,'#d4bc90',-.82,-.15,-.69,-.73,-.28,-1.15,.36,-.94,-.09,-.73,-.36,-.21);
   poly(c,'#54443390',-.33,.11,.18,-.63,.44,-.83,.83,-.11,.53,.15);
   line(c,'#4635239e',.065,-.62,-.03,-.34,-.68,.02,-.78);
   c.restore()
  }
  function grass(x,y,s=1){
   upright(x,y);c.scale(s,s);
   for(let i=-3;i<=3;i++){
    const h=1.5+r()*4;
    line(c,i%2?'#635c2da8':'#ede19d99',.62,i*.8,0,i*1.1,-h*.82,i*1.56,-h)
   }
   c.restore()
  }
  // Knotted pine trunks and clusters of needles or vermilion autumn leaves.
  function tree(x,y,size,maple){
   upright(x,y);c.scale(size*(r()<.5?1:-1),size);
   oval(c,'#45371d39',1,0,16,3);
   function branch(w,...p){
    line(c,'#3a2d20',w+1,...p);
    line(c,'#83603b',w,...p);
    c.save();c.translate(-.5,-.65);line(c,'#caaa6c',w*.28,...p);c.restore()
   }
   const shade=maple?'#812f18':pixel?'#253f2b':'#284642';
   const leaf=maple?'#b84c21':pixel?'#46603b':'#415a41';
   const tip=maple?'#e98731':'#84904b';
   function crown(x,y,w){
    for(let j=0;j<6;j++){
     let u=x+(r()-.5)*w*1.8,v=y+(r()-.5)*5-.23*(w-Math.abs(x-u));
     const k=w*(.27+r()*.44);
     oval(c,shade,u,v,k,k*.5);
     oval(c,leaf,u-.5,v-.9,k*.94,k*.48);
     for(let i=-3;i<=3;i++){
      let tx=u+i*k*.27,ty=v-1-k*.19+r();
      line(c,i%2?tip:leaf,.9,tx,ty,tx+i*.65,ty-1.1-r()*1.7)
     }
    }
   }
   branch(4,-3,0,1,-6,-2,-13,3,-18,5,-27);
   branch(2,1,0,3,-7,-1,-12,3,-17,11,-17,16,-21);
   branch(1.7,-1,-12,-6,-17,-14,-15,-19,-19);
   branch(1.1,3,-23,-5,-24,-8,-28);
   branch(1.2,4,-24,10,-28,12,-33);
   branch(1.4,0,-7,7,-11,14,-9,21,-12);
   for(const [u,v,w] of [[-18,-20,8],[17,-23,9],[-7,-29,9],[11,-34,11],[21,-13,7]])crown(u,v,w);
   line(c,bark,1.2,-3,-1,-8,0,-11,-1);line(c,bark,1,1,-2,6,0,9,-.7);
   c.restore()
  }
  function forest(points){
   const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
   const l=Math.min(...xs),t=Math.min(...ys),w=Math.max(...xs)-l,h=Math.max(...ys)-t;
   wash(l+w*.5,t+h*.56,w*.69,h*.7,'#60633088');
   const grove=[];
   for(let i=0;i<120;i++){
    const x=l+w*r(),y=t+h*r();
    if(Terrain.kind({x,y})!=='forest')continue;
    wash(x,y,24,12,'#4d552c42');
    if(i%2)grass(x,y,1+r());
    if(i%6===0)rock(x,y,3+r()*4);
    if(grove.every(p=>Math.hypot(x-p.x,y-p.y)>34))grove.push({x,y})
   }
   grove.sort((a,b)=>rotated?a.x-b.x:a.y-b.y);
   grove.forEach(({x,y},i)=>tree(x,y,.65+r()*.62,i%5===2))
  }
  function mountain(points){
   const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
   const l=Math.min(...xs),w=Math.max(...xs)-l,t=Math.min(...ys),h=Math.max(...ys)-t;
   wash(l+w*.5,t+h*.61,w*.61,h*.71,'#485633af');
   for(let j=0;j<3;j++){
    const ridge=points.map((p,i)=>({x:lerp(p.x,l+w*.5,j*.2),y:p.y+(i===0||i===5?0:17*j)}));
    const g=c.createLinearGradient(0,t+17*j,0,t+h);
    g.addColorStop(0,pixel?'#506335ae':'#38482fcd');g.addColorStop(.5,'#9b914251');g.addColorStop(1,'#bb984c00');
    const outline=[];
    for(let k=1;k<ridge.length;k++){
     const a=ridge[k-1],b=ridge[k];
     for(let i=0;i<26;i++){
      const u=i/26;
      outline.push({x:lerp(a.x,b.x,u),y:lerp(a.y,b.y,u)+sn(Math.PI*u)*(sn(5*u+k)*3+r()*2)})
     }
    }
    c.beginPath();for(const p of outline)c.lineTo(p.x,p.y);c.fillStyle=g;c.fill();
    stroke('#5d552f6d',.7,outline.slice(12,-10));
    for(let k=8;k<outline.length-10;k+=2){
     const {x,y}=outline[k],dx=(l+w*.5-x)*.17;
     line(c,'#584a2931',.5+r(),x,y+3,x+dx*.7,y+8,x+dx,y+12+10*r());
     if(r()<.27)grass(x,y,1)
    }
   }
   // Pale switchbacks are brushwork on the slope, not extra pathing rules.
   const lane=c.createLinearGradient(0,t,0,t+h*.6);
   lane.addColorStop(0,'#ead19300');lane.addColorStop(.44,'#ead19384');lane.addColorStop(1,'#ead19300');
   c.beginPath();c.moveTo(l+w*.33,t+h*.02);
   c.bezierCurveTo(l+w*.65,t+h*.22,l+w*.18,t+h*.29,l+w*.5,t+h*.6);
   c.strokeStyle=lane;c.lineWidth=6;c.stroke();
   for(let j=0;j<7;j++){
    const x=l+w*(j%2?.21:.79)+(r()-.5)*61,y=t+h*(.56+r()*.3);
    tree(x,y,.6+r()*.5,j%3===1)
   }
  }
  function trail(x,y,side,w){
   for(let i=0;i<45;i++){
    const u=i/45,d=u*w*side,dy=sn(u*5)*8+u*(side>0?-14:12);
    wash(x+d,y+dy,12,12,'#ccac6e44');
    for(let sign of [-1,1]){
     let off=dy+sign*(10+r()*4);
     line(c,'#84592246',.7,x+d,y+off,x+d+side*(1-u)*11,y+off+r()*1.6-.8)
    }
   }
  }
  function stream(){
   for(const {x,y,halfWidth} of crossings){
    for(const s of [-1,1])trail(x+s*halfWidth*.7,y,s,140+r()*65)
   }
   const riverPath=features.find(f=>f.kind==='river').points;
   const first=river[0],last=river[river.length-1],half=riverPath[0].x-first.x;
   // Extend a narrow source towards the mountains, fading into distant mist.
   const bend=[{x:first.x-63,y:-66},{x:first.x-27,y:-45},{x:first.x-31,y:-27}];
   const edge=s=>bend.map(({x,y},i)=>({x:x+s*(1+3*i),y}));
   const shore=[...edge(1),...riverPath,...edge(-1).reverse()];
   function fade(tint){
    const g=c.createLinearGradient(0,-50,0,50);
    g.addColorStop(0,tint.slice(0,7)+'00');g.addColorStop(1,tint);return g
   }
   for(const [w,tint] of [[15,'#73613338'],[7,'#66553b6b'],[3,'#edd6a89a']])stroke(fade(tint),w,shore);
   c.beginPath();for(let p of shore)c.lineTo(p.x,p.y);
   c.fillStyle=fade(water+'dd');c.fill();
   oval(c,water+'cf',last.x,last.y,half,5);
   wash(ford.x,ford.y,ford.halfWidth*1.25,ford.halfHeight*1.45,'#f2e1b0b6');
   for(const sign of [-1,1])wash(ford.x+sign*22,ford.y,39,21,'#f4db9c79');
   const foam=seeded(9238);
   for(let j=0;j<62;j++){
    const x=ford.x+(foam()-.5)*ford.halfWidth*1.6,y=ford.y+(foam()-.5)*ford.halfHeight*1.6;
    oval(c,'#78604274',x,y,1.9,.9);oval(c,'#f8ecc692',x-.4,y-.6,1.6,.8);
   }
   for(let i=1;i<river.length;i++){
    const a=river[i-1],b=river[i];
    for(let j=0;j<(b.y-a.y);j++){
     const u=j/(b.y-a.y),x=lerp(a.x,b.x,u),y=a.y+j,off=r()*22-11;
     const fordHere=Math.abs(y-ford.y)<ford.halfHeight;
     c.globalAlpha=clamp(y/60,0,1);
     line(c,j%3?'#f4f3cf65':'#274d4944',.5+r()*.7,x+off,y,x+off+.7,y+1.7,x+off+(b.x-a.x)*.1,y+3+r()*2);
     if(j%3!==0)continue;
     if(fordHere){
      rock(x+(r()-.5)*70,y,.6+r()*1.9);
      const q=x+(foam()-.5)*17,span=2+foam()*5;
      line(c,'#f7f2d0c4',.9,q-span,y+1,q,y-.6,q+span,y);
      line(c,'#f7f2d07c',.6,q-span*.55,y+2,q+span*.74,y+1.5)
     }else for(const sign of [-1,1]){
      const px=x+sign*(half+r()*4);
      rock(px,y,.6+r()*3);
      if(r()<.3)grass(px+sign*3,y,r()+.75)
     }
    }
   }
   c.globalAlpha=1;
   for(let i=0;i<16;i++){
    const x=last.x-15+r()*40,y=last.y+6+r()*6;
    rock(x,y,1+r()*3);grass(x,y,1+r())
   }
   tree(river[1].x-28,river[1].y,.81,false);
   tree(river[2].x+25,river[2].y,1,true)
  }
  function span({x,y,halfWidth:w,halfHeight:h}){
   c.save();c.translate(x,y);
   const rise=u=>(1-u*u/(w*w))*4;
   const rail=(v,z,col,thick)=>{
    const pts=[];
    for(let i=0;i<=16;i++){
     let u=w*(i/8-1);
     pts.push({x:u-(rotated?z:0),y:v-rise(u)-(rotated?0:z)})
    }
    stroke(col,thick,pts)
   };
   oval(c,'#2e28237d',0,h-2,w-1,9);
   rail(h-1,-2,bark,4);
   for(let i=0;i<17;i++){
    const u=2*w*i/17-w,v=u+2*w/17;
    poly(c,['#c69c64','#d3ad76','#bb8c56'][i%3],u,-h-rise(u),v+.5,-h-rise(v),v+.5,h-rise(v),u,h-rise(u));
    line(c,'#674928',.7,u,-h-rise(u),u,h-rise(u));
    line(c,'#f0d292',.6,u+.8,-h-rise(u),u+.8,h-rise(u));
    for(let j=0;j<3;j++){
     const a=u+1.5+r()*2,b=-h+r()*h-rise(u);
     line(c,'#75432161',.45,a,b,a+r()*.7,b+3+r()*10)
    }
   }
   for(let v of [-h,h]){
    rail(v,0,bark,1.8);
    for(let i=0;i<=6;i++){
     const u=w*(i/3-1),base=v-rise(u),xx=u-(rotated?9:0),yy=base-(rotated?0:9);
     line(c,'#493024',2.7,u,base,xx,yy);
     line(c,'#dcb078',.95,u-.4,base,xx-.4,yy);
     oval(c,'#503528',xx,yy,1.85,1.4);oval(c,'#f4d992',xx,yy-.65,1.3,.7)
    }
    rail(v,7,'#532c1f',2.6);rail(v,7.7,'#c89053',1.1);
   }
   c.restore()
  }
  function fence([a,b,third,last]){
   const stake=(x,y,h,w,tint)=>line(c,tint,w,x,y,x-(rotated?h:0),y-(rotated?0:h));
   const l=(a.y+last.y)/2,h=(b.y+third.y)/2;
   line(c,'#66382044',6,a.x,l+2,b.x,h+2);
   for(let j=0;j<=9;j++){
    const x=lerp(a.x,b.x,j/9),y=lerp(l,h,j/9),z=16+r()*5;
    stake(x,y,z,4,bark);stake(x-.7,y,z,1.3,'#c89d60');
    if(j%2)grass(x+1,y+2,1.1);
   }
   for(let z of [5,13]){
    const dx=rotated?z:0,dy=rotated?0:z;
    line(c,bark,3,a.x-dx,l-dy,b.x-dx,h-dy);
    line(c,'#bc8e55',1,a.x-dx,l-dy-.7,b.x-dx,h-dy-.7);
    for(let j=0;j<=9;j+=3){
     const x=lerp(a.x,b.x,j/9)-dx,y=lerp(l,h,j/9)-dy;
     line(c,'#ead2a1',1,x-1.5,y-2,x+1.5,y+2,x-1,y+1,x+1,y-1)
    }
   }
  }
  for(const {kind,points} of features){
   if(kind==='forest')forest(points);
   if(kind==='hill')mountain(points);
   if(kind==='river')stream();
   if(kind==='bridge')span(bridge);
   if(kind==='fence')fence(points);
   if(kind==='rock'){
    const n=points.length,x=points.reduce((s,p)=>s+p.x/n,0),y=points.reduce((s,p)=>s+p.y/n,0);
    wash(x,y,32,23,'#554222b8');
    for(let i=0;i<7;i++)rock(x+(r()-.5)*25,y+(r()-.5)*15,5+r()*10);
    for(let a of points){rock(a.x,a.y,2+r()*4);grass(a.x+2,a.y+1,1.2)}
   }
  }
  // Tiny interlaced pigment flecks soften vector edges without tinting the field.
  const grain=art.make(80,80),g=grain.getContext('2d');
  for(let i=0;i<1800;i++){
   g.fillStyle=i%2?'#493a2d29':'#ffe7c236';g.fillRect(r()*80,r()*80,r()*2,.5+r())
  }
  c.globalCompositeOperation='source-atop';c.fillStyle=c.createPattern(grain,'repeat');
  c.fillRect(left,top,width,height);
  return sheet
 }
 return function drawLandscape(c,v,art,pixel,t){
  let entry=sheets.get(art);
  if(!entry||entry.rotated!==v.rotated||entry.pixel!==pixel){
   entry={rotated:v.rotated,pixel,sheet:paint(art,pixel,v.rotated)};
   sheets.set(art,entry)
  }
  const a=v.point(region),b=v.point({x:left+width,y:top+height});
  c.drawImage(entry.sheet,a.x,a.y,b.x-a.x,b.y-a.y);
  // A few threads of reflected light, moving only while the simulation advances.
  const {river,crossings}=Terrain,bridge=crossings.find(p=>p.kind==='bridge');
  for(let i=1;i<river.length;i++){
   const p=river[i-1],q=river[i];
   for(let j=0;j<3;j++){
    const u=(t*.38+j*.361+i*.17)%1,y=lerp(p.y,q.y,u);
    if(y<35||Math.abs(y-bridge.y)<bridge.halfHeight+6)continue;
    const o=v.point({x:lerp(p.x,q.x,u)+sn(i*13+j)*9,y});
    if(o.x<0||o.y<0||o.x>v.w||o.y>v.h)continue;
    const w=sn(u*Math.PI)*3*v.unit;
    line(c,'#fff8d3ba',v.unit*.85,o.x-w,o.y,o.x,o.y-.5*w,o.x+w,o.y)
   }
  }
 }
})();
