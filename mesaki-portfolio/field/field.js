import {projects} from '../pieces.js';
import {latchBuffer} from '../intro-switch.js';
const $=s=>document.querySelector(s);
const {body}=document, root=$('#space'),dialog=$('dialog'),reader=$('#reader');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const two=n=>String(n).padStart(2,'0');
const works=[1,0,2,3,5,6,4].map((id,i)=>{
  const [title,medium,,files]=projects[id];
  const label=['KAMIYAMA','FLEA','ANTARCTICA','WHO IS SOSUKE?','SHIHO','INTERVIEW','DRAWING'][i]
  const img=new Image();img.src='../assets/work/'+files[0]+'-sm.webp'
  return {title,medium,files,img,label}
})
const count=works.length,wrap=n=>(n%count+count)%count;
let loaded=0,ctx,clip,audio=false
function clickSound(){
 if(!audio||!ctx)return;
 const src=ctx.createBufferSource();src.buffer=clip;src.connect(ctx.destination);src.start()
}
$('#audio').onclick=e=>{
 audio=!audio
 if(audio&&window.AudioContext){
   ctx??=new AudioContext();ctx.resume().catch(()=>{});
   clip??=latchBuffer(ctx,{hz:2960,gain:.94,decay:190})
 }
 $('#audio i').textContent=audio?'on':'off';e.currentTarget.setAttribute('aria-pressed',audio);clickSound()
}
const screen=import('./screen.js').catch(()=>null)
for(const el of [document.querySelector('main'),document.querySelector('header')])el.inert=true;
await Promise.all(works.map(async w=>{
 try{await w.img.decode()}catch{w.img.src='../assets/work/'+w.files[0]+'.webp';await w.img.decode().catch(()=>{})}
 $('#load').textContent=String(Math.round(++loaded/count*100)).padStart(3,'0')+' / 100'
}))
let reel;
try{reel=(await screen)?.createScreen(root,works)}catch{}
if(!reel){
 root.replaceChildren()
 reel={resize(){},render(x){
 const img=works[wrap(Math.round(x))].img;img.className='fallback';if(root.firstChild!==img)root.replaceChildren(img)
 return [innerWidth*.5,innerHeight*.45]
 }}
}
const init=Math.max(0,works.findIndex(w=>w.files[0]===location.hash.slice(1)))
let pos=init,goal=init,speed=0,current=-1,hover=0,over=false,clock=0,last=0,frame=0,drag=null,block=false,mx=0,my=0,tx=0,ty=0;
const links=works.map(({title},i)=>{
 const b=document.createElement('button');b.innerHTML='<span>'+two(i+1)+'</span>'+title
 b.onclick=()=>select(i);$('#index').append(b);return b
})
function change(i){
 if(current===i)return;
 if(current!==-1&&!dialog.open)clickSound()
 current=i;
 links.forEach((b,n)=>b.setAttribute('aria-pressed',i===n));
 const w=works[i];$('#title').textContent=w.title;$('#no').textContent=two(i+1);$('#medium').textContent=w.medium
 $('#open').setAttribute('aria-label',w.title+'を開く')
 if(!reduce.matches)$('#title').animate([{clipPath:'inset(0 0 100% 0)',translate:'0 8px'},{clipPath:'inset(0)',translate:'0 0'}],{duration:390,easing:'cubic-bezier(.19,.9,.2,1)'})
}
let lastWidth,lastHeight;
function paint(){
 change(wrap(Math.round(pos)))
 const [w,h]=reel.render(pos,clock,mx,my,Math.tanh(speed*.14),hover,reduce.matches)
 if(lastWidth!==w||lastHeight!==h){
   lastWidth=w;lastHeight=h;
   body.style.setProperty('--width',w+'px');body.style.setProperty('--height',h+'px')
 }
}
function tick(now){
 frame=0;if(document.hidden||dialog.open)return
 const dt=Math.min(.06,Math.max(0,(now-last)/1000));last=now
 if(reduce.matches){pos=goal;speed=mx=my=clock=hover=0}
 else{
   clock+=dt;
   const alpha=1-Math.exp(-10*dt)
   mx+=(tx-mx)*alpha;my+=(ty-my)*alpha;hover+=(Number(over)-hover)*alpha
   // Exact critically damped response keeps velocity when a drag is interrupted.
   const omega=drag?29:10.8,offset=pos-goal,impulse=speed+omega*offset,k=Math.exp(-omega*dt)
   pos=goal+(offset+impulse*dt)*k;speed=(speed-omega*impulse*dt)*k;
   if(Math.abs(pos-goal)+Math.abs(speed)<.0001){pos=goal;speed=0}
 }
 paint()
 if(!reduce.matches)frame=requestAnimationFrame(tick)
}
function wake(){if(!frame)frame=requestAnimationFrame(tick)}
function select(i){
 const nearest=Math.round(goal)
 goal=nearest+wrap(i-nearest+3)-3;wake()
}
function step(n){goal=Math.round(goal)+n;wake()}
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1)
let wheel=0,prev=0,accepted=0;
addEventListener('wheel',e=>{
 if(dialog.open||e.ctrlKey||drag)return
 const t=performance.now()
 if(t-prev>170)wheel=0
 if(t-prev<110&&Math.abs(wheel)>=24&&Math.sign(e.deltaY)===Math.sign(wheel)){
   const notch=Math.abs(e.deltaY)>=80||e.deltaMode===1;
   if(t-accepted<(notch?80:310)||(!notch&&Math.abs(e.deltaY)<8)){prev=t;return}
 }
 if(Math.abs(wheel)>=24)wheel=0
 prev=t;wheel+=e.deltaY*(e.deltaMode?20:1)
 if(Math.abs(wheel)>=24){accepted=t;step(Math.sign(wheel))}
},{passive:true})
for(const target of [root,$('#open')]){
 target.onpointerdown=e=>{
   if(e.button||drag)return;
   block=false;drag={id:e.pointerId,start:e.clientY,origin:pos,at:e.timeStamp,last:e.clientY,v:0}
   target.setPointerCapture(e.pointerId)
 }
 target.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const delta=drag.start-e.clientY
    if(Math.abs(delta)<5&&!block)return
    block=true;
    const range=Math.max(130,innerHeight*.37)
    drag.v=.5*drag.v+.5*(drag.last-e.clientY)/Math.max(8,e.timeStamp-drag.at)
    drag.at=e.timeStamp;drag.last=e.clientY
    goal=drag.origin+delta/range;wake()
 }
 target.onlostpointercapture=target.onpointercancel=target.onpointerup=e=>{
   if(!drag||drag.id!==e.pointerId)return
   if(block)goal=Math.round(goal+(e.type==='pointerup'&&e.timeStamp-drag.at<95?Math.max(-.85,Math.min(.85,drag.v*.36)):0))
   drag=null;wake()
 }
}
addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse')return
 tx=2*e.clientX/innerWidth-1;ty=1-2*e.clientY/innerHeight
 if(over){
   const b=$('#open').getBoundingClientRect()
   $('#lens').style.transform='translate('+(e.clientX-b.x+12)+'px,'+(e.clientY-b.y+12)+'px)'
 }
})
$('#open').onpointerenter=()=>over=true;$('#open').onpointerleave=()=>over=false
function panel(name){
 const w=works[current]
 const project=name==='work'
 $('#type').textContent=project?two(current+1)+' / 07　'+w.medium:'Sosuke Mesaki'
 const title=project?w.title:name==='bio'?'Profile':'Contact'
 reader.innerHTML='<h2 id="heading">'+title+'</h2>'
 if(project){
   for(const [index,file] of w.files.entries()){
     const img=new Image();img.src='../assets/work/'+file+'.webp';img.alt=w.title+' '+(index+1);reader.append(img)
   }
   const b=document.createElement('button');b.textContent='Next　'+works[wrap(current+1)].title+' ↓'
   b.onclick=()=>{jump(current+1);panel('work')};reader.append(b)
 }else if(name==='bio'){
   reader.innerHTML+='<article><h3>目崎 奏介</h3><p>ポスターやロゴ、ドローイングを制作しています。神山温泉のポスターでは、湯口から流れるお湯の先に、神山の街並みを重ねました。</p><p>好きな音楽は90年代のロック。ベースを弾きます。</p><button>Who is Sosuke? ↗</button></article>'
   reader.querySelector('button').onclick=()=>{jump(3);panel('work')}
 }else reader.innerHTML+='<article><p>作品の感想や制作についてのご質問は、GitHub Issues で受け付けています。</p><p>投稿には GitHub アカウントが必要です。内容は一般に公開されます。個人の連絡先は記入しないでください。</p><a href="https://github.com/aeroplane-95912/homepage/issues/new" target="_blank" rel="noopener noreferrer">GitHub で投稿を作成 ↗</a></article>'
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0;$('#close').focus();clickSound()
}
function jump(i){pos=goal=wrap(i);speed=0;paint()}
$('#open').onclick=e=>{if(!block||!e.detail)panel('work')}
$('#view').onclick=()=>panel('work')
$('#bio').onclick=()=>panel('bio')
$('#mail').onclick=()=>panel('contact')
$('#close').onclick=()=>dialog.close()
dialog.onclose=()=>{jump(current);wake()}
addEventListener('keydown',e=>{
 if(dialog.open||e.altKey||e.metaKey||e.ctrlKey)return
 if(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.key)){
  e.preventDefault();step(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1)
 }else if(e.key==='Enter'&&e.target===body)panel('work')
})
addEventListener('resize',()=>{reel.resize();paint()})
document.addEventListener('visibilitychange',wake)
reduce.addEventListener('change',wake)
paint();wake()
for(const el of [document.querySelector('main'),document.querySelector('header')])el.inert=false
$('#curtain').classList.add('done')
