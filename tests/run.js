// Run the same classic scripts in the same order as the browser. No package
// installation is needed for the simulation, path and pose coverage checks.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const scripts=[...read('index.html').matchAll(/<script src="(src\/[^"]+)"><\/script>/g)].map(m=>m[1]);
const files=scripts.slice(0,scripts.indexOf('src/draw.js'));
const source=files.map(read).join('\n');
if(process.argv.includes('--render')){
 const {createCanvas,loadImage}=require('@napi-rs/canvas');
 const keys=['silk','field','ashigaru','horses'];
 Promise.all(keys.map(k=>loadImage(path.join(__dirname,'../assets',k+'.webp')))).then(images=>{
  const art=Object.fromEntries(keys.map((key,i)=>[key,images[i]]));
  Function('require','images','createCanvas',source+'\n'+read('tests/render.js'))(require,art,createCanvas);
 }).catch(e=>{console.error(e);process.exitCode=1});
}else{
 const suite=['tests/terrain.js','tests/ranks.js','tests/battle.js'];
 Function('require',source+'\n'+suite.map(read).join('\n'))(require);
}
