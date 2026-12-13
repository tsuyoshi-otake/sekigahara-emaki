const cueMap={"call": [0.1, 3.7], "join": [3.875, 3.63], "gong": [7.58, 1.69], "cry0": [9.345, 4.01], "cry1": [13.43, 4.11996875], "cry2": [17.62496875, 4.48996875], "far0": [22.1899375, 8.0], "far1": [30.2649375, 8.0], "far2": [38.3399375, 8.0], "ink0": [46.4149375, 0.34], "ink1": [46.8299375, 0.34], "ink2": [47.2449375, 0.34], "armor0": [47.6599375, 0.27], "armor1": [48.0049375, 0.27], "armor2": [48.3499375, 0.27], "armor3": [48.6949375, 0.247125], "hoof0": [49.0170625, 0.46015625], "hoof1": [49.55221875, 0.4184375], "hoof2": [50.04565625, 0.43646875], "ring0": [50.557125, 0.9459375], "ring1": [51.5780625, 0.2926875], "ring2": [51.94575, 0.32096875], "ring3": [52.34171875, 0.83346875], "ring4": [53.2501875, 0.261125], "ring5": [53.5863125, 0.2810625], "ring6": [53.942375, 0.8195], "ring7": [54.836875, 0.235875], "ring8": [55.14775, 0.5236875], "swing0": [55.7464375, 0.40359375], "swing1": [56.22503125, 0.32765625], "swing2": [56.6276875, 0.36709375]};

let effects,fxReady,bus,orchestra,voices=new Set(),seLevel=80,bgmLevel=0;
function soundStart(){
 if(!audioEnabled)return;
 try{
  if(!audioCtx){
   const a=audioCtx=new (window.AudioContext||window.webkitAudioContext)();
   bus=a.createGain();bus.gain.value=seLevel/100;
   const limiter=a.createDynamicsCompressor();
   limiter.threshold.value=-10;limiter.ratio.value=4;limiter.attack.value=.004;limiter.release.value=.18;
   bus.connect(limiter);limiter.connect(a.destination);
   // Populate one buffer per idle period, after the first user gesture.
   // Browsers without idle callbacks synthesize on first use instead.
   if(window.requestIdleCallback){
    const pending=['report1','report2','report0'];
    const prepare=()=>{
     if(a.state==='closed')return;
     ReportSound.buffer(a,pending.shift());
     if(pending.length)window.requestIdleCallback(prepare)
    };
    window.requestIdleCallback(prepare)
   }
   const data=scoreStart(a);
   fxReady=a.decodeAudioData(data.buffer).then(buf=>effects=buf).catch(err=>{console.error('効果音の読込失敗',err);notify('効果音を読み込めませんでした')})
  }
  if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
 }catch(err){console.error('音声を開始できませんでした',err);audioEnabled=false}
}
let sceneId=0;
function sample(name,gain,pan=0,rate=1,delay=0,cut=16000,force=false){
 if(!audioEnabled||!audioCtx||document.hidden||!seLevel)return;
 const report=name.startsWith('report');
 // A release must sound immediately, even while the music and bundled
 // samples are still decoding. Leave space for simultaneous volleys.
 if(!report&&!effects){
  const stage=sceneId;
  if(fxReady)fxReady.then(()=>{if(stage===sceneId&&effects)sample(name,gain,pan,rate,delay,cut,force)});
  return
 }
 if(voices.size>=(report?28:24))return;
 const a=audioCtx,t=a.currentTime+delay,src=a.createBufferSource(),amp=a.createGain(),eq=a.createBiquadFilter();
 src.buffer=report?ReportSound.buffer(a,name):effects;
 const [at,len]=report?[0,src.buffer.duration]:cueMap[name];
 src.playbackRate.value=rate;
 amp.gain.value=gain;eq.type='lowpass';eq.frequency.value=Math.min(a.sampleRate*.47,cut);eq.Q.value=-3;
 src.connect(eq);eq.connect(amp);
 if(a.createStereoPanner){const point=a.createStereoPanner();point.pan.value=pan;amp.connect(point);point.connect(bus)}
 else amp.connect(bus);
 const voice={src,amp,force};voices.add(voice);src.onended=()=>{voices.delete(voice);src.disconnect();eq.disconnect();amp.disconnect()};
 src.start(t,at,len)
}
function silence(all=false){
 sceneId++;
 if(!audioCtx)return;
 const t=audioCtx.currentTime;
 for(let e of voices){
  if(e.force&&!all)continue;
  e.amp.gain.setTargetAtTime(.00001,t,.012);e.src.stop(t+.055);
 }
 if(orchestra)orchestra.far=orchestra.clock+.1
}
function cue(k){
 if(!audioEnabled||!orchestra)return;
 if(!audioCtx)soundStart();
 if(k==='win'||k==='lose'){sample('gong',.75,0,k==='win'?.87:.65,0,12500,true);if(k==='win')sample('cry1',.56,0,1,.41,12500,true)}
 else orchestra.mark(k)
}
function updateSound(){
 const playing=unlocked&&screenMode!=='title'&&audioEnabled&&!dlg.open&&phase==='running'&&!document.hidden;
 scorePlay(playing);
 if(bus)bus.gain.setTargetAtTime(audioEnabled?seLevel/100:0,audioCtx.currentTime,.01);

 if(!playing)silence(!audioEnabled||document.hidden||screenMode==='title');
}
function setToggle(){
 document.querySelectorAll('[data-action="sound"]').forEach(el=>{
  el.innerHTML=icon(audioEnabled?'sound':'mute');el.setAttribute('aria-pressed',audioEnabled);
  el.title=audioEnabled?'消音する（M）':'音を出す（M）'
 })
}
function volumeForm(){
 return '<div class="mix">'+[['se','効果音',seLevel],['bgm','音楽',bgmLevel]].map(([k,label,n])=>'<label>'+label+'<input type="range" min="0" max="100" aria-label="'+label+'の音量" data-mix="'+k+'" value="'+n+'"><output>'+n+'</output></label>').join('')+'</div>'
}
$('modal').addEventListener('input',e=>{
 const q=e.target;if(!q.dataset.mix)return;
 if(q.dataset.mix==='se')seLevel=+q.value;else bgmLevel=+q.value;
 q.nextElementSibling.textContent=q.value;
 if(!audioEnabled&&+q.value){audioEnabled=true;setToggle();soundStart()}
 updateSound()
});
$('modal').addEventListener('change',e=>{if(e.target.dataset.mix==='se')sample('armor2',.54)});
