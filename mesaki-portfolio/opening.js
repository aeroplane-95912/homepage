import {createWheel,flightAt,landings} from './intro-wheel.js';
import {prepareSwitch} from './intro-switch.js';
import {selection} from './proof-presets.js?v=48';

const query=new URLSearchParams(location.search);
const preview=query.get('preview')==='design';
const proof=selection(preview ? query : new URLSearchParams());
const $ = selector => document.querySelector(selector);
const hero = $('.hero');
hero.classList.add('design-proof');
hero.style.setProperty('--proof-image','url("'+proof.bg.image+'")');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

const icon = new Image();
icon.src = document.querySelector('link[rel="icon"]').href;
let flight;
const flightReady = import('./hat-flight.js?v=69').then(module=>module.createFlight(hero,proof,preview)).then(scene=>{flight=scene;});
const resources = [
  flightReady,
  loadPainting(),
  document.fonts.load('800 16px "LINE Seed JP"', '目'),
  document.fonts.load('400 16px "LINE Seed JP"', 'ポートフォリオ'),
  icon.decode(),
  ...Array.from(hero.querySelectorAll('img:not([loading=lazy])'), image => image.decode())
];
function loadPainting(){
  const img=new Image();img.src=proof.bg.image;return img.decode();
}
let settled = 0;
for (const resource of resources) {
  const done = () => { settled++; };
  resource.then(done, done);
}

const loader=$('#loader'),wheel=createWheel(loader),sound=prepareSwitch(hero,proof.sound);
const skip=$('.skip-intro');
const rest=[$('.about'),$('footer')];
function lock(active){
  rest.forEach(el=>el.inert=active);
  document.querySelector('.skip-link').inert=active;
  skip.hidden=!active;
}
const enter = $('.enter');
const face=enter.querySelector('.enter-face');
face.addEventListener('pointermove',event=>{
  const box=face.getBoundingClientRect();
  face.style.setProperty('--pointer-x',(event.clientX-box.left)+'px');
  face.style.setProperty('--pointer-y',(event.clientY-box.top)+'px');
});
let frame,stage,elapsed=0,origin=0;
document.addEventListener('visibilitychange',()=>{
  if(stage!=='wheel')return;
  if(document.hidden)sound.stop();
  else{origin=performance.now()-elapsed;sound.schedule(landings,elapsed)}
});
const demo=query.get('edit')==='load';
const tones=['#acff23','#43ff47','#d7ff00','#68ffac','#ecff99'];
const tone=query.get('tone')||tones[0];
const glow=Number(query.get('glow')??3);
function styleLoader(color,power){
  hero.style.setProperty('--lime',/^#[0-9a-f]{6}$/i.test(color)?color:tones[0]);
  hero.style.setProperty('--glow',power>0?'drop-shadow(0 0 '+power/4+'px currentColor) drop-shadow(0 0 '+power+'px currentColor)':'none');
}
styleLoader(tone,glow);
if(demo){
  const tools=document.createElement('div');
  tools.className='load-tools studio-controls';
  tools.innerHTML='<label>発光色 <input type="color" list="limes"></label><datalist id="limes">'+tones.map(t=>'<option value="'+t+'">').join('')+'</datalist><label>光の広がり <input type="range" min="0" max="40"></label><button>再生</button>';
  const [color,light]=tools.querySelectorAll('input');
  color.value=tone;light.value=glow;
  tools.oninput=()=>{
    styleLoader(color.value,light.value);
    query.set('tone',color.value);query.set('glow',light.value);
    history.replaceState(null,'','?'+query);
  };
  tools.querySelector('button').onclick=replay;
  hero.append(tools);
}
function finish(focus=false){
  cancelAnimationFrame(frame);sound.stop();stage='home';
  enter.hidden=loader.hidden=true;
  hero.classList.add('is-complete','neon');
  $('.flight-fallback').hidden=!!flight;
  flight?.start(reduced.matches);
  const pause=$('.pause');
  function toggle(still){
    pause.textContent=still?'▶　PLAY':'Ⅱ　PAUSE';
    pause.setAttribute('aria-pressed',String(still));
    flight?.pause(still);
  }
  pause.hidden=!flight;
  pause.onclick=()=>toggle(pause.getAttribute('aria-pressed')!=='true');
  toggle(reduced.matches||query.has('still'));
  lock(false);
  if(focus) $('.scroll-cue').focus({preventScroll:true});
}
function begin(){
  if(stage!=='ready')return;
  sound.activate();enter.hidden=true;
  if(reduced.matches){finish(true);return}
  stage='wheel';
  elapsed=0;origin=performance.now();sound.schedule(landings,0);
  function step(now){
    if(!document.hidden)elapsed=Math.max(0,now-origin);
    if(elapsed<flightAt){
      wheel(1,1,elapsed);frame=requestAnimationFrame(step);
    }else if(flight){
      stage='orbit';loader.hidden=true;
      flight.launch(()=>{if(stage==='orbit')finish()});
    }else finish(true);
  }
  step(origin);
}
enter.onclick=begin;
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&stage!=='home')skip.click();
  if(e.key==='Enter'&&stage==='ready'&&!e.isComposing&&!e.repeat&&!e.target.closest('.load-tools,.intro-sound button,.skip-intro')){
    e.preventDefault();begin();
  }
});
function replay(){
  cancelAnimationFrame(frame);sound.stop();stage='load';lock(true);
  flight?.stop();enter.hidden=true;
  $('.flight-fallback').hidden=true;
  hero.classList.remove('is-complete','neon');
  loader.hidden=false;
  let trace=0,last=performance.now(),tail=0,elapsed=0;
  wheel(0,0);
  function tick(now){
    const dt=Math.min(80,Math.max(0,now-last));last=now;elapsed+=dt;
    const ready=settled===resources.length;
    if(reduced.matches)trace=ready?1:settled/resources.length;
    else if(elapsed<315)trace=0;
    else if(trace<.9)trace=Math.min(.9,settled/resources.length,trace+dt/1000);
    else if(ready){
      tail=Math.min(1,tail+dt/185);
      trace=tail===1?1:.9+.1*tail*(1.65-.65*tail);
    }
    wheel(trace,reduced.matches?1:Math.min(1,elapsed/315));
    if(trace===1){stage='ready';enter.hidden=false}
    else frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
}
new ResizeObserver(()=>{if(stage==='ready')wheel(1,1)}).observe(hero);
skip.onclick=()=>Promise.allSettled(resources).then(()=>finish(true));
reduced.addEventListener('change',()=>{
  if(reduced.matches&&stage==='home'&&$('.pause').getAttribute('aria-pressed')==='false')$('.pause').click();
  else if(reduced.matches&&['wheel','orbit'].includes(stage))finish(true);
});
document.querySelectorAll('.replay,.text-replay').forEach(button=>button.onclick=()=>{
  window.scrollTo({top:0,behavior:'instant'});replay();
});
$('#year').textContent=new Date().getFullYear();
if((preview&&!demo)||['#about','#top'].includes(location.hash))
  Promise.allSettled(resources).then(()=>finish());
else replay();
