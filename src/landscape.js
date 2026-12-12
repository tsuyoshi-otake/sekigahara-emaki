// A transparent sheet over the original silk or gold leaf. Paint earth in map
// coordinates and lift trees, boulders and posts in the direction of the sky.
const drawLandscape=(()=>{
 const sheets=new WeakMap();
 const region={x:40,y:-72,w:1340,h:772};
 const {x:left,y:top,w:width,h:height}=region;
 function paint(art,pixel,rotated){
  const res=2;
  const sheet=art.make((rotated?height:width)*res,(rotated?width:height)*res);
  let c=sheet.getContext('2d');
  const r=seeded(80915),props=[];
  // Cache each silhouette in its own small cel. The permanent shadows stay
  // on the earth sheet; only the raised part enters the soldiers' depth queue.
  function prop(kind,x,y,rx,up,down,draw){
   const w=rx*2,h=up+down,tile=art.make(w*res,h*res),ground=c;
   c=tile.getContext('2d');
   c.save();c.scale(res,res);c.translate(rx,up);
   c.lineJoin='round';c.lineCap='round';
   draw();c.restore();c=ground;
   props.push({kind,world:{x,y},tile,w,h,rx,up})
  }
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
   const sx=s*(r()<.5?1:-1),sy=s*(.7+.6*r());
   upright(x,y);c.scale(sx,sy);
   oval(c,'#392f2455',.1,.15,1.5,.46);c.restore();
   function body(){
    c.save();c.scale(sx,sy);
    poly(c,'#604832',-1,.02,-.8,-.8,-.26,-1.24,.49,-1.04,1,-.13,.63,.29,-.61,.26);
    poly(c,'#938165',-.89,-.06,-.74,-.75,-.31,-1.17,.4,-.95,.88,-.11,.52,.17,-.59,.14);
    poly(c,'#d4bc90',-.82,-.15,-.69,-.73,-.28,-1.15,.36,-.94,-.09,-.73,-.36,-.21);
    poly(c,'#54443390',-.33,.11,.18,-.63,.44,-.83,.83,-.11,.53,.15);
    line(c,'#4635239e',.065,-.62,-.03,-.34,-.68,.02,-.78);
    c.restore()
   }
   // Gravel on the riverbed has no raised silhouette.
   if(s<4){upright(x,y);body();c.restore()}
   else prop('rock',x,y,Math.ceil(s)+2,Math.ceil(sy*1.3)+2,Math.ceil(sy*.3)+2,body)
  }
  function grass(x,y,s=1){
   upright(x,y);c.scale(s,s);
   for(let i=-3;i<=3;i++){
    const h=1.5+r()*4;
    line(c,i%2?'#635c2da8':'#ede19d99',.62,i*.8,0,i*1.1,-h*.82,i*1.56,-h)
   }
   c.restore()
  }
  // The roots come from the movement map. Rotation affects projection only,
  // never tree species, posture, brushwork, or the position of a trunk.
  function tree({x,y},i){
   const rand=seeded(14967+i*87),maple=i%5===2;
   const size=.77+rand()*.39,mirror=rand()<.5?1:-1;
   upright(x,y);
   wash(1,0,20*size,4.3*size,'#3a2d1a75');c.restore();
   prop('tree',x,y,48,65,6,()=>{
    c.scale(size*mirror,size*(.88+rand()*.22));
    const dark=maple?'#6d3a20':pixel?'#343b23':'#343425';
    const mid=maple?'#99411f':pixel?'#3f4d31':'#3d4b3a';
    const bright=maple?'#be602d':pixel?'#64713d':'#64704d';
    const fleck=maple?'#e39a45':'#a7a161';
    // A broad ink line under a warmer, broken centre leaves an irregular edge.
    function limb(w,...p){
     line(c,'#3d3020',w+.73,...p);
     line(c,'#72573a',w,...p);
     for(let j=2;j<p.length;j+=2){
      const x=p[j-2],y=p[j-1],dx=p[j]-x,dy=p[j+1]-y;
      for(let k=0;k<4;k++){
       const t=rand()*.62,u=t+.1+rand()*.28;
       const shift=w*(rand()-.5)*.78;
       line(c,k%2?'#d0a96e9e':'#34291ebb',w*.09+.14,x+dx*t+shift,y+dy*t,x+dx*u+shift,y+dy*u)
      }
     }
    }
    function tuft(ox,oy,w){
     for(let j=0;j<9;j++){
      const x=ox+(j-4)*w*.24+rand()*2,y=oy+Math.abs(j-4)*.64+rand()*2;
      const k=w*(.18+rand()*.26);
      oval(c,dark,x,y,k,k*.58);
      oval(c,mid,x-.25,y-.7,k*.96,k*.5);
      for(let n=0;n<12;n++){
       const a=.15+rand()*2.84,d=k*(.55+.57*rand());
       const tx=x+cs(a)*d,ty=y-1-sn(a)*d*.79;
       const col=n%4===0?dark:n%5===0?fleck:bright;
       if(maple)oval(c,col,tx,ty,.36+rand()*.71,.3+rand()*.44);
       else line(c,col,.25+rand()*.24,x+(tx-x)*.54,y+(ty-y)*.43,tx,ty)
      }
     }
    }
    const bend=1+rand()*5,lean=-3+rand()*12;
    limb(4,-1,0,bend,-6,-1,-13,lean,-20,lean-1,-26);
    limb(1.6,-3,0,1,-5,bend-1,-9);
    limb(.93,-2,-2,-7,0,-11,-1);limb(.92,0,-2,6,0,9,-.7);
    const clusters=[];
    for(let j=0;j<5;j++){
     const dir=j%2?-1:1,lift=j*5.5+9;
     const px=(j===0?bend:j===1?-1:lean),py=-lift;
     const bx=px+dir*(j===4?5:5+9*rand()),by=py+rand()*6-3;
     const tx=bx+dir*(4+3*rand()),ty=by-3-rand()*4;
     limb(1.9-j*.25,px,py+1,px+dir*4,py-2,bx,by,tx,ty);
     limb(.53,bx,by,bx+dir,by-4,bx+dir*4,by-6);
     clusters.push([tx,ty-1,5+4*rand()]);
     if(j===3)limb(1.34,lean-1,-23,lean-3,-27,lean,-32);
    }
    for(const p of clusters)tuft(...p);
    tuft(lean-4,-35,7.5);
   })
  }
  function forest(points){
   const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
   const l=Math.min(...xs),t=Math.min(...ys),w=Math.max(...xs)-l,h=Math.max(...ys)-t;
   wash(l+w*.5,t+h*.56,w*.69,h*.7,'#60633088');
   for(let i=0;i<120;i++){
    const x=l+w*r(),y=t+h*r();
    if(Terrain.kind({x,y})!=='forest')continue;
    wash(x,y,24,12,'#4d552c42');
    if(i%2)grass(x,y,1+r());
    if(i%6===0)rock(x,y,3+r()*4);
   }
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
   c.restore();
   for(const v of [-h,h]){
    const posts=Array.from({length:7},(_,i)=>{
     const u=w*(i/3-1);
     return {x:x+u,y:y+v-rise(u),height:9}
    });
    barrier(posts,true)
   }
  }
  function fence([a,b,third,last]){
   const l=(a.y+last.y)/2,h=(b.y+third.y)/2;
   line(c,'#66382044',6,a.x,l+2,b.x,h+2);
   const posts=Array.from({length:10},(_,j)=>{
    const x=lerp(a.x,b.x,j/9),y=lerp(l,h,j/9),height=16+r()*5;
    if(j%2)grass(x+1,y+2,1.1);
    return {x,y,height}
   });
   barrier(posts,false)
  }
  // Split rails midway between posts. A diagonal fence cannot be sorted
  // correctly against a column of soldiers as one flat rectangular sprite.
  function barrier(posts,isBridge){
   posts.forEach(({x,y,height:h},i)=>{
    prop(isBridge?'rail':'fence',x,y,11,24,7,()=>{
     const w=isBridge?2.6:3.8;
     line(c,bark,w,0,0,0,-h);
     line(c,'#b79560',w*.3,-.54,0,-.54,-h);
     if(isBridge){
      oval(c,'#564032',0,-h,1.8,1.3);oval(c,'#cfaf7a',-.3,-h-.5,1.2,.6)
     }
     for(const z of isBridge?[7]:[5,13]){
      for(const other of [posts[i-1],posts[i+1]]){
       if(!other)continue;
       const dx=(other.x-x)*.5,dy=(other.y-y)*.5;
       const u=rotated?dy:dx,v=(rotated?dx:dy)-z;
       line(c,bark,2.7,0,-z,u,v);
       line(c,'#b39159',.89,0,-z-.6,u,v-.6)
      }
      if(!isBridge&&i%3===0)line(c,'#d5bd84',1,-1.5,-z-2,1.5,-z+2,-1,1-z,1,-1-z)
     }
    });
   })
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
  Terrain.trees.forEach(tree);
  // Tiny interlaced pigment flecks soften vector edges without tinting the field.
  const grain=art.make(80,80),g=grain.getContext('2d');
  for(let i=0;i<1800;i++){
   g.fillStyle=i%2?'#493a2d29':'#ffe7c236';g.fillRect(r()*80,r()*80,r()*2,.5+r())
  }
  c.globalCompositeOperation='source-atop';c.fillStyle=c.createPattern(grain,'repeat');
  c.fillRect(left,top,width,height);
  for(const {tile} of props){
   const brush=tile.getContext('2d');
   brush.globalCompositeOperation='source-atop';brush.fillStyle=brush.createPattern(grain,'repeat');
   brush.fillRect(0,0,tile.width,tile.height)
  }
  return {sheet,props}
 }
 return function drawLandscape(c,v,art,pixel,t,deck){
  let entry=sheets.get(art);
  if(!entry||entry.rotated!==v.rotated||entry.pixel!==pixel){
   entry={rotated:v.rotated,pixel,...paint(art,pixel,v.rotated)};
   sheets.set(art,entry)
  }
  const a=v.point(region),b=v.point({x:left+width,y:top+height});
  c.drawImage(entry.sheet,a.x,a.y,b.x-a.x,b.y-a.y);
  const sx=(b.x-a.x)/(v.rotated?height:width),sy=(b.y-a.y)/(v.rotated?width:height);
  for(const {kind,world,tile,w,h,rx,up} of entry.props){
   const p=v.point(world),x=p.x-rx*sx,y=p.y-up*sy,dw=w*sx,dh=h*sy;
   if(x>=v.w||y>=v.h||x+dw<=0||y+dh<=0)continue;
   const scenery=ctx=>{
    const smooth=ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled=true;ctx.drawImage(tile,x,y,dw,dh);
    ctx.imageSmoothingEnabled=smooth
   };
   if(deck)deck.push({p,kind,world,scenery});
   else scenery(c)
  }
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
