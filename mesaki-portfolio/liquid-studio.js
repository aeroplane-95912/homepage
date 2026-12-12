import * as T from 'three';
import {createInk, families, liquids} from './liquid.js';

const select=document.querySelector('select');
const saved=document.querySelector('#saved');
const grid=document.querySelector('.grid');
const key='mesaki.liquid.favorites';
const favorites=new Set(JSON.parse(localStorage.getItem(key)||'[]'));
const width=720, height=380;
const cards=[];
for(const name of families)select.add(new Option(name,name));

// Share a single WebGL context. Each study keeps its own pointer history.
const renderer=new T.WebGLRenderer({alpha:true});
renderer.setClearColor(0,0);
renderer.setSize(width,height,false);
const scene=new T.Scene();
const plane=new T.Mesh(new T.PlaneGeometry(2,2));
const camera=new T.Camera();
scene.add(plane);
const visible=new Set();
const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(isIntersecting)visible.add(target);
    else visible.delete(target);
  }
});

function paint(card,now){
  const {ctx,id,ink}=card;
  ctx.clearRect(0,0,width,height);
  if(!ink.update(id,now,width,height,.174,920))return false;
  plane.material=ink.material;
  renderer.render(scene,camera);
  ctx.drawImage(renderer.domElement,0,0);
  return true;
}
function trace(ink,i,start){
  const u=i/65;
  ink.add(.14+.72*u,.50+.17*Math.sin(6.28*u-.75),start+i*14);
}
function poster(card){
  card.ink.reset();
  for(let i=0;i<=65;i++)trace(card.ink,i,0);
  paint(card,914);
  card.ink.reset();
}
function replay(card){
  cancelAnimationFrame(card.frame);
  clearTimeout(card.pause);
  card.ink.reset();
  let i=0;
  const start=performance.now();
  function next(now){
    while(i<=65 && i*14<=now-start)trace(card.ink,i++,start);
    if(paint(card,now) || i<=65)card.frame=requestAnimationFrame(next);
    else card.pause=setTimeout(()=>poster(card),350);
  }
  next(start);
}
function filter(){
  let count=0;
  for(const card of cards){
    card.el.hidden=Boolean((select.value && card.family!==select.value) ||
      (saved.ariaPressed==='true' && !favorites.has(card.id)));
    if(!card.el.hidden)count++;
  }
  document.querySelector('output').textContent=count+' / '+cards.length;
  document.querySelector('#empty').hidden=count!==0;
  saved.textContent='★ 候補 '+favorites.size;
}
for(const [id,name,family] of liquids){
  const el=document.createElement('article');
  el.id=id;
  el.innerHTML=`<canvas width="${width}" height="${height}" aria-label="${name}"></canvas>
    <div class="info">
      <a href="#${id}">${id}　${name}</a>
      <button class="replay" aria-label="${name}を再生">↻</button>
      <button class="save" aria-label="${name}を候補に保存">☆</button>
      <a href="./?preview=design&trail=${id}">3Dで試す ↗</a>
    </div>`;
  grid.append(el);
  const canvas=el.querySelector('canvas');
  const card={id,family,el,ctx:canvas.getContext('2d'),ink:createInk()};
  cards.push(card);
  observer.observe(el);
  const star=el.querySelector('.save');
  function syncStar(){
    star.ariaPressed=String(favorites.has(id));
    star.textContent=favorites.has(id)?'★':'☆';
  }
  syncStar();
  star.onclick=()=>{
    if(favorites.has(id))favorites.delete(id);
    else favorites.add(id);
    localStorage.setItem(key,JSON.stringify([...favorites]));
    syncStar();
    filter();
  };
  el.querySelector('.replay').onclick=()=>replay(card);
  function follow(now){
    if(paint(card,now))card.frame=requestAnimationFrame(follow);
  }
  function move(event){
    cancelAnimationFrame(card.frame);
    clearTimeout(card.pause);
    const box=canvas.getBoundingClientRect();
    const now=performance.now();
    card.ink.add((event.clientX-box.left)/box.width,1-(event.clientY-box.top)/box.height,now);
    follow(now);
  }
  canvas.onpointermove=move;
  canvas.onpointerdown=move;
  canvas.onpointerleave=()=>{
    card.ink.leave();
    card.pause=setTimeout(()=>poster(card),1300);
  };
}
select.onchange=filter;
saved.onclick=()=>{
  saved.ariaPressed=String(saved.ariaPressed!=='true');
  filter();
};
document.querySelector('#play').onclick=()=>{
  for(const card of cards)if(visible.has(card.el)&&!card.el.hidden)replay(card);
};
filter();
document.getElementById(location.hash.slice(1))?.scrollIntoView();
let index=0;
function previewBatch(){
  for(let j=0;j<4 && index<cards.length;j++) {
    const card=cards[index++];
    if(!card.frame)poster(card);
  }
  if(index<cards.length)requestAnimationFrame(previewBatch);
}
previewBatch();
