// Run the same classic scripts in the same order as the browser. No package
// installation is needed for the simulation, path and pose coverage checks.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const scripts=[...read('index.html').matchAll(/<script src="(src\/[^"]+)"><\/script>/g)].map(m=>m[1]);
const files=scripts.slice(0,scripts.indexOf('src/draw.js'));
const source=files.map(read).join('\n');
// Every roster entry needs a local plate, even when the game runs offline.
const assert=require('node:assert/strict');
const portraits=Function(source+'\nreturn ROSTER.map((row,id)=>portrait(id))')();
const plates=new Map([...read('src/style.css').matchAll(/--([a-z]+):url\('\.\.\/(assets\/portraits\/[a-z]+\.webp)'\)/g)]
 .map(([,key,asset])=>[key,asset]));
const used=portraits.map(style=>plates.get(/--face:var\(--([a-z]+)\)/.exec(style)[1]));
assert.equal(new Set(used).size,portraits.length);
for(const file of used){
 assert(file,'Missing portrait');
 const image=fs.readFileSync(path.join(__dirname,'..',file));
 assert.equal(image.toString('ascii',8,12),'WEBP',file);
}
if(process.argv.includes('--attrition')){
 Function('require',source+'\n'+read('tests/attrition.js'))(require);
}else if(process.argv.includes('--balance')){
 Function('require',source+'\n'+read('tests/balance.js'))(require);
}else if(process.argv.includes('--render')){
 const {createCanvas,loadImage}=require('@napi-rs/canvas');
 const keys=['silk','field'];
 Promise.all(keys.map(k=>loadImage(path.join(__dirname,'../assets',k+'.webp')))).then(images=>{
  const art=Object.fromEntries(keys.map((key,i)=>[key,images[i]]));
  Function('require','images','createCanvas',source+'\n'+read('tests/render.js')+'\n'+read('tests/wounds.js')+'\n'+read('tests/impacts.js')+'\n'+read('tests/field-effects.js'))(require,art,createCanvas);
 }).catch(e=>{console.error(e);process.exitCode=1});
}else{
 const suite=['src/report.js','src/theatre.js','tests/sound.js','tests/terrain.js','tests/front-ranks.js','tests/front-contact.js','tests/maneuver.js','tests/ranks.js','tests/battle.js','tests/camera.js','tests/casualty.js','tests/facing.js','tests/camp.js','tests/movement.js','tests/mounts.js'];
 Function('require',source+'\n'+suite.map(read).join('\n'))(require);
}
