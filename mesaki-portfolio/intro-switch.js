// A single sample clock drives both transients. The latch begins at sample 0.040 s.
export function latchBuffer(ctx, sound) {
  const rate=ctx.sampleRate;
  const clip=ctx.createBuffer(1,Math.round(rate*.120),rate);
  const samples=clip.getChannelData(0);
  let seed=875,prev=0;
  for(let i=0;i<samples.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const n=seed/2147483648-1,t=i/rate,b=(i-Math.round(rate*.040))/rate;
    const mode=(frequency,time)=>Math.sin(2*Math.PI*frequency*time);
    let s=(.38*mode(485,t)+.15*mode(760,t)+.14*n)*Math.exp(-t*172);
    if(b>=0){
      s+=(.18*(n-prev)+.22*mode(sound.hz,b)+.13*mode(4231,b))*Math.exp(-b*sound.decay);
      s+=.16*mode(2796,b)*Math.exp(-b*96);
    }
    samples[i]=s*sound.gain*.42;
    prev=n;
  }
  return clip;
}
export function prepareSwitch(hero,sound){
  const controls=document.createElement('div');
  controls.className='intro-sound';
  controls.innerHTML='<button type="button" aria-pressed="false" aria-label="消音">SOUND ON</button><input type="range" aria-label="効果音の音量" min="0" max="100" value="58">';
  hero.append(controls);
  const [button,volume]=controls.children;
  let muted=false,ctx,clip,gain;
  const voices=new Set();
  function setLevel(){
    const off=muted || !volume.valueAsNumber;
    button.textContent=off?'SOUND OFF':'SOUND ON';
    button.setAttribute('aria-pressed',String(off));
    if(gain)gain.gain.setTargetAtTime(off?0:volume.valueAsNumber*.01,ctx.currentTime,.005);
  }
  button.onclick=()=>{
    if(!volume.valueAsNumber){volume.value=58;muted=false;}else muted=!muted;
    setLevel();
  };
  volume.oninput=()=>{muted=false;setLevel();};
  function activate(){
    if(!window.AudioContext)return;
    if(!ctx){
      ctx=new AudioContext({latencyHint:'interactive'});
      gain=ctx.createGain();gain.connect(ctx.destination);setLevel();
      clip=latchBuffer(ctx,sound);
    }
    ctx.resume().catch(()=>{});
  }
  function stop(){
    for(const source of voices)source.stop();
    voices.clear();
  }
  function schedule(landings,elapsed){
    stop();
    if(!ctx)return;
    const origin=ctx.currentTime-elapsed/1000-(ctx.outputLatency||0)-(ctx.baseLatency||0);
    for(const ms of landings){
      if(ms<=elapsed)continue;
      const source=ctx.createBufferSource();
      source.buffer=clip;source.connect(gain);
      voices.add(source);
      source.onended=()=>{voices.delete(source);source.disconnect()};
      source.start(Math.max(ctx.currentTime,origin+ms/1000-.04));
    }
  }
  return {activate,schedule,stop};
}
