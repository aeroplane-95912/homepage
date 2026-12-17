import {burst,landingClip,selection} from './proof-presets.js?v=48';
import outlines from './name-outlines.js';
const query=new URLSearchParams(location.search);
const preview=query.get('preview')==='design';
const proof=selection(preview ? query : new URLSearchParams());
const $ = selector => document.querySelector(selector);
const hero = $('.hero'), wheel = $('#wheel');
hero.classList.add('design-proof');
hero.style.setProperty('--proof-image','url("'+proof.bg.image+'")');
const glyphs = outlines.map((outline,index) => {
  const group = index ? wheel.cloneNode(true) : wheel;
  if (index) {
    group.removeAttribute('id');
    group.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
    wheel.parentNode.append(group);
  }
  const [point,edge,lines,letter,sparks] = group.children;
  const commands = {moveTo:'M',lineTo:'L',quadraticCurveTo:'Q',bezierCurveTo:'C'};
  letter.setAttribute('d',outline.map(([op,...args])=>commands[op]+args.join(' ')).join(' '));
  letter.removeAttribute('display');
  const box=letter.getBBox();
  letter.setAttribute('display','none');
  return {group,point,edge,lines,letter,sparks,box};
});

const ease = t => t * t * (3 - 2 * t);
const progress = (time, start, duration) => ease(Math.max(0, Math.min(1, (time - start) / duration)));
const mix = (a, b, t) => a + (b - a) * t;

// Two dry, filtered transients form a single latch click.
const enterSound=new Audio('assets/enter-click.wav?v=4');
enterSound.preload='auto';enterSound.load();
let audio, landingBuffer;
async function prepareAudio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  if (!audio) {
    audio = new Context({latencyHint: 'interactive'});
    landingBuffer=landingClip(audio,proof.sound);
  }
  if (audio.state !== 'running') await audio.resume().catch(()=>{});

}
function playSwitch(buffer) {
  if (audio?.state !== 'running') return;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  source.start();
}
// Count resources needed by this page. A failed asset also settles so it
// cannot keep the visitor in the preloader indefinitely.
const icon = new Image();
icon.src = document.querySelector('link[rel="icon"]').href;
let flight;
const flightReady = import('./hat-flight.js?v=59').then(module=>module.createFlight(hero,proof,preview)).then(scene=>{flight=scene;});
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

let frame, elapsed = 0, lineStart = Infinity;
const loader=$('#loader'),square=$('#load-square');
function showLoad(fraction){
  // Each side spans exactly 25 dash periods. Finish with two joined half dashes.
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
const lineDuration = 210;
const rollDuration = 475;
const rollEnd = lineDuration + rollDuration;
const hopDuration = 610;
const takeoff = rollEnd - hopDuration/2;
const landing = takeoff + hopDuration;
const impactDuration = 145;
const stagger = 72;
const endAfterCircle = landing + 3*stagger + impactDuration;
const percent = $('#load-percent');
const enter = $('.enter');
const face=enter.querySelector('.enter-face');
face.addEventListener('pointermove',event=>{
  const box=face.getBoundingClientRect();
  face.style.setProperty('--pointer-x',(event.clientX-box.left)+'px');
  face.style.setProperty('--pointer-y',(event.clientY-box.top)+'px');
});
function draw(time) {
  elapsed = time;
  if(lineStart===Infinity)return;
  const after = time - lineStart;

  const width=hero.clientWidth, height=hero.clientHeight;
  const fontScale=Math.min(.133*width,.195*height)/1000;
  const radius=glyphs[0].box.height*fontScale/2;
  const lift = 8.64*radius;
  const hops = glyphs.map((_,i)=>{
    const launch = takeoff + i*stagger;
    const phase = Math.max(0,Math.min(1,(after-launch)/(landing+i*stagger-launch)));
    return 4*phase*(1-phase);
  });
  const framing=Math.min(1,height*.48/(radius+lift*Math.max(...hops)));

  glyphs.forEach(({group,point,edge,lines,letter,sparks,box},i)=>{
    const local = after-i*stagger;
    const age=local-landing;
    group.style.display = i && local<takeoff ? 'none' : '';
    const roll = i ? 0 : progress(local,lineDuration,rollDuration);
    const inkOffset = (glyphs[0].box.width-glyphs[3].box.width)*fontScale/4;
    const target = width*(.5+(i-1.5)*.156)+inkOffset;
    const travel = i ? 0 : width/2-target;
    const x = width/2+(target+(1-roll)*travel-width/2)*framing;
    const y = height/2 - framing*lift*hops[i];
    group.setAttribute('transform',`translate(${x} ${y}) rotate(${-360*roll}) scale(${framing*radius/100})`);
    point.setAttribute('display','none');
    edge.setAttribute('stroke-dasharray','none');
    const chord=Math.sqrt(94**2-30**2);
    lines.setAttribute('d',[-30,30].map(y=>'M'+(-chord)+' '+y+'H'+mix(-chord,chord,progress(local,0,lineDuration))).join(''));
    edge.style.display=lines.style.display=age>=0 ? 'none' : '';
    letter.setAttribute('display',age>=0 ? 'inline' : 'none');
    const scale=fontScale*100/radius;
    letter.setAttribute('transform',`scale(${scale} ${-scale}) translate(${-box.x-box.width/2} ${-box.y-box.height/2})`);
    sparks.setAttribute('display',age>=0 && age<impactDuration ? 'inline' : 'none');
    if(age>=0 && age<impactDuration) {
      const t=age/impactDuration, reach=10+70*(1-(1-t)**2);
      Array.from(sparks.children).forEach((triangle,n)=>{
        triangle.setAttribute('transform',`translate(${(n?1:-1)*reach} ${box.height*scale/2+6+10*t}) scale(${1-t*t})`);
      });
    }
  });
}
let landedAt=0;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function finish(still = true, direct = false) {
  enter.hidden=true;
  enter.onclick=null;
  cancelAnimationFrame(frame);
  loader.hidden=true;
  lineStart = 0;
  draw(lineStart + endAfterCircle);
  hero.classList.add('is-complete');
  $('#stage').style.visibility='hidden';
  $('.flight-fallback').hidden=!!flight;
  if(!flight)hero.classList.add('neon');
  flight?.start(still,landedAt,direct);
}
function replay() {
  cancelAnimationFrame(frame);
  enter.hidden=true;
  enter.onclick=null;
  enter.classList.remove('is-pressed');
  flight?.stop();
  $('#stage').style.visibility='';
  $('.flight-fallback').hidden=true;
  hero.classList.remove('is-complete','neon');
  loader.hidden=false;
  showLoad(0);
  let trace=0,tailStart=null;
  lineStart = Infinity;
  draw(0);
  let nextLanding = 0;
  let start = performance.now();
  function tick(now) {
    const time = Math.max(0,now-start);
    if(lineStart===Infinity){
      const ready=settled===resources.length;
      const available=ready ? .95 : Math.min(.95,settled/resources.length);
      const dt=Math.min(80,Math.max(0,time-elapsed));
      elapsed=time;
      trace=reduced.matches ? available : Math.min(available,trace+dt/1000);
      if(ready && trace>=.95){
        tailStart ??= time;
        const t=reduced.matches ? 1 : Math.min(1,(time-tailStart)/1200);
        trace=t===1 ? 1 : .95+.05*t*(2-t);
      }
      showLoad(trace);
      if(trace===1){
        enter.hidden=false;
        enter.onclick=event=>{
          enterSound.currentTime=0;enterSound.play().catch(()=>{});
          prepareAudio();
          const face=enter.querySelector('.enter-face').getBoundingClientRect();
          const surface=enter.getBoundingClientRect();
          enter.style.setProperty('--hit-x',(event.detail ? event.clientX-surface.left : face.left-surface.left+face.width/2)+'px');
          enter.style.setProperty('--hit-y',(event.detail ? event.clientY-surface.top : face.top-surface.top+face.height/2)+'px');
          if(!reduced.matches)burst(hero,parseFloat(enter.style.getPropertyValue('--hit-x')),parseFloat(enter.style.getPropertyValue('--hit-y')),proof.motion);
          enter.classList.add('is-pressed');
          enter.onclick=null;
          if(reduced.matches) return finish();
          loader.hidden=true;
          lineStart=time;
          draw(time);
          start=performance.now()-time;
          frame=requestAnimationFrame(tick);
        };
        return;
      }
      frame=requestAnimationFrame(tick);
      return;
    }
    if(time-lineStart >= 520) enter.hidden=true;
    draw(time);
    while (nextLanding < glyphs.length && time >= lineStart + landing + nextLanding*stagger) {
      landedAt=now;
      nextLanding++;
      playSwitch(landingBuffer);
    }
    if (time >= lineStart + endAfterCircle) return finish(false);
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
}
new ResizeObserver(()=>draw(elapsed)).observe(hero);
reduced.addEventListener('change',()=>{if(reduced.matches) finish();});
$('.skip-intro').onclick=()=>{finish();$('.scroll-cue').focus({preventScroll:true});};
document.querySelectorAll('.replay,.text-replay').forEach(button=>button.onclick=()=>{
  window.scrollTo({top:0,behavior:'instant'}); replay();
});
$('#year').textContent=new Date().getFullYear();
if (preview && ['type','bg'].includes(query.get('edit'))) {
  Promise.allSettled(resources).then(()=>finish(reduced.matches,true));
} else if (location.hash === '#about') finish(); else replay();
