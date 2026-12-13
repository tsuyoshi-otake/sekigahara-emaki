// White pigment with a cool underside, distinct from the ochre dust at
// ground level. Only the positions, sizes and opacity change per frame.
const gunSmokeTime=2.45;
function smokeWash(art,id){
 return art.sheet('gun-smoke/'+id,160,112,c=>{
  const r=seeded(1863+id*939);
  function cloud(x,y,size,alpha){
   const wash=c.createRadialGradient(x-size*.15,y-size*.3,0,x,y,size);
   wash.addColorStop(0,'#fffdf1');wash.addColorStop(.46,'#f5f4e9');
   wash.addColorStop(.77,'#d3d5ca');wash.addColorStop(1,'#9ca8a500');
   c.globalAlpha=alpha;c.fillStyle=wash;
   c.fillRect(x-size,y-size,size*2,size*2)
  }
  for(let j=0;j<19;j++){
   const x=2*r()-1,y=(r()-.5)*(1-.48*x*x);
   cloud(80+x*43,55+y*39,20+15*r(),.44+.42*r())
  }
  // Dry, broken edges under a few pale brush highlights.
  for(let j=0;j<340;j++){
   const x=2*r()-1,y=(r()*2-1)*Math.sqrt(1-x*x);
   c.globalAlpha=.05+.23*r();c.fillStyle=r()<.35?'#788887':'#fffdf0';
   c.fillRect(80+x*70,56+y*46,1+r()*3,1+r()*1.7)
  }
  c.globalAlpha=1
 })
}
// Coordinates are local to the release cel, even after a soldier turns.
// The first puff follows the drawn gesture. The smoke then lifts and drifts
// toward the same edge of the landscape for both armies.
function drawGunSmoke(c,art,angle,age,seed,face,animated){
 if(age<0||age>=gunSmokeTime)return;
 const dx=cs(angle),dy=sn(angle),phase=seed*2.39;
 const alpha=c.globalAlpha;
 const n=age/gunSmokeTime;
 const fade=1-easing((n-.13)/.87);
 const burst=1-Math.exp(-age*8);
 const wind=face*(13+3*sn(phase))*age;
 for(let j=0;j<4;j++){
  const q=phase+2.27*j,roll=sn(q+age*2.45),f=1-.22*j;
  const distance=4+burst*f*(25+5*cs(q));
  const lift=age*(11+4*sn(q))+burst*(3+j*1.6);
  const x=dx*distance+wind+burst*roll*(5+j);
  const y=dy*distance-lift+burst*cs(q+age)*5;
  const width=(13+24*burst+age*20)*(1-.094*j+.12*sn(q));
  const height=width*(.72+.12*cs(q));
  c.globalAlpha=alpha*fade*(.69+.1*roll-.06*j);
  c.drawImage(smokeWash(art,(seed+j)%6),x-width*.5,y-height*.5,width,height)
 }
 c.globalAlpha=alpha;
 if(animated&&age<.105){
  c.save();c.rotate(angle);
  c.globalAlpha*=1-age/.105;
  poly(c,'#c96730',-2,0,9,-4,6,-1,19,0,7,1,11,4);
  poly(c,'#fff5bc',-1,0,6,-2,14,0,6,2);
  c.restore()
 }
}
