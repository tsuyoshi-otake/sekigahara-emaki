// Order follows ROSTER. See docs/standards.md for sources and uncertainties.
const standardNotes=[
 '絵巻に見える金扇を馬印に。白地に三つ葉葵を置く幟は家紋からの創作です。',
 '関ヶ原で用いたと伝わる旗印に倣い、朱の地に金の井桁を配しました。',
 '正則も用いた沢瀉の紋をあしらいました。生成りの地と墨の配色は創作です。',
 '黒田家の「中白」に倣い、上下を濃紺、中央を白とし、紋を入れていません。',
 '本多家の立ち葵を図案化。墨色の地と裾の白は、隊を見分けるための創作です。',
 '伝わる旗印「大一大万大吉」を採用。白地に三段の墨書としたのは作画上の解釈です。',
 '独自の旗は未確認です。石田隊と文字をそろえ、蘇芳色で左近の隊を区別しました。',
 '宇喜多家を表す「兒」を図案化。浅葱に近い藍地に白く抜いた配色は創作です。',
 '後世の記述にある「大吉」を用いました。藍地に白い縦書きとしたのは創作です。',
 '島津家に伝わる十文字に倣い、白地に墨で丸十を描きました。配置は推定です。',
 '小早川家の左三つ巴を図案化しました。黄土色の地は隊を見分けるための創作です。'
];
const bannerCloth=[
 ['#e5e1d3','#262932'],['#a33626','#edc26d'],['#d6c8a8','#352f28'],
 ['#232938','#ede8d9'],['#35302d','#e0d7c0'],['#eae4d5','#2d2925'],
 ['#783737','#f1ddbb'],['#486c72','#f2e9d7'],['#354e63','#eee3cd'],
 ['#dedbcc','#302a27'],['#bc9857','#322728']
];

// The fan is a separate umajirushi, never a crest stamped on a flag.
function goldenStandard(c,wave){
 const sway=sn(wave)*.4;
 line(c,ink,1.9,0,0,-2,-61);
 line(c,'#ae8655',.6,.3,0,-1.7,-61);
 c.save();c.translate(-2,-60);
 c.rotate(sway*.04);
 const point=(i,r)=>[r*sn(i*.155),-r*cs(i*.155)];
 for(let i=-6;i<6;i++){
  const tip=point(i,22),next=point(i+1,22);
  poly(c,i%2?'#e5b75c':'#bd8435',0,0,...tip,...next);
  line(c,'#624425',.52,...tip,...next);
  line(c,'#795322',.54,0,0,...point(i,10));
  line(c,'#ffe39b',.32,...point(i,10),...point(i,21))
 }
 line(c,ink,.78,...point(-6,22),0,0,...point(6,22));
 oval(c,'#53351c',0,-.75,1.6,1.6);
 oval(c,'#f5c56a',0,-.75,.84,.84);
 c.restore();
 for(const side of [-1,1]){
  line(c,'#743522',1.1,-2,-59,-2+side*4,-56,-3+side*3+sway*3,-50);
  line(c,'#b37749',.7,-2,-60,-2+side*3,-57,-3+side*2+sway*4,-49)
 }
}

function bannerDevice(c,id,r,fg,bg){
 if(id===1){
  c.rotate(Math.PI/4);
  // Four projecting ends distinguish igeta from a plain hollow diamond.
  for(const sign of [-1,1]){
   line(c,fg,r*.225,sign*r*.45,-r*.81,sign*r*.45,r*.81);
   line(c,fg,r*.225,-r*.81,sign*r*.45,r*.81,sign*r*.45)
  }
 }else if(id===7){
  // 兒 is not in the embedded typeface. Trace it in the same unit space as mon.
  c.scale(r,r);
  line(c,fg,.17,-.14,-.93,-.67,-.79,-.67,.02,.64,.02,.64,-.84,.12,-.84);
  line(c,fg,.14,-.65,-.42,-.16,-.42);line(c,fg,.14,.15,-.42,.65,-.42);
  c.beginPath();c.moveTo(-.22,.02);c.quadraticCurveTo(-.22,.72,-.88,.91);
  c.moveTo(.2,.02);c.lineTo(.2,.68);c.quadraticCurveTo(.23,1,.78,.81);
  c.lineTo(.87,.51);c.lineWidth=.18;c.strokeStyle=fg;c.stroke()
 }else mon(c,id,0,0,r,fg,bg)
}

function paintedBanner(art,id,step,variant,pixel,mirror=false){
 const z=art.detail||2;
 // A mirrored carrier still shows readable lettering and the same crest.
 const reverse=mirror&&[5,6,7,8,10].includes(id);
 return art.figure('b'+[id,step,variant,z,+reverse],51*z,90*z,pixel,c=>{
  c.scale(z,z);c.translate(32,88);
  const [bg,fg]=bannerCloth[id],wave=step*TAU/10;
  if(id===0&&variant===2){goldenStandard(c,wave);return}
  const breadth=[16,12.5,20][variant];
  const r=j=>-j*(variant===2?.09:.046)+sn(j*.077+wave)*j*.016;
  line(c,ink,1.35,0,0,r(43),-43,r(82),-82);
  line(c,'#b38c63',.5,.35,0,r(82)+.35,-82);
  line(c,ink,1,r(79)+3,-79,r(79)-breadth-2,-79.8);
  if(variant===1)poly(c,cream,r(81),-81,r(81)+11,-82+sn(wave),r(81)+8,-80,r(81)+10,-79,r(81),-79);
  const pt=(a,i)=>[r(i)-1-a*(breadth+1.45*sn(i*.154+wave)), -i+a*(1.8*sn(i*.115+wave)+.4)];
  const hem=variant===2?40:variant===1?22:26;
  const height=79-hem;
  for(let i=hem;i<79;i+=2){
   const a=pt(0,i),b=pt(1,i),d=pt(1,i+2.3),e=pt(0,i+2.3);
   const fraction=(i+1-hem)/height;
   const white=id===3?Math.abs(fraction-.5)<1/6:id===4&&fraction<.25;
   poly(c,white?fg:bg,...a,...b,...d,...e);
   const fold=sn(i*.154+wave);
   poly(c,fold>0?'rgba(255,246,200,'+.12*fold+')':'rgba(45,29,28,'+(-.16*fold)+')',...a,...b,...d,...e);
   line(c,'rgba(43,30,16,.5)',.55,...b,...d)
  }
  line(c,'#49372988',.7,...pt(0,hem+2),...pt(1,hem+2));
  function place(h,paint){
   c.save();c.translate(...pt(.5,h));if(reverse)c.scale(-1,1);paint();c.restore()
  }
  if(id===5||id===6||id===8){
   const rows=id===8?['大','吉']:['大一','大万','大吉'];
   const size=Math.min(breadth*(id===8?.78:.43),height/rows.length*.85);
   c.font='bold '+size+'px Sen,"Noto Serif CJK JP",serif';
   c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
   rows.forEach((word,i)=>place(79-height*(i+.8)/(rows.length+.6),()=>c.fillText(word,0,0,breadth*.9)))
  }else if(id!==3){
   const at=79-(id===1&&variant===2?height*.5:breadth*.71);
   place(at,()=>bannerDevice(c,id,breadth*.39,fg,bg))
  }
  for(let j=hem+4;j<79;j+=10)line(c,ink,.68,...pt(0,j),r(j)+.6,-j)
 })
}
