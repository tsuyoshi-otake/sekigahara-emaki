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
  const bark=pixel?'#523b2b':'#4c372d',water=pixel?'#71918e':'#454958';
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
  const dye=seeded(15709);
  function grainMark(x,y,color,w=1,h=.65){
   c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  // Susuki bends in a common wind. Individual tufts sit in the same depth
  // queue as the retainers, so a file can pass in front of or behind a bank.
  function reeds(x,y,dx,dy,size=1){
   const count=Math.ceil(Math.hypot(dx,dy)/9);
   for(let i=0;i<=count;i++){
    const u=i/count,crest=sn(Math.PI*u);
    const px=x+u*dx+dye()*3,py=y+u*dy+4*sn(7*u)+dye()*2;
    const h=size*(.46+.48*crest+.23*dye());
    const dark=i%7<3,wind=.24+.18*sn(i*.9);
    upright(px,py);wash(0,0,21,5,'#39432ac3');c.restore();
    prop('reeds',px,py,36,34,5,()=>{
     for(let j=0;j<78;j++){
      const root=(dye()-.5)*18,depth=j/78,y=depth*3-2+dye()*2;
      const plume=j%4===0&&j<68,high=h*(plume?12+6*dye():4+10*dye())*(1-depth*.4);
      const dx=(wind+dye()*.9-.53)*high,x=root+dx,tip=y-high;
      const leaf=depth<.48?(j%3?'#28312a':'#483b31'):j%2?'#48593b':'#727846';
      line(c,leaf,.4+dye()*.55,root,y,root+dx*.24,y-high*.62,x,tip);
      if(plume){
       const silk=dark&&j<45?'#372d29':j%3?'#ebe3cf':'#afa475';
       const span=(3+dye()*4)*h;
       for(let k=0;k<10;k++){
        const f=k*.1;
        grainMark(x+f*span+dye()-.7,tip-span*f*(1.2-.55*f)+dye()*1.4,silk,.55+dye()*.55,.75)
       }
      }
      grainMark(root,y-.7,dye()<.45?'#a6a26199':'#2b352b8e')
     }
    })
   }
  }
  function grass(x,y,s=1){
   upright(x,y);c.scale(s,s);
   for(let i=-5;i<=5;i++){
    const h=1+dye()*4;
    line(c,i%2?'#545a36ad':'#848048aa',.47,i*.46,0,i*.55,-h*.72,i*.9+dye(),-h);
    if(!i||i%3===1)grainMark(i*.9+1,-h-.45,'#e8ddaec1',.85,.65)
   }
   c.restore()
  }
  // The roots come from the movement map. Rotation affects projection only,
  // never tree species, posture, brushwork, or the position of a trunk.
  const tufts=new Map();
  function tree({x,y},i){
   const rand=seeded(14967+i*87),maple=i%5===2||i===13||i===21||i===28;
   const size=.79+rand()*.39,mirror=rand()<.5?1:-1;
   upright(x,y);
   wash(1,0,20*size,4.3*size,'#372c217c');
   for(let j=0;j<60;j++){
    const ox=(dye()-.5)*22,oy=(dye()-.5)*4;
    grainMark(ox,oy,j%3===0?'#33373079':j%5===0?'#d0b378a8':'#6a713683')
   }
   c.restore();
   prop('tree',x,y,48,66,6,()=>{
    c.scale(size*mirror,size*(.88+rand()*.22));
    const dark=maple?'#64352e':pixel?'#243832':'#242d24';
    const mid=maple?'#883c32':pixel?'#324e3e':'#3b4d38';
    const bright=maple?'#ae493a':pixel?'#58765a':'#5e714e';
    const fleck=maple?'#c87750':'#989969';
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
    // Reuse small dabs of leaves, but grow every trunk and fork separately.
    function tuft(ox,oy,w){
     const key=(maple?12:0)+Math.floor(12*rand());
     if(!tufts.has(key)){
      const outer=c,tile=art.make(32*res,24*res);
      c=tile.getContext('2d');c.scale(res,res);
      foliage(16,10,8,seeded(8652+key*151));
      c=outer;tufts.set(key,tile)
     }
     c.drawImage(tufts.get(key),ox-2*w,oy-w*1.25,4*w,3*w)
    }
    function foliage(ox,oy,w,rand){
     for(let j=0;j<8;j++){
      const x=ox+(j-3.5)*w*.255+rand()*1.7,y=oy+Math.abs(j-3.5)*.56+rand()*2;
      const k=w*(.26+rand()*.25),h=k*(maple?1.25:.67);
      oval(c,dark,x,y,k,h*.7);
      oval(c,mid,x-.25,y-.85,k*.95,h*.8);
      for(let n=0;n<32;n++){
       const a=rand()*TAU,d=.5+.74*rand();
       const tx=x+cs(a)*d*k,ty=y-.8-sn(a)*d*h;
       const col=ty>y?(n%2?mid:dark):n%7===0?fleck:n%3===0?mid:bright;
       if(!maple&&n%4===0)line(c,col,.37,x+(tx-x)*.58,y+(ty-y)*.46,tx,ty);
       grainMark(tx-.65,ty-.45,col,.66+rand()*.9,.65+rand()*.86)
      }
     }
    }
    const bend=1+rand()*5,lean=-5+rand()*13;
    limb(4.1,-1,0,bend,-6,-1,-13,lean,-20,lean-1,-26);
    limb(1.65,-3,0,1,-5,bend-1,-9);
    limb(.93,-2,-2,-7,0,-11,-1);limb(.92,0,-2,6,0,9,-.7);
    const clusters=[];
    const crown=29+rand()*8;
    limb(1.72,lean-1,-25,lean-3,-28,lean,-crown);
    for(let j=0;j<5;j++){
     const dir=j%2?-1:1,lift=8+j*5;
     const px=(j===0?bend:j===1?-1:lean),py=-lift;
     const bx=px+dir*(j===4?5:5+8*rand()),by=py+rand()*5-2;
     const tx=bx+dir*(3+3*rand()),ty=by-2-rand()*(maple?8:4);
     limb(1.65-j*.25,px,py+1,px+dir*4,py-2,bx,by,tx,ty);
     limb(.46,bx,by,bx+dir,by-4,bx+dir*4,by-6);
     if(maple||rand()<.62)clusters.push([bx+dir*4,by-7,3+3*rand()]);
     clusters.push([tx,ty-1,5+3.8*rand()]);
    }
    for(const p of clusters)tuft(...p);
    tuft(lean,-crown,8.5);
   })
  }
  function forest(points){
   const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
   const l=Math.min(...xs),t=Math.min(...ys),w=Math.max(...xs)-l,h=Math.max(...ys)-t;
   wash(l+w*.5,t+h*.56,w*.69,h*.7,'#495c3abd');
   for(let i=0;i<120;i++){
    const x=l+w*r(),y=t+h*r();
    if(Terrain.kind({x,y})!=='forest')continue;
    wash(x,y,24,12,'#50633473');
    if(i%2)grass(x,y,1+r());
    if(i%6===0)rock(x,y,3+r()*4);
   }
  }
  function mountain(points){
   const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
   const l=Math.min(...xs),w=Math.max(...xs)-l,t=Math.min(...ys),h=Math.max(...ys)-t;
   wash(l+w*.5,t+h*.61,w*.61,h*.71,'#44523fa8');
   for(let j=0;j<3;j++){
    const ridge=points.map((p,i)=>({x:lerp(p.x,l+w*.5,j*.2),y:p.y+(i===0||i===5?0:17*j)}));
    const g=c.createLinearGradient(0,t+17*j,0,t+h);
    g.addColorStop(0,pixel?'#4f6041ae':'#38482fba');g.addColorStop(.5,'#958e5c51');g.addColorStop(1,'#bb984c00');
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
    wash(x+d,y+dy,12,12,'#b89b7644');
    for(let sign of [-1,1]){
     let off=dy+sign*(10+r()*4);
     line(c,'#7a5c3c40',.7,x+d,y+off,x+d+side*(1-u)*11,y+off+r()*1.6-.8)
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
   const channel=pixel?'#425d5b':'#282b3c';
   const shoals=pixel?'#adb39a':'#aaa996';
   for(const [w,tint] of [[24,'#857e542a'],[14,'#75654c54'],[9,'#52463867'],[6,'#e1d4b293']])stroke(fade(tint),w,shore);
   c.beginPath();for(const p of shore)c.lineTo(p.x,p.y);
   c.fillStyle=fade(water+'f4');c.fill();
   // Break up the pale rims with wet gravel, and wash a deeper blue into
   // the outside of each bend, leaving the shallows at the ford unpainted.
   const foam=seeded(9238);
   for(let i=1;i<river.length;i++){
    const a=river[i-1],b=river[i];
    for(let j=0;j<b.y-a.y;j++){
     const u=j/(b.y-a.y),x=lerp(a.x,b.x,u),y=a.y+j;
     const fordHere=Math.abs(y-ford.y)<ford.halfHeight;
     c.globalAlpha=clamp(y/60,0,1);
     const depth=sn(y*.058)*3.1;
     if(!fordHere&&j%5===0)wash(x+depth,y,14,12,channel+'5d');
     if(fordHere)wash(x,y,31,9,shoals+'26');
     for(let n=0;n<8;n++){
      const q=x+(foam()-.5)*25;
      const color=foam()<.53?'#ece9d6':'#293f4a';
      grainMark(q,y+foam(),color+(n%3?'41':'5c'),.4+foam()*2,.45+foam()*.66)
     }
     if(j%4===0){
      const q=x+(foam()-.5)*20,span=.5+foam()*2.6;
      line(c,fordHere?'#f7f2d0cd':'#edf1e5a2',.58,q-span,y+.6,q,y,q+span,y+.5);
      if(j%3===0)line(c,'#f3eddd85',.48,q-span*.6,y+1.8,q+span*1.45,y+1.3)
     }
     for(const sign of [-1,1]){
      const px=x+sign*(half+sn(y*.13)*.93);
      if(!fordHere&&j%3===0){
       wash(px+sign*4,y,13,8,pixel?'#6670495f':'#625e4335');
       wash(px-sign*.8,y,3,4,channel+'98')
      }
      for(let n=0;n<11;n++){
       const z=foam()*foam()*9;
       const tint=n%3===0?'#f0e6ccab':n%2?'#817c587f':'#47453f81';
       grainMark(px+sign*(z-.55),y+foam(),tint,.55+foam(),.5+foam()*.8)
      }
      if(j%5||fordHere)continue;
      if(foam()<.35)rock(px,y,.65+foam()*2.6);
      if(foam()<.45)grass(px+sign*4,y,.74+foam()*.8)
     }
    }
   }
   c.globalAlpha=1;
   for(let j=0;j<86;j++){
    const x=ford.x+(foam()-.5)*ford.halfWidth*1.65,y=ford.y+(foam()-.5)*ford.halfHeight*1.6;
    oval(c,'#78604284',x,y,1.15,.76);oval(c,'#ece3c994',x-.32,y-.4,.88,.55);
   }
   // The stream disappears into a low sedge bed. The two reflected slivers
   // are only a few units deep, keeping the open ground beyond legible.
   wash(last.x+14,last.y+7,68,21,'#586146a4');
   for(let i=0;i<26;i++){
    const x=last.x+i*1.18,y=last.y+sn(i*.12)*4;
    wash(x,y,(1-i/26)*15+2,6,water+'c4');
    grainMark(x,y+foam()*4-2,'#e9e3d8b7',.7+foam()*3.7,.6)
   }
   for(let i=0;i<12;i++){
    const x=last.x-15+foam()*56,y=last.y+6+foam()*6;
    rock(x,y,1+foam()*2.9);grass(x,y,.8+foam())
   }
   reeds(last.x-26,last.y+5,39,9,.92);
   reeds(last.x+4,last.y+11,58,-6,1.18);
   reeds(last.x+17,last.y-8,22,13,.68);
   reeds(681,111,-86,16,.95);reeds(701,118,-35,-6,.64);
   reeds(769,152,58,-19,.82);reeds(711,271,-53,-6,.86);
   reeds(767,245,42,3,.57)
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
    poly(c,['#a48a68','#b29a78','#a18560'][i%3],u,-h-rise(u),v+.5,-h-rise(v),v+.5,h-rise(v),u,h-rise(u));
    line(c,'#604830',.7,u,-h-rise(u),u,h-rise(u));
    line(c,'#ddc597',.6,u+.8,-h-rise(u),u+.8,h-rise(u));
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
  // Little spills of earth and iron-rich gravel interrupt the empty silk.
  for(let i=0;i<960;i++){
   const x=83+dye()*1253,y=80+dye()*481;
   if(Terrain.kind({x,y})!=='plain')continue;
   for(let j=0;j<6;j++){
    const px=x+dye()*18,py=y+dye()*6;
    grainMark(px,py,j%2?'#684b3b70':'#473d3d5b',.4+dye()*1.4,.45+dye()*.41);
    if(!j)grainMark(px,py-.52,'#f4e1b9a3',1.2,.5)
   }
   if(i%12===0)grass(x,y,.45+dye()*.44)
  }
  reeds(108,242,62,36,.84);reeds(233,283,53,-19,.72);
  reeds(397,234,42,31,.72);reeds(442,273,89,-2,.96);
  reeds(1128,267,60,23,.87);reeds(1220,286,64,-38,.96);
  reeds(598,576,58,7,.78);reeds(827,604,76,4,.77);
  reeds(426,480,55,12,.65);reeds(968,558,72,5,.74);
  Terrain.trees.forEach(tree);
  // Tiny interlaced pigment flecks soften vector edges without tinting the field.
  const grain=art.make(80,80),g=grain.getContext('2d');
  for(let i=0;i<1800;i++){
   g.fillStyle=i%2?'#493a2d29':'#ffe7c236';g.fillRect(r()*80,r()*80,r()*2,.5+r())
  }
  c.globalCompositeOperation='source-atop';c.fillStyle=c.createPattern(grain,'repeat');
  c.fillRect(left,top,width,height);
  for(const {tile,kind} of props){
   if(kind==='reeds')continue;
   const brush=tile.getContext('2d');
   brush.globalCompositeOperation='source-atop';brush.fillStyle=c.fillStyle;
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
  if(t!==null)drawRipples(c,v,t)
 }
})();

function drawRipples(c,v,t){
  // A few threads of reflected light, moving only while the simulation advances.
  const {river,crossings}=Terrain,bridge=crossings.find(p=>p.kind==='bridge');
  for(let i=1;i<river.length;i++){
   const p=river[i-1],q=river[i];
   for(let j=0;j<3;j++){
    const u=(t*.38+j*.361+i*.17)%1,y=lerp(p.y,q.y,u);
    if(y<35||Math.abs(y-bridge.y)<bridge.halfHeight+6)continue;
    const o=v.point({x:lerp(p.x,q.x,u)+sn(i*13+j)*9,y});
    if(o.x<0||o.y<0||o.x>v.w||o.y>v.h)continue;
    const w=sn(u*Math.PI)*2.9*v.unit;
    line(c,'#fff9e293',v.unit*.56,o.x-w,o.y,o.x+.25*w,o.y-.21*w,o.x+w,o.y-.12*w)
   }
  }
}
