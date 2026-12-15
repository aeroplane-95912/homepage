import * as T from 'three';
import {createVortex} from './vortex.js?v=53';
import {presets,storeKey,favorites,suggestions,presetFor,shapes,textures,ranges,readVortex,writeVortex} from './vortex-presets.js?v=53';

const $=selector=>document.querySelector(selector);
const renderer=new T.WebGLRenderer({alpha:true,antialias:false});
renderer.autoClear=false;
const canvas=renderer.domElement;
document.body.append(canvas);
const vortex=createVortex();
const scene=new T.Scene(),camera=new T.Camera();
scene.add(new T.Mesh(new T.PlaneGeometry(2,2),vortex.material));
const dialog=$('dialog'),screen=$('#screen');
let stars=favorites();
const cards=[];
let selected,shown=[],clock=0,previous=performance.now(),dirty=true;
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;

function draw(now){
  requestAnimationFrame(draw);
  const elapsed=(now-previous)/1000;
  if(!dirty && (!playing || elapsed<(dialog.open?.014:.041)))return;
  if(playing)clock+=Math.min(elapsed,.1);
  previous=now;
  dirty=false;
  const w=dialog.open?screen.clientWidth:innerWidth;
  const h=dialog.open?screen.clientHeight:innerHeight;
  const ratio=dialog.open?Math.min(1.5,devicePixelRatio):Math.min(1,1500/w);
  if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
    renderer.setSize(w*ratio,h*ratio,false);
  }
  renderer.setScissorTest(false);
  renderer.clear();
  renderer.setScissorTest(true);
  function render(p,x,y,width,height){
    vortex.update(p,clock,width,height);
    renderer.setViewport(x,y,width,height);
    renderer.setScissor(x,y,width,height);
    renderer.render(scene,camera);
  }
  if(dialog.open)return render(selected,0,0,canvas.width,canvas.height);
  for(const card of shown){
    const r=card.preview.getBoundingClientRect();
    if(r.bottom<=0||r.top>=h)continue;
    render(card.p,Math.round(r.left*ratio),Math.round((h-r.bottom)*ratio),
      Math.round(r.width*ratio),Math.round(r.height*ratio));
  }
}
function filter(){
  shown=cards.filter(({p,el})=>{
    const group=$('#group').value;
    el.hidden=(group==='flat' && p.shape<10) || (group==='vortex' && p.shape>=10) ||
       (group==='extra' && !p.source) || ($('#shape').value && p.shape!==+$('#shape').value) ||
       ($('#texture').value && p.texture!==+$('#texture').value) ||
       ($('#favorites').ariaPressed==='true' && !stars.has(p.id));
    return !el.hidden;
  });
  $('output').textContent=shown.length+' / '+cards.length;
  $('#empty').hidden=shown.length>0;
  $('#empty').textContent=$('#group').value==='extra' && !stars.size?
    '一覧で☆を押すと、その配色を使った6案がここに並びます。':'条件に合う案がありません。絞り込みを変更してください。';
  $('#favorites').textContent='★ 候補 '+stars.size;
  dirty=true;
}
function mark(button,id){
  button.textContent=stars.has(id)?'★':'☆';
  button.ariaPressed=String(stars.has(id));
}
function pin(id){
  const before=cards.find(c=>c.p.id===id)?.el.getBoundingClientRect().top;
  if(stars.has(id))stars.delete(id);else stars.add(id);
  localStorage.setItem(storeKey,JSON.stringify([...stars]));
  rebuild();
  if(dialog.open)mark($('#pin'),id);
  else{
    const current=cards.find(c=>c.p.id===id && !c.el.hidden);
    if(current && before!=null)window.scrollBy(0,current.el.getBoundingClientRect().top-before);
  }
}
function sync(){
  const url=writeVortex(new URL(location.href),selected);
  history.replaceState(null,'',url);
  const test=writeVortex(new URL('./?preview=design&edit=bg',url),selected);
  $('#try').href=test;
  $('#copy').textContent='設定のURLをコピー';
  dirty=true;
}
function edit(p){
  selected=structuredClone(p);
  if(!dialog.open)dialog.showModal();
  screen.append(canvas);
  $('.viewer-head strong').textContent=p.id+'　'+p.name;
  mark($('#pin'),p.id);
  $('.palette').replaceChildren();
  p.colors.forEach((color,i)=>{
    const input=document.createElement('input');
    input.type='color';input.value='#'+color;
    input.ariaLabel=['影','顔料 A','顔料 B','反射色','地色'][i];
    input.oninput=()=>{selected.colors[i]=input.value.slice(1);sync()};
    $('.palette').append(input);
  });
  $('.choices').replaceChildren();
  for(const [key,label,items] of [['shape','形状',shapes],['texture','質感',textures]]){
    const field=document.createElement('label'),menu=document.createElement('select');
    items.forEach((title,i)=>menu.add(new Option(title,i)));
    menu.value=p[key];
    menu.onchange=()=>{selected[key]=+menu.value;edit(selected)};
    field.append(label,menu);$('.choices').append(field);
  }
  $('.sliders').replaceChildren();
  for(const [key,name,min,max,step,unit] of ranges){
    const field=document.createElement('label'),input=document.createElement('input');
    const label=document.createElement('span');
    const title=p.shape>=10?({speed:'流れる速さ',rotation:'揺らぎ',twist:'流れの角度',folds:'模様の数'}[key]||name):name;
    Object.assign(input,{type:'range',min,max,step,value:p[key]});
    label.textContent=title+' '+input.value+unit;
    input.oninput=()=>{
      selected[key]=input.valueAsNumber;
      label.textContent=title+' '+input.value+unit;
      sync();
    };
    field.append(label,input);$('.sliders').append(field);
  }
  sync();
}
function turn(step){
  const list=shown.some(c=>c.p.id===selected.id)?shown:cards;
  const index=list.findIndex(c=>c.p.id===selected.id);
  edit(list[index<0 ? (step>0?0:list.length-1) : (index+step+list.length)%list.length].p);
}
function makeCard(p){
  const el=document.createElement('article');
  el.innerHTML=`<button class="preview" aria-label="${p.id} ${p.name} を調整"></button>
    <div class="meta"><button class="name">${p.id}　${p.name}</button>
    <small>${shapes[p.shape]} / ${textures[p.texture]}</small>
    <button class="star" aria-label="${p.id}を候補に保存"></button></div>`;
  const preview=el.querySelector('.preview'),star=el.querySelector('.star');
  mark(star,p.id);
  preview.onclick=el.querySelector('.name').onclick=()=>edit(p);
  star.onclick=()=>pin(p.id);
  cards.push({el,p,preview,star});
  $('.collection').append(el);
}
function rebuild(){
  cards.length=0;
  $('.collection').replaceChildren();
  for(const p of [...presets.slice(100),...suggestions(stars),...presets.slice(0,100)])makeCard(p);
  filter();
}
$('#group').onchange=filter;
$('#more').onclick=()=>{
  $('#favorites').ariaPressed='false';
  $('#shape').value=$('#texture').value='';
  $('#group').value='extra';
  filter();window.scrollTo(0,0);
};
window.addEventListener('storage',e=>{if(e.key===storeKey){stars=favorites();rebuild();if(dialog.open)mark($('#pin'),selected.id);}});
for(const [selector,items] of [['#shape',shapes],['#texture',textures]]){
  items.forEach((name,i)=>$(selector).add(new Option(name,i)));
  $(selector).onchange=filter;
}
$('#favorites').onclick=()=>{
  $('#favorites').ariaPressed=String($('#favorites').ariaPressed!=='true');
  filter();
};
function playback(){
  $('#play').textContent=$('#pause').textContent=playing?'一時停止':'再生';
  dirty=true;
}
$('#play').onclick=$('#pause').onclick=()=>{playing=!playing;playback()};
$('#pin').onclick=()=>pin(selected.id);
$('#prev').onclick=()=>turn(-1);
$('#next').onclick=()=>turn(1);
$('#reset').onclick=()=>edit(presetFor(selected.id));
$('#back').onclick=()=>dialog.close();
$('#copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText(location.href);
    $('#copy').textContent='コピーしました';
  }catch{window.prompt('設定のURL',location.href)}
};
dialog.onkeydown=e=>{
  if(e.target.matches('input,select'))return;
  if(e.key==='ArrowLeft')turn(-1);
  if(e.key==='ArrowRight')turn(1);
};
dialog.onclose=()=>{
  document.body.append(canvas);
  history.replaceState(null,'',location.pathname);
  dirty=true;
};
for(const name of ['resize','scroll'])window.addEventListener(name,()=>{dirty=true},{passive:true});
const params=new URLSearchParams(location.search);
if(['extra','flat','vortex'].includes(params.get('group')))$('#group').value=params.get('group');
rebuild();
playback();
if(params.has('vortex'))edit(readVortex(params));
requestAnimationFrame(draw);
