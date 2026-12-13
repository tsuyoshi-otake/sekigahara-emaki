// Mix foreground sounds from the current view, not the entire army.
// Virtual time follows the battle. The real-time spacing keeps high speeds legible.
class FieldSound {
 constructor(play){
  this.reportThrough=0;
  this.play=play;this.rand=seeded(1598);this.clock=0;this.clash=0;this.rush=0;this.step=0;this.far=0;this.shout=0;this.last=0;this.war=0;this.bed=0;
 }
 any(n){return Math.floor(this.rand()*n)}
 mark(k){
  const p=this.play;
  if(k==='start'){p('call',.87,0,.976,.06);p('cry0',.47,-.24,.974,1.67);this.shout=this.clock+7}
  else if(k==='join'){p('join',.94,.18,.935);p('cry2',.51,-.24,.987,1.08);this.shout=this.clock+8}
  else if(k==='win'){p('gong',.74,0,.84);p('cry1',.61,0,1,.51)}
  else if(k==='lose'||k==='rout')p('gong',k==='lose'?.77:.39,0,k==='lose'?.61:.83);
  else if(k==='buff'||k==='pact'){p('ink2',.28);p(k==='buff'?'cry1':'gong',.56,0,.956,.13);this.shout=this.clock+6}
  else if(k==='move'){p('ink0',.43);p('armor2',.37,-.09,.825,.115)}
  else if(k!=='battle')p('ink'+this.any(3),.29,0,.86+.24*this.rand());
 }
 reports(s,previous,at){
  // The simulation may have crossed several release ticks in a single
  // render. Ignore lingering smoke, including on the first frame after mute.
  const since=Math.max(this.reportThrough,previous);
  if(since>=s.t)return;
  this.reportThrough=s.t;
  let ranks;
  for(const shot of s.shots){
   if(shot.role!=='gun'||shot.start<=since+1e-8||shot.start>s.t+1e-8)continue;
   ranks??=new Map();
   let rank=ranks.get(shot.event);
   if(!rank){
    rank={n:0,x:0,y:0,seed:shot.a.key+Math.round(30*shot.start)};
    ranks.set(shot.event,rank)
   }
   rank.x+=shot.x;rank.y+=shot.y;rank.n++
  }
  if(!ranks)return;
  const volume=.86/Math.sqrt(ranks.size);
  let delay=0;
  for(const {x,y,n,seed} of ranks.values()){
   const loc=at({x:x/n,y:y/n});
   const name='report'+(n===1?0:1+seed%2);
   this.play(name,volume*loc.gain,loc.pan,.91+.018*(seed%11),delay,loc.cut);
   delay=Math.min(.045,delay+.013)
  }
 }
 tick(dt,s,v,previous=this.reportThrough){
  this.clock+=dt;
  const t=this.clock,r=this.rand,play=this.play;
  const at=a=>{
   const pos=v.point(a),x=2*pos.x/v.w-1,y=2*pos.y/v.h-1;
   const near=1/(1+.76*(x*x+y*y)),depth=Math.min(1,v.pw/v.w*.3);
   return {pan:clamp(x*.74,-.9,.9),gain:(.21+.79*near)*(.68+.32*depth),cut:1250+11900*near}
  };
  this.reports(s,previous,at);
  if(t<this.rush&&t<this.step&&t<this.clash&&t<this.far&&t<this.shout)return;
  const pick=items=>{
   let best,score=-1;
   for(let a of items){let loc=at(a),value=loc.gain*(.61+.39*r());if(value>score){score=value;best=loc}}
   return best
  };
  if(t>=this.rush||t>=this.step){
   let riders=[],march=[];
   for(let a of s.agents){
    if(!a.life||a.fall||a.fighting||!a.u.side||a.pace<13||(!a.flight&&!a.u.moving))continue;
    if(a.rider)riders.push(a);else if(!a.bearer)march.push(a)
   }
   if(t>=this.rush){
    const x=pick(riders);
    if(x)play('hoof'+this.any(3),(.38+.15*r())*x.gain,x.pan,.9+.21*r(),0,x.cut);
    this.rush=t+(x?.32+.094*r():.17)
   }
   if(t>=this.step){
    const x=pick(march);
    if(x){
     play('armor'+this.any(4),.39*x.gain,x.pan,.77+.26*r(),0,x.cut);
     if(march.length>12)play('armor'+this.any(4),.245*x.gain,x.pan*.7,.75+.3*r(),.068+r()*.055,x.cut)
    }
    this.step=t+.163+.119*r()
   }
  }
  if(t>=this.clash){
   let hits=s.hits.filter(h=>h.time>this.last&&s.t-h.time<.165);
   const x=pick(hits);
   if(x){
    const gain=x.gain*(.23+.26*r());
    play('ring'+this.any(9),gain,x.pan,.72+.37*r(),0,x.cut);
    if(r()<.35)play('swing'+this.any(3),.215*x.gain,x.pan,.88+.24*r(),.052,x.cut);
    this.clash=t+.126+.208*r()
   }else this.clash=t+.038;
   this.last=s.t
  }
  if(t>=this.far||t>=this.shout){
   const fight=s.b.units.filter(u=>u.hp&&u.contact);
   const x=pick(fight);
   if(t>=this.far){
    if(x)play('far'+this.bed++%3,.315*x.gain,x.pan*.51,1,0,Math.min(x.cut,4700));
    this.far=t+(x?6.86:.24)
   }
   if(t>=this.shout){
    if(x)play('cry'+(++this.war%3),.349*x.gain,x.pan,.89+r()*.14,0,x.cut);
    this.shout=t+(x?10.1+7*r():.55)
   }
  }
 }
}
