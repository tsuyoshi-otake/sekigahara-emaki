function unpackSound(parts){
 const chunks=parts.map(p=>Uint8Array.from(atob(p),c=>c.charCodeAt(0)));
 const bytes=new Uint8Array(chunks.reduce((n,a)=>n+a.length,0));
 let at=0;
 for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length}
 const head=new DataView(bytes.buffer);
 if(head.getUint32(0)!==0x53454b32)throw Error('音声形式');
 const music=new Uint8Array(head.getUint32(4,true)),fx=new Uint8Array(head.getUint32(8,true));
 if(bytes.length!==16+music.length+fx.length)throw Error('音声サイズ');
 at=16;
 for(let i=0,j=0;at<bytes.length;i+=4096,j+=2048){
  for(const [dest,off,size] of [[music,i,4096],[fx,j,2048]]){
   let n=Math.min(size,dest.length-off);
   if(n>0){dest.set(bytes.subarray(at,at+n),off);at+=n}
  }
 }
 return {music,fx,len:head.getUint32(12,true)/48000}
}
let track,trackLength,musicBus,source,startedAt=0,offset=0;
function pauseScore(){
 if(!source)return;
 offset=(offset+audioCtx.currentTime-startedAt)%trackLength;
 source.stop();source.disconnect();source=null;
}
function resetScore(){pauseScore();offset=0}
function scoreStart(ctx){
 const data=unpackSound(battleAudio);
 musicBus=ctx.createGain();musicBus.connect(ctx.destination);
 ctx.decodeAudioData(data.music.buffer).then(buf=>{
  track=buf;trackLength=Math.min(data.len,buf.duration);updateSound()
 }).catch(err=>{console.error(err);notify('音楽を読み込めませんでした')});
 return data.fx
}
function scorePlay(active){
 if(!active||!bgmLevel){pauseScore();return}
 if(!track)return;
 const a=audioCtx;
 musicBus.gain.setTargetAtTime((screenMode==='play'?.44:.54)*bgmLevel/100,a.currentTime,.05);
 if(source)return;
 source=a.createBufferSource();source.buffer=track;source.loop=true;source.loopEnd=trackLength;
 source.connect(musicBus);startedAt=a.currentTime;source.start(startedAt,offset)
}
