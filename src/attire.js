// Museum attributions and design decisions are kept separate in docs/armor.md.
const armorNotes=[
 '久能山東照宮の具足を基に、黒漆の胴と金の日輪、その両脇に歯朶を描きました。',
 '関ヶ原所用と伝わる朱漆塗仏二枚胴具足に倣い、兜の天衝を外しています。',
 '黒い水牛形の飾りと淡い陣羽織で描きました。合戦当日の組み合わせは推定です。',
 '福岡市博物館の所蔵品に基づく銀箔押一の谷形兜。馬の色は同館の甲冑騎馬像を参考にしました。',
 '所用の黒糸威胴丸具足を参考に鹿角と大念珠を描きました。関ヶ原当日の着用は未確認です。',
 '井伊美術館の伝三成所用具足を参考に、乱髪と金の天衝、革包みの胴を描きました。',
 '久能山東照宮の紺絲威兜を参考に兜の糸を紺に。白髭と前立の大きさは作画上の解釈です。',
 '鉄の色に緑を重ね、衣に松葉色を残しました。隊を見分けるための創作色です。',
 '敦賀市立博物館の安政元年の屏風に見える頭巾姿。頭巾の色と輿の細部は推定です。',
 '墨色の具足に薄い布を合わせました。顔立ちや髭、当日の装いは推定です。',
 '東京国立博物館の伝秀秋所用の陣羽織に倣い、緋色に違い鎌の意匠を描きました。'
];
// The additional formations have pictorial liveries, not attributed family
// crests. Keep the same field signs for both banner settings. Mounted
// captains share their silhouette, with the coat drawn in the house colour.
// In BATTLE_ROSTER order: dye, linen, infantry palette, horse, pale ground.
const supportDress=[
 ['#374b60','#ede1c4',6,2], ['#48504b','#e1d7bf',0,4,true],
 ['#395755','#e8d5ab',4,3], ['#403f49','#d3bc86',2,1],
 ['#70452f','#ebd6af',7,4], ['#263e47','#dbc398',6,0,true],
 ['#495543','#e5dbbf',5,2], ['#384452','#eddec3',6,1,true],
 ['#344a4e','#d2bd93',0,3], ['#31353d','#f1e3c8',2,4],
 ['#803e36','#e1cca4',7,0,true],
 ['#735638','#e3cd9f',3,2], ['#594533','#d4bf8f',5,1,true],
 ['#574d3d','#dec999',3,4], ['#6d533d','#ecddba',5,3,true],
 ['#63342e','#decaa9',7,2], ['#553f38','#dfcfb4',2,1,true]
].map(([dye,linen,foot,coat,pale])=>({
 cloth:pale?[linen,dye]:[dye,linen],foot,
 house:[dye,'#282726',pale?linen:dye,coat]
}));
const supportOf=id=>supportDress[id-ROSTER.length];
// Small emblems on curtains and garments. Field standards have their own
// designs in standards.js. The colours here are pictorial, not dye samples.
const silks=[
 ['#e0ddd0','#242831'],['#953a31','#e3cfb4'],['#d8d1ba','#302d2b'],
 ['#30323b','#e4e1cf'],['#352e2b','#ded7bc'],['#e1dbc6','#292623'],
 ['#80342e','#ded3b8'],['#536f79','#e1dbca'],['#435e70','#e5decc'],
 ['#dfdcd1','#292829'],['#b69d68','#322823'],...supportDress.map(dress=>dress.cloth)
];
function mon(c,id,x,y,r,fg,bg){
 c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=fg;c.strokeStyle=fg;c.lineWidth=.14;
 const circle=(x,y,r)=>oval(c,fg,x,y,r,r);
 function ring(){c.beginPath();c.arc(0,0,.92,0,TAU);c.stroke()}
 function leaf(){
  oval(c,fg,-.15,-.47,.24,.28);oval(c,fg,.15,-.47,.24,.28);
  poly(c,fg,-.38,-.4,.38,-.4,0,-.03);
  line(c,bg,.057,0,-.08,0,-.65);line(c,bg,.05,-.26,-.47,0,-.22,.26,-.47)
 }
 switch(id){
  case 0:
   ring();for(let i=0;i<3;i++){c.rotate(TAU/3);leaf()}break;
  case 1:
   ring();circle(0,.27,.4);
   for(let d of [-1,1])oval(c,fg,.4*d,-.28,.37,.15);
   line(c,fg,.12,0,-.57,0,.02);break;
  case 2:
   for(let i of [-1,0,1]){
    c.save();c.translate(0,.78);c.rotate(i*.74);
    line(c,fg,.07,0,0,0,-1.11);
    poly(c,fg,0,-1.73,-.35,-.72,0,-1.06,.35,-.72);c.restore()
   }
   break;
  case 3:circle(0,0,.79);break;
  case 4:
   c.translate(0,-.16);leaf();
   for(let i of [-1,1]){c.save();c.translate(0,.35);c.rotate(i*1.48);leaf();c.restore()}
   line(c,fg,.1,0,-.3,0,.96);break;
  case 9:ring();line(c,fg,.24,-.9,0,.9,0);line(c,fg,.24,0,-.9,0,.9);break;
  case 10:
   for(let i=0;i<3;i++){
    c.rotate(TAU/3);circle(0,-.47,.36);
    c.beginPath();c.moveTo(0,-.83);c.bezierCurveTo(-.64,-.82,-.96,-.32,-.85,.25);
    c.quadraticCurveTo(-.69,-.42,0,-.31);c.fill()
   }
   break;
  case 7:bannerDevice(c,7,.9,fg,bg);break;
  default:{
   if(supportOf(id)){
    // Four simple, mirror-safe motifs also fit the captain's small badge.
    switch(id%4){
     case 0:
      for(let j=-1;j<=1;j++)line(c,fg,.25,-.83,j*.59+.12,0,j*.59-.19,.83,j*.59+.12);
      break;
     case 1:
      ring();circle(0,-.37,.24);circle(-.36,.26,.24);circle(.36,.26,.24);break;
     case 2:
      for(const [x,y] of [[0,-.5],[-.46,.35],[.46,.35]])
       poly(c,fg,x-.43,y,x,y-.46,x+.43,y,x,y+.46);
      break;
     case 3:
      ring();for(let i=-1;i<=1;i++)line(c,fg,.22,i*.4,-.55,i*.4,.55);break;
    }
    break
   }
   const rows=id===8?['大','吉']:['大一','大万','大吉'];
   c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
   c.font='bold 14px Sen,serif';c.scale(.051,.045);
   if(c.getTransform().a<0)c.scale(-1,1);
   rows.forEach((s,i)=>c.fillText(s,0,(i-(rows.length-1)/2)*14))
  }
 }
 c.restore()
}
