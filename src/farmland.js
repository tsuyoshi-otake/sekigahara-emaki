// Paint the agricultural plain once in world space. The ridges belong to
// the fields below, so the joins in the earth stay put while the camera moves.
function paintFarmland(c,pixel,rotated,{wash,grass,reeds,rock,stroke}){
 const r=seeded(16000915),jitter=()=>r()-.5;
 const between=(a,b,f)=>({x:lerp(a.x,b.x,f),y:lerp(a.y,b.y,f)});
 const run=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function band(a,b,rough){
  const points=[],n=Math.ceil(run(a,b)/3),wind=jitter()*rough;
  for(let i=0;i<=n;i++){
   const t=i/n,p=between(a,b,t),s=sn(t*Math.PI);
   p.x+=s*(wind+jitter()*rough*.45);
   p.y+=s*(wind+sn(t*8)*rough*.32+jitter()*rough*.45);
   points.push(p)
  }
  return points
 }
 function outline(q){
  const a=[];
  for(let i=0;i<q.length;i++)a.push(...band(q[i],q[(i+1)%q.length],6.3));
  c.beginPath();for(const p of a)c.lineTo(p.x,p.y);c.closePath();
  return a
 }
 // Low earth banks, shaded on the near face with tufts along the crest.
 function ridge(points){
  const dx=rotated?1:0,dy=rotated?0:1;
  const raised=points.map(p=>({x:p.x-dx*1.7,y:p.y-dy*1.7}));
  // Bleed past the parcel edges. The outer bank merges into rough grass,
  // especially where the plough turned back short of a corner.
  stroke('#71543337',5.3,points);stroke('#75723985',3.7,raised);
  stroke(pixel?'#a8a26680':'#cab17476',1.08,raised);
  for(let i=1;i<points.length;i++){
   const p=raised[i-1],q=raised[i];
   if(r()<.26)line(c,'#f2d79f91',.65,p.x,p.y,q.x,q.y);
   if(i%5===0)wash(p.x,p.y+1,11+r()*16,5+r()*8,i%3?'#676a3747':'#d8ae6844');
   for(let j=0;j<5;j++){
    c.fillStyle=j%3?'#5c522b48':'#f3db9c79';
    c.fillRect(q.x+jitter()*14,q.y+jitter()*10,r()*1.72+.47,.48+r()*.62)
   }
   if(r()<.31)grass(q.x+jitter()*9,q.y+jitter()*7,.45+r()*.75)
  }
 }
 const straw=['#ab8a4a','#937b59','#909257','#98754a','#939868','#b18a48'];
 const leaf=['#82783e','#91804c','#7b844e','#a07b49','#78845a','#a4844f'];
 function plot({points:q},id){
  const [a,b,d,e]=q,far=id<5;
  const center=between(a,d,.5),base=(pixel?leaf:straw)[id%straw.length];
  const dry=id%4===1||id===8||id===6,cut=id>=5&&id<=8;
  wash(center.x,center.y,run(a,b)*.93,run(a,e)*.91,pixel?'#73805053':'#98834b47');
  const at=(u,v)=>between(between(a,b,u),between(e,d,u),v);
  const border=outline([at(.06,0),at(.63,.013),at(.945,0),at(1,.105),at(1,.87),
    at(.9,.99),at(.4,1.04),at(.09,1),at(.005,.92),at(.016,.07)]);

  c.save();c.clip();c.globalAlpha=cut?.48:far?.56:.63;
  const col=c.createLinearGradient(a.x,a.y,e.x,e.y);
  col.addColorStop(0,base+'e8');col.addColorStop(.62,base+'94');
  col.addColorStop(1,dry?'#a8885482':'#786530b0');
  c.fillStyle=col;c.fill();
  // Pools of ink and broken rows, with alternating cut stubble and grain.
  for(let j=0;j<18;j++){
   const p=at(r(),r());
   wash(p.x,p.y,12+r()*23,5+r()*15,j%3?'#efcf7456':'#514b235c')
  }
  const rows=Math.ceil(run(a,e)/3.2),cols=Math.ceil(run(a,b)/2.4);
  const lean=.5+r();
  for(let i=0;i<rows;i++){
   const v=i/rows,begin=at(0,v),end=at(1,v);
   if(i%2&&!cut)stroke('#6f4d2d3d',1.3,band(begin,end,1.9));
   for(let j=0;j<cols;j++){
    // The middle has been trampled. Leave patches of warm bare silk.
    if(r()<(cut?.45:.21)+.28*sn(i*.34+j*.18)*sn(j*.28))continue;
    const {x,y}=at((j+jitter()*.85)/cols,v+jitter()*.7/rows);
    const h=(dry?1.75:4.5)*(.45+r()*.73),wind=h*lean*.37;
    const u=rotated?x-h:x+wind,t=rotated?y+wind:y-h;
    line(c,j%4?'#645830b8':'#423d2a8e',.48+r()*.53,x,y,u,t);
    if(!dry)line(c,j%4?'#e1b95bd9':'#f9dc91e0',.55+r()*.52,u,t,u+(rotated?.7:1.6),t+(rotated?1.6:.7));
    else if(j%2)line(c,'#f7df9eda',.78,x,y,x+(rotated?-1.6:.25),y+(rotated?.25:-1.6))
   }
  }
  c.restore();
  c.save();
  if(cut)c.globalAlpha=.62;
  ridge(border);
  if(id%3!==1&&!cut){
   const t=.45+jitter()*.32;
   ridge(band(between(a,b,t),between(e,d,t+.06),4.5))
  }
  c.restore()
 }
 function lane(path,width,main){
  // Small side tracks simply taper into the fields. Only the broad road
  // receives the movement bonus, over its entire painted width.
  const spine=[];
  for(let i=1;i<path.length;i++)spine.push(...band(path[i-1],path[i],main?3:4));
  for(let i=0;i<spine.length;i+=5){
   const {x,y}=spine[i];
   if(main)wash(x,y,33,23,i%3?'#96734037':'#955d3322');
   else wash(x,y,15,12,'#a0764433')
  }
  stroke(main?'#91663730':'#977c5023',width+3.5,spine);
  stroke(main?(pixel?'#e5cea8c4':'#edcf94a3'):'#f2dca885',width,spine);
  const edges=main?[-1,1,-.44,.45]:[-1,1];
  for(let i=1;i<spine.length;i++){
   const p=spine[i-1],q=spine[i],len=run(p,q);if(!len)continue;
   for(const t of edges){
    const verge=Math.abs(t)===1,span=(t*width*.5+jitter()*1.7)/len;
    const dx=(p.y-q.y)*span,dy=(q.x-p.x)*span;
    if(r()<(main?.6:.32))line(c,verge?'#7354335e':'#9e74413f',.48+r()*.75,
     p.x+dx,p.y+dy,q.x+dx,q.y+dy);
    if(verge&&main&&r()<.21)grass(p.x+dx,p.y+dy,.42+r()*.5)
   }
   if(main&&i%4===0){
    const v=i%8===0?1:-1;
    wash(p.x,p.y+13*v,19+r()*11,6+r()*8,i%3?'#7b774045':'#b38f5a38')
   }
   for(let n=0;n<(main?7:2);n++){
    const d=jitter()*width;
    c.fillStyle=n%3?'#6348254a':'#fff0c788';
    c.fillRect(p.x+(p.y-q.y)*d/len+r()*3,p.y+(q.x-p.x)*d/len,1.8*r()+.38,.4+r()*.65)
   }
  }
 }
 function creek(path){
  // Shallow water in the western margin. The banks are drawn into the
  // sheet while reed plumes and larger stones are sorted by their roots.
  const pts=[];
  for(let i=1;i<path.length;i++)pts.push(...band(path[i-1],path[i],2));
  stroke('#8d783b63',18,pts);stroke('#655c3bcc',12,pts);
  stroke(pixel?'#779990':'#586969',8.6,pts);
  stroke(pixel?'#afc2ad':'#95a493',4.4,pts);
  for(const {x,y} of pts){
   for(const side of [-1,1]){
    const dx=side*(5.5+r()*3.3);
    if(r()<.54)rock(x+dx,y,1.2+r()*2);
    if(r()<.28)grass(x+dx*1.5,y,.55+r()*.73)
   }
   const d=jitter()*5;
   line(c,'#f5e8c0a6',.6,x+d,y,x+d+1.8,y+.48,x+d+3.4,y+.17)
  }
  reeds(135,473,26,13,.69);reeds(241,519,23,41,.67)
 }
 // The wash underneath the hamlet, foothills and field banks unifies
 // the separate parcels without changing the playable boundaries.
 for(const [x,y,w,h] of [[568,100,300,114],[877,82,181,76],[391,534,246,112],[1095,544,280,87],
    [175,170,196,119],[446,228,181,93],[1210,236,195,117],[760,553,218,85]]){
  wash(x,y,w,h,'#78734256');
  for(let j=0;j<85;j++){
   const t=r()*Math.PI*2,d=Math.sqrt(r());
   const px=x+w*.81*cs(t)*d,py=y+h*.74*sn(t)*d;
   if(j%3)wash(px,py,w*.23,h*.12,j%2?'#605c3029':'#d5ae6246');
   else grass(px,py,.3+r())
  }
 }
 for(const [id,field] of Farmland.features.filter(f=>f.kind==='paddy').entries())plot(field,id);
 for(const path of [
  [[396,390],[462,350],[528,321],[560,276],[583,221],[632,161],[704,141],[772,131],[861,86]],
  [[1037,424],[1030,359],[974,321],[951,272],[963,190],[1005,129],[1053,104]],
  [[556,441],[595,487],[610,538]],[[1224,400],[1194,440],[1230,488]]
 ])lane(path.map(([x,y])=>({x,y})),5.8,false);
 lane(Farmland.road,22,true);creek(Farmland.stream);
 reeds(368,105,97,-24,.49);reeds(706,67,43,-9,.63);
 reeds(590,95,59,56,.68);reeds(823,94,45,-5,.54);
 reeds(618,371,49,-14,.55);reeds(894,312,38,-8,.67);
 reeds(491,551,53,-22,.75);reeds(1164,475,60,28,.68);
 reeds(448,504,52,-16,.59);reeds(1084,522,47,29,.65);
}
