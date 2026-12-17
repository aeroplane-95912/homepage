import {selection} from './proof-presets.js?v=48';

const query=new URLSearchParams(location.search);
const preview=query.get('preview')==='design';
const proof=selection(preview ? query : new URLSearchParams());
const $ = selector => document.querySelector(selector);
const hero = $('.hero');
hero.classList.add('design-proof');
hero.style.setProperty('--proof-image','url("'+proof.bg.image+'")');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const enterSound=new Audio('assets/enter-click.wav?v=4');
enterSound.preload='auto';enterSound.load();
const icon = new Image();
icon.src = document.querySelector('link[rel="icon"]').href;
let flight;
const flightReady = import('./hat-flight.js?v=63').then(module=>module.createFlight(hero,proof,preview)).then(scene=>{flight=scene;});
const resources = [
  flightReady,
  loadPainting(),
  document.fonts.load('800 16px "LINE Seed JP"', '目'),
  document.fonts.load('400 16px "LINE Seed JP"', 'ポートフォリオ'),
  icon.decode(),
  ...Array.from(document.images, image => image.decode())
];
function loadPainting(){
  const img=new Image();img.src=proof.bg.image;return img.decode();
}
let settled = 0;
for (const resource of resources) {
  const done = () => { settled++; };
  resource.then(done, done);
}

const loader=$('#loader'),square=$('#load-square');
function showLoad(fraction){
  // Each side spans exactly 20 dash periods. Finish with two joined half dashes.
  const distance=fraction*1000;
  const pct=fraction===1 ? 100 : Math.min(99,Math.floor(fraction*100));
  loader.setAttribute('aria-valuenow',pct);
  percent.textContent=pct+'%';
  let path='M10 10';
  for(const [i,command] of ['h','v','h-','v-'].entries()){
    const length=Math.min(250,distance-250*i);
    if(length<=0)break;
    path+=command+length;
  }
  square.setAttribute('d',fraction===1?path+'Z':path);
}
const percent = $('#load-percent');
const enter = $('.enter');
const face=enter.querySelector('.enter-face');
face.addEventListener('pointermove',event=>{
  const box=face.getBoundingClientRect();
  face.style.setProperty('--pointer-x',(event.clientX-box.left)+'px');
  face.style.setProperty('--pointer-y',(event.clientY-box.top)+'px');
});
let frame,transition;
const demo=query.get('edit')==='load';
const tones=['#acff23','#43ff47','#d7ff00','#68ffac','#ecff99'];
const tone=query.get('tone')||tones[0];
const glow=Number(query.get('glow')??12);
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
function finish(slide=false){
  cancelAnimationFrame(frame);
  enter.hidden=true;
  hero.classList.add('is-complete','neon');
  $('.flight-fallback').hidden=!!flight;
  flight?.start(reduced.matches);
  if(!slide||reduced.matches){loader.hidden=true;return;}
  loader.classList.add('leaving');
  transition=loader.animate([
    {clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'},
    {clipPath:'polygon(0 0,100% 0,100% 60%,0 41%)',offset:.39},
    {clipPath:'polygon(0 0,100% 0,100% -1%,0 -9%)'}
  ],{duration:740,easing:'cubic-bezier(.42,.03,.19,1)',fill:'both'});
  transition.onfinish=()=>{loader.hidden=true;};
}
enter.onclick=()=>{
  if(enter.hidden)return;
  enterSound.currentTime=0;enterSound.play().catch(()=>{});
  finish(true);
};
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!enter.hidden&&!e.isComposing&&!e.repeat&&!e.target.closest('.load-tools')){
    e.preventDefault();enter.click();
  }
});
function replay(){
  cancelAnimationFrame(frame);transition?.cancel();
  flight?.stop();enter.hidden=true;
  $('.flight-fallback').hidden=true;
  hero.classList.remove('is-complete','neon');
  loader.classList.remove('leaving');loader.hidden=false;
  let trace=0,last=performance.now(),tail=0;
  showLoad(0);
  function tick(now){
    const dt=Math.min(80,Math.max(0,now-last));last=now;
    const ready=settled===resources.length;
    if(reduced.matches)trace=ready?1:settled/resources.length;
    else if(trace<.9)trace=Math.min(.9,settled/resources.length,trace+dt/1450);
    else if(ready){
      tail=Math.min(1,tail+dt/200);
      trace=tail===1?1:.9+.1*tail*(1.38-.38*tail);
    }
    showLoad(trace);
    if(trace===1)enter.hidden=false;
    else frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
}
$('.skip-intro').onclick=()=>Promise.allSettled(resources).then(()=>{finish();$('.scroll-cue').focus({preventScroll:true});});
document.querySelectorAll('.replay,.text-replay').forEach(button=>button.onclick=()=>{
  window.scrollTo({top:0,behavior:'instant'});replay();
});
$('#year').textContent=new Date().getFullYear();
if((preview&&['type','bg','fx'].includes(query.get('edit')))||location.hash==='#about')
  Promise.allSettled(resources).then(()=>finish());
else replay();
