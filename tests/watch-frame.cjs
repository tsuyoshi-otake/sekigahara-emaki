// Render the actual watch-mode canvas at the midpoint of a recorded trial.
// node tests/watch-frame.cjs 1 /path/to/frame.png
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const root=path.join(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
const files=[...read('index.html').matchAll(/<script src="(src\/[^"]+)"><\/script>/g)].map(m=>m[1]);
const source=files.slice(0,files.indexOf('src/draw.js')).map(read).join('\n');
const {Battle,E,Workshop,Panorama,Procession,watchCamera,watchEvent,clock}=Function(source+
 '\nreturn {Battle,E,Workshop,Panorama,Procession,watchCamera,watchEvent,clock}')();
async function capture(trial,file){
 if(!Number.isInteger(trial)||trial<1)throw Error('試合番号は1以上の整数で指定してください');
 const seed=createHash('sha256').update('sekigahara-'+(trial-1)).digest().readUInt32BE();
 const game=new Battle(E,1,seed);
 let length=0;
 while(game.winner===null){game.tick(1/30);length++}
 for(const [key,family] of [['sen','Sen'],['mincho','Sen'],['yuji','Yuji']])
  GlobalFonts.registerFromPath(path.join(root,'assets/'+key+'.woff'),family);
 const images={};
 for(const key of ['silk','field','mistnorth','mistbanks','mistfront'])
  images[key]=await loadImage(path.join(root,'assets/'+key+'.webp'));
 const sim=new Battle(E,1,seed),scene=new Procession(sim),painter=new Panorama(new Workshop(images,createCanvas));
 for(let i=0;i<Math.round(length/2);i++){sim.tick(1/30);scene.update(1/30)}
 const w=2100,h=1106,canvas=createCanvas(w,h),ctx=canvas.getContext('2d');
 const camera=watchCamera(scene,sim.t,w,h,false);
 painter.draw(ctx,camera,scene,sim.t,false,-1,true,1);
 painter.finish(ctx,w,h,false,camera.caption);
 const event=watchEvent(sim);
 if(event)painter.layers.report(ctx,w,h,event);
 fs.writeFileSync(file,canvas.toBuffer('image/png'));
 console.log({trial,seed,time:clock(sim.t),seconds:sim.t,frame:file});
}
capture(Number(process.argv[2]||1),process.argv[3]||'midpoint.png').catch(e=>{console.error(e);process.exitCode=1});
