// Source rectangles measured at 2x across the costume cuts, coat colours and
// lords. Leave two transparent pixels on each side (up to the original edge)
// and round outwards to even coordinates for the half-size overview.
// Split the largest changes in silhouette by variant or by phase of a fall.
const goldBounds=(()=>{
 const ink={
  spear:{
   idle:[22,2,68,88],walk:[20,18,88,72],run:[20,16,94,74],retreat:[16,16,84,74],turn:[24,2,66,88],
   stop:[24,4,66,86],brace:[24,24,86,66],signal:[24,0,66,90],rally:[24,0,66,90],
   react:[[24,6,68,84],[12,2,70,88],[24,6,74,84]],attack:[[14,10,112,80],[24,0,88,90],[16,18,112,72]],
   fall:[[34,24,78,88],[8,52,94,56]]
  },
  sword:{
   idle:[20,24,68,82],walk:[16,26,76,80],run:[16,26,82,80],retreat:[16,24,68,82],turn:[20,26,66,80],
   stop:[20,28,66,78],brace:[20,32,72,74],signal:[20,24,68,82],rally:[20,24,68,82],react:[12,26,72,80],
   attack:[[10,8,102,98],[20,30,88,76],[20,6,96,100]],fall:[[38,32,74,80],[18,56,84,52]]
  },
  bow:{
   idle:[26,12,54,78],walk:[22,14,58,76],run:[22,14,64,76],retreat:[22,12,54,78],turn:[26,12,48,78],
   stop:[26,12,48,78],brace:[26,14,56,76],signal:[26,10,48,80],rally:[26,10,48,80],react:[14,8,58,82],
   attack:[26,4,74,86],fall:[[26,32,68,80],[24,62,78,46]]
  },
  gun:{
   idle:[20,8,64,82],walk:[16,6,80,84],run:[16,4,92,86],retreat:[16,4,72,86],turn:[20,12,62,78],
   stop:[20,14,62,76],brace:[20,16,66,74],signal:[20,0,74,90],rally:[20,10,62,80],
   react:[[20,18,72,72],[12,14,64,76],[10,0,64,90]],attack:[14,16,84,74],fall:[[38,36,70,76],[20,58,82,50]]
  },
  runner:{
   idle:[20,12,48,70],walk:[12,14,66,68],run:[12,14,74,68],retreat:[12,14,56,68],turn:[20,12,44,70],
   stop:[20,14,44,68],brace:[20,18,48,64],signal:[20,10,62,72],rally:[20,10,56,72],react:[20,14,44,68],
   attack:[18,14,60,68],fall:[[34,42,60,70],[30,64,72,44]]
  },
  flag:{
   idle:[16,10,44,72],walk:[12,12,54,70],run:[12,12,60,70],retreat:[12,12,54,70],turn:[16,10,42,72],
   stop:[16,12,46,70],brace:[16,16,46,66],signal:[16,10,48,72],rally:[16,10,48,72],react:[16,12,46,70],
   attack:[14,12,56,70],fall:[[40,40,54,72],[32,64,70,44]]
  },
  drum:{
   idle:[16,10,56,72],walk:[12,10,64,72],run:[12,8,70,74],retreat:[12,10,54,72],turn:[16,12,56,70],
   stop:[16,14,54,68],brace:[16,18,60,64],signal:[16,2,56,80],rally:[16,12,56,70],react:[16,14,54,68],
   attack:[14,14,70,68],fall:[[34,42,68,70],[30,54,72,54]]
  },
  lord:{
   idle:[28,24,118,110],walk:[22,24,126,110],run:[14,22,136,112],retreat:[14,20,136,114],
   turn:[28,24,116,110],stop:[28,24,118,110],brace:[28,24,116,110],signal:[28,6,116,128],
   rally:[28,20,116,114],react:[28,20,118,114],
   attack:[[14,26,136,108],[14,10,136,124],[30,2,114,132],[14,20,136,114]],fall:[28,26,118,108]
  },
  horse:{
   idle:[28,32,118,102],walk:[22,32,126,102],run:[14,30,136,104],retreat:[14,28,136,106],
   turn:[28,32,116,102],stop:[28,32,118,102],brace:[28,34,118,100],signal:[28,32,118,102],
   rally:[28,28,118,106],react:[28,26,118,108],
   attack:[[14,32,136,102],[14,6,136,128],[30,2,114,132],[14,20,136,114]],fall:[28,34,118,100]
  },
  litter:{
   idle:[24,38,128,98],walk:[24,36,130,100],run:[24,38,130,98],retreat:[24,36,130,100],turn:[24,38,128,98],
   stop:[24,38,128,98],brace:[24,40,128,96],signal:[24,36,128,100],rally:[24,26,128,110],
   react:[24,36,128,100],attack:[24,14,130,122],fall:[24,40,128,96]
  },
  camp:{
   idle:[58,58,62,78],stop:[58,58,62,78],brace:[58,56,68,80],signal:[56,34,74,102]
  }
 };
 return function goldBounds(key,w,h){
  if(typeof key!=='string')return [0,0,w,h];
  // At 2x the three different banners and the gold fan occupy separate
  // strips of a 102 × 180 stage. Leave room for folds and mirrored text.
  if((key[0]==='b'||key[0]==='B')&&w===102&&h===180){
   const [id,,variant]=key.slice(1).split(',');
   if(variant==='0')return [16,8,52,172];
   if(variant==='1')return [22,8,62,172];
   if(variant==='2')return key[0]==='b'&&id==='0'?[20,8,80,172]:[0,8,68,172]
  }
  const foot=key.startsWith('foot:');
  if(!foot&&!key.startsWith('rider/'))return [0,0,w,h];
  const fields=key.split(foot?':':'/');
  if(fields.length!==(foot?9:10)||fields.at(-1)!=='2')return [0,0,w,h];
  // foot:role:palette:cut or rider/house/character/coat/home, then
  // state, variant, frame, frame count and resolution in both formats.
  const role=foot?fields[1]:fields[4]==='true'?'camp':fields[2]==='8'?'litter':+fields[2]<0?'horse':'lord';
  const state=fields.at(-5);
  let box=ink[role]?.[state];
  if(Array.isArray(box?.[0])){
   if(state==='fall'&&fields.at(-2)!=='8')return [0,0,w,h];
   const phase=state==='fall'?Number(fields.at(-3)>=5):fields.at(-4);
   box=box[phase]
  }
  return Array.isArray(box)&&box[0]+box[2]<=w&&box[1]+box[3]<=h?box:[0,0,w,h]
 }
})();
