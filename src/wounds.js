// All coordinates are local to the figure. Keep the ink on the ground
// underneath the body and let the painter fade the entire group together.
function drawBloodStain(c,a,m){
 if(!a.fall||!a.wound||a.lord||m.state!=='fall'||m.frame<4)return;
 const q=easing((m.frame-3)/(m.frames-4)),seed=a.seed||0;
 const w=(a.wound==='blood'?6:8)+sn(seed)*1.8;
 c.save();c.translate(a.rider?-8:-9,-.5+cs(seed));
 c.scale(w*q,(2.32+.53*sn(seed*3))*q);
 c.beginPath();c.moveTo(-1.43,.2);
 c.bezierCurveTo(-1.17,-.05,-1.2,-.96,-.81,-.93);
 c.bezierCurveTo(-.72,-1.41,.61,-.92,.83,-.59);
 c.bezierCurveTo(.89,-.05,1.36,-.33,1.32,.14);
 c.bezierCurveTo(.92,.43,1.08,.94,.6,.85);
 c.bezierCurveTo(.29,1.29,-.61,.76,-.98,.87);
 c.quadraticCurveTo(-1.34,.73,-1.43,.2);c.fillStyle='#822d2099';c.fill();
 oval(c,'#62221980',-.41,-.29,.68,.87);
 oval(c,'#68271e99',1.57,.46,.13,.17);
 oval(c,'#842a2099',-1.41,.89,.1,.24);
 c.restore()
}

const drawWound=(()=>{
 const release={state:'fall',frame:0,frames:8,variant:0},pivots={};
 // Centre the rotation on the piece rather than on the soldier. Align
 // the sleeve with the ground once both cuff and shoulder come to rest.
 function pivot(role,view){
  const id=role+view;
  if(!pivots[id]){
   const side=view===2,p=side?Infantry.pose(role,release):FootView.setPose(role,release,view);
   const g=side?Infantry.prop(p):p.tool;
   const x=p.sx-(side?2.35:p.front*(4.57-p.side*.5)),y=p.sy+1+(side?0:p.side);
   const angle=Math.atan2(g.ny-y,g.nx-x);
   pivots[id]={
    arm:{x:.45*(x+g.nx),y:.45*(y+g.ny),spin:(angle<1.85?Math.PI:TAU)-angle},
    head:{x:.9*(p.sx+(side?.87:p.side*.8)),y:.9*(p.sy-3.4),spin:4.76}
   }
  }
  return pivots[id]
 }
 // The matching sleeve (including its hand) or head is omitted in the
 // body cel. Reuse exactly that layer from the original, upright pose.
 function piece(art,a,part,pixel,view){
  const z=art.detail||2,cut=(a.i??0)%3,role=a.role,pal=Infantry.palette(a);
  const key='loose:'+part+':'+role+':'+pal[0]+':'+cut+':'+view+':'+z;
  return art.figure(key,36*z,32*z,pixel,g=>{
   g.scale(z,z);g.translate(18,40);g.scale(.9,.9);
   g.lineCap='round';g.lineJoin='round';
   const side=view===2;
   const p=side?Infantry.pose(role,release):FootView.setPose(role,release,view);
   p.light=cut===2&&role!=='sword';p.red=a.u.id===1;
   (side?Infantry:FootView).loose(g,p,pal,part)
  })
 }
 function scatter(c,a,part,t){
  if(t>=1)return;
  const seed=a.seed||0,side=part==='arm'?1:-1;
  const y=a.rider?-28:part==='head'?-25:-20;
  c.save();c.globalAlpha*=1-t*t;
  for(let i=0;i<(part?8:5);i++){
   const drift=sn(seed+i*2.4),dx=side*(8+11*drift),dy=cs(seed+i*4.9)*13;
   const x=side*2+t*dx,h=y+t*(dy+16*t),r=.56+.22*drift;
   const tone=i%2?'#822d20':'#9c3526';
   if(i%3)line(c,tone,r,x-dx*.16,h-(dy+30*t)*.16,x,h);
   oval(c,tone,x,h,r,r*.9)
  }
  c.restore()
 }
 return function drawWound(c,a,m,pixel,dir,art){
  if(!a.fall||!a.wound||a.lord)return;
  const part=Infantry.detached(a,m);
  if(part)scatter(c,a,part,m.frame/5);
  else if(a.wound==='blood')scatter(c,a,'',a.run/.39);
  if(!part)return;
  const seed=a.seed||0,head=part==='head',side=head?-1:1;
  const view=Math.min(dir,8-dir),tile=piece(art,a,part,pixel,view);
  const q=clamp(m.frame/(m.frames-1),0,1),t=Math.min(q*1.4,1);
  // Gravity, one small bounce, then a fixed resting position. The
  // departure frame shares the original scale, foot pivot and bearing.
  const bounce=Math.max(0,q*3.5-2.5),rise=sn(Math.PI*bounce);
  const span=(head?24:17)+cs(seed)*3;
  const p=pivot(a.role,view)[part];
  const x=lerp(p.x,side*span,t)+side*(3.4+sn(seed))*bounce;
  const ground=(head?-2.3:-1.4)+sn(seed*3)*1.3;
  const y=lerp(p.y,ground,t)-(48+sn(seed)*8)*t*(1-t)-2.6*rise;
  const spin=p.spin+sn(seed)*(head?.56:.21);
  if(q>0)oval(c,'#46251445',x,ground+3,(head?3.5:6)*t,.95*t);
  c.save();c.translate(x,y);c.rotate(side*(spin*t+.33*(bounce-t)));
  drawCel(c,tile,-18-p.x,-40-p.y,36,32);c.restore()
 }
})();
