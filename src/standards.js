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

// Preserve the original illustrated marks independently of the researched
// crests used on the armour, camp curtains and optional field standards.
const classicCloth=[
 ['#e0ddd0','#242831','#222831'],['#953a31','#e3cfb4','#b48c58'],['#d8d1ba','#302d2b','#363337'],['#3b5568','#e4e1cf','#ddd3b7'],['#352e2b','#ded7bc','#a18a61'],
 ['#e1dbc6','#292623','#883729'],['#80342e','#ded3b8','#ceb69d'],['#536f79','#e1dbca','#abb5ac'],['#435e70','#e5decc','#d5cbb2'],['#dfdcd1','#292829','#242330'],['#b69d68','#322823','#563b2b']];
function classicDevice(c,id,x,y,r,fg,bg){
 c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=fg;c.strokeStyle=fg;c.lineWidth=.14;
 const circle=(x,y,r)=>oval(c,fg,x,y,r,r);
 if(id===0){
  c.beginPath();c.arc(0,0,.96,0,TAU);c.stroke();
  for(let i=0;i<3;i++){
   c.rotate(TAU/3);oval(c,fg,-.15,-.47,.24,.28);oval(c,fg,.15,-.47,.24,.28);poly(c,fg,-.38,-.4,.38,-.4,0,-.03);
   line(c,bg,.057,0,-.08,0,-.65);line(c,bg,.05,-.26,-.47,0,-.22,.26,-.47)
  }
 }else if(id===9){c.beginPath();c.arc(0,0,.92,0,TAU);c.stroke();line(c,fg,.24,-.9,0,.9,0);line(c,fg,.24,0,-.9,0,.9)}
 else if(id===10||id===3){circle(0,0,.24);for(let i=0;i<8;i++)circle(.68*cs(TAU*i/8),.68*sn(TAU*i/8),.24)}
 else if(id===6||id===5){for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)circle(i*.62,j*.6,.23)}
 else if(id===8){for(let i=-1;i<=1;i++)circle(i*.6,0,.245);circle(0,-.6,.25);circle(0,.6,.25)}
 else if(id===2){poly(c,fg,-1,0,0,-1,1,0,0,1);poly(c,bg,-.57,0,0,-.57,.57,0,0,.57)}
 else if(id===4){c.beginPath();c.arc(0,0,.9,0,TAU);c.stroke();for(let i=-1;i<=1;i++)line(c,fg,.14,-.6,i*.4,.6,i*.4)}
 else if(id===7){
  for(let j=0;j<3;j++){
   c.rotate(TAU/3);
   oval(c,fg,0,-.54,.23,.41);oval(c,bg,0,-.56,.084,.26);
   line(c,fg,.1,0,-.22,.2,.1)
  }
 }
 else circle(0,0,.78);
 c.restore()
}

function classicPattern(c,id,variant,breadth,fg,bg,pt,reverse,wave){
 const [x,y]=pt(.5,variant===2?65:68);
 classicDevice(c,id,x,y,breadth*.38,fg,bg);
 if(variant===2&&id!==9){
  const p=t=>pt(t,46+.9*sn(t*9+wave));
  for(let j=0;j<9;j++)line(c,fg,1.45,...p(j/9),...p((j+1)/9))
 }
 if(id===5&&!variant){
  c.font='bold 7px Sen,"Noto Serif CJK JP",serif';c.fillStyle=fg;c.textAlign='center';
  if(reverse)c.scale(-1,1);
  for(const [j,word] of ['大一','大万','大吉'].entries()){
   const [tx,ty]=pt(.5,56-j*9);c.fillText(word,reverse?-tx:tx,ty+3)
  }
  if(reverse)c.scale(-1,1)
 }else if(!variant&&(id===3||id===8||id===10)){
  const p=pt(.5,47);classicDevice(c,id,p[0],p[1],5.2,fg,bg)
 }
}

function paintedBanner(art,id,step,variant,pixel,mirror=false){
 const z=art.detail||2;
 // A mirrored carrier still shows readable lettering and the same crest.
 const support=supportOf(id),historic=!!art.historicFlags&&!support;
 const reverse=mirror&&(historic?[5,6,7,8,10].includes(id):id===5&&!variant);
 return art.figure((historic?'b':'B')+[id,step,variant,z,+reverse],51*z,90*z,pixel,c=>{
  c.scale(z,z);c.translate(32,88);
  let [bg,fg,edge]=support?support.cloth:(historic?bannerCloth:classicCloth)[id];
  if(!support&&!historic&&id!==7&&id!==9){
   if(variant===1)[bg,fg]=[fg,bg];
   if(variant===2){bg=cream;fg=id<5?steel:wine}
  }
  const wave=step*TAU/10;
  if(historic&&id===0&&variant===2){goldenStandard(c,wave);return}
  const breadth=[16,12.5,20][variant];
  const lean=variant===2?(historic?.09:.109):.046;
  const r=j=>-j*lean+sn(j*.077+wave)*j*(historic?.016:.018);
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
   const stripe=support
    ?(fraction<.12||(id%2===0&&fraction>.18&&fraction<.26))
    :historic
    ?(id===3?Math.abs(fraction-.5)<1/6:id===4&&fraction<.25)
    :(id===2&&i<48&&Math.floor(i/7)%2)||(id===4&&i<44)||(variant===1&&id!==9&&id!==4&&i>38&&i<56);
   poly(c,stripe?fg:bg,...a,...b,...d,...e);
   if(!historic&&id===9&&i<60){
    // The diagonal follows the moving folds, just like the original.
    const split=y=>clamp((y-30)/30,0,1);
    poly(c,fg,...a,...pt(1-split(i),i),...pt(1-split(i+2.3),i+2.3),...e)
   }
   const fold=sn(i*.154+wave);
   poly(c,fold>0?'rgba(255,246,200,'+.12*fold+')':'rgba(45,29,28,'+(-.16*fold)+')',...a,...b,...d,...e);
   line(c,'rgba(43,30,16,.5)',.55,...b,...d)
  }
  line(c,edge||'#49372988',historic?.7:.82,...pt(0,hem+2),...pt(1,hem+2));
  function place(h,paint){
   c.save();c.translate(...pt(.5,h));if(reverse)c.scale(-1,1);paint();c.restore()
  }
  if(support)place(79-breadth*.74,()=>mon(c,id,0,0,breadth*.4,fg,bg));
  else if(!historic)classicPattern(c,id,variant,breadth,fg,bg,pt,reverse,wave);
  else if(id===5||id===6||id===8){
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
