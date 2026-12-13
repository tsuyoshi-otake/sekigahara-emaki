// One local plate per historical work. The face and the full view refer to
// the same image. Crop values are the CSS background width and x/y offsets.
const Portraits=(()=>{
 const commons='https://commons.wikimedia.org/wiki/File:';
 const tokyo='https://archive.library.metro.tokyo.lg.jp/da/detail?tilcod=0000000003-';
 const plates=[
  ['ieyasu',373.6,45.48,45.21,'神像','東照大権現像（部分）','狩野探幽筆　大阪城天守閣蔵',commons+'Tokugawa_Ieyasu2_full.JPG'],
  ['naomasa',335.9,47.59,47.44,'肖像画','井伊直政画像','彦根城博物館蔵',commons+'Ii_Naomasa.jpg'],
  ['masanori',245.4,41.92,.25,'肖像画','福島正則像','岩松院蔵',commons+'Fukushima_Masanori.jpg'],
  ['nagamasa',543.1,43.2,64.02,'騎馬像','黒田長政甲冑騎馬像','福岡市博物館蔵',commons+'Kuroda_Nagamasa.jpg'],
  ['tadakatsu',236.2,32.66,23.54,'模本','紙本著色本多忠勝像','元禄四年の写し　良玄寺蔵',commons+'Portrait-Honda-Tadakatsu.jpg'],
  ['mitsunari',242.6,35.23,12.64,'模本','絹本著色石田三成像','東京大学史料編纂所蔵',commons+'Ishida_Mitsunari.jpg'],
  ['sakon',239.8,64.42,51.17,'後世の武者絵','太平記英勇伝　品之左近朝行','歌川国芳筆　ロサンゼルス郡立美術館蔵',commons+'Shinano_Sakon_Tomoyuki_LACMA_AC1995.50.8.jpg'],
  ['hideie',417.1,37.66,27.45,'後世の武者絵','太平記英勇伝　浮田中納言秀家','落合芳幾筆　東京都立中央図書館蔵',tokyo+'00020727'],
  ['yoshitsugu',300.2,57.14,31.84,'後世の武者絵','太平記英勇伝　大谷刑部少輔吉隆','落合芳幾筆　東京都立中央図書館蔵',tokyo+'00020710'],
  ['yoshihiro',233.6,51.87,5.51,'肖像画','島津義弘像','尚古集成館蔵',commons+'Shimazu_Yoshihiro.jpg'],
  ['hideaki',379.4,45.47,37.47,'肖像画','小早川秀秋像（部分）','高台寺蔵',commons+'Kobayakawa_Hideaki_cropped.jpg']
 ];
 function style(id){
  // Companies without a sourced portrait carry a family-name seal.
  if(!plates[id])return `--seal:'${BATTLE_ROSTER[id][0].split(' ')[0]}';--face:radial-gradient(var(--team),var(--deep))`;
  const [key,zoom,x,y]=plates[id];
  return `--face:var(--${key});--pz:${zoom}%;--px:${x}%;--py:${y}%`
 }
 function html(){
  const list=ROSTER.map(([name],i)=>
   `<button data-lord="${i}"><span class="portrait" style="${style(i)}"></span>${name}</button>`
  ).join('');
  return `<div class="folio">
   <button class="scroll-view" aria-pressed="false">
    <span class="scroll-art" role="img"></span><span class="scroll-tool"></span>
   </button>
   <div class="catalogue">
    <div class="caption" aria-live="polite"></div>
    <div class="sitters" role="group" aria-label="武将を選ぶ">${list}</div>
   </div>
  </div>`
 }
 function mount(root,id){
  const art=root.querySelector('.scroll-art'),toggle=root.querySelector('.scroll-view');
  const sitters=root.querySelectorAll('[data-lord]');
  function zoom(close){
   toggle.setAttribute('aria-pressed',close);
   root.querySelector('.scroll-tool').textContent=close?'全体に戻す':'顔を拡大'
  }
  function show(i){
   const [,,,,kind,title,owner,url]=plates[i];
   const name=ROSTER[i][0];
   art.style.cssText=style(i);
   art.setAttribute('aria-label',name+'　'+title);
   root.querySelector('.caption').innerHTML=
    `<div><b>${name}</b><span>${kind}</span></div>
    <strong>${title}</strong><small>${owner}</small>
    <a href="${url}" target="_blank" rel="noopener noreferrer">出典を見る</a>`;
   for(const b of sitters)b.setAttribute('aria-pressed',+b.dataset.lord===i);
   zoom(false)
  }
  toggle.addEventListener('click',()=>zoom(toggle.getAttribute('aria-pressed')!=='true'));
  for(const b of sitters)b.addEventListener('click',()=>show(+b.dataset.lord));
  show(id)
 }
 return {style,html,mount}
})();
const portrait=Portraits.style;
