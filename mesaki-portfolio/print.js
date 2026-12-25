import {projects} from './pieces.js';
import './edition.js';
const $=s=>document.querySelector(s);
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const two=n=>String(n).padStart(2,'0');
const proof=$('.proof');
function swipe(surface,move){
  let from=null,dragged=false;
  surface.ondragstart=()=>false;
  surface.addEventListener('pointerdown',e=>{
    if(e.button||surface.closest('.zoom'))return;
    dragged=false;from=e.clientX;
    surface.setPointerCapture(e.pointerId)
  })
  surface.addEventListener('pointercancel',()=>from=null);
  surface.addEventListener('pointerup',e=>{
    if(from!==null&&Math.abs(e.clientX-from)>32){
      dragged=true;move(Math.sign(from-e.clientX))
    }
    from=null
  })
  surface.addEventListener('click',e=>{if(dragged&&e.detail){e.preventDefault();e.stopImmediatePropagation()}dragged=false},true)
}
if(proof){
 const order=[1,0,2,3,4,5,6].map(i=>projects[i]);
 let n=0;
 const tile=$('.sample'),image=tile.querySelector('img');
 function next(step){
   n=(n+step+order.length)%order.length;
   const [title,,, [id]]=order[n];
   image.alt=title;image.src='assets/work/'+id+'-sm.webp';
   tile.href='work.html#'+id;
   $('.proof strong').textContent=title;
   $('.proof output').textContent=two(n+1)+' / '+two(order.length);
   if(!reduce.matches)image.animate([{clipPath:step>0?'inset(0 100% 0 0)':'inset(0 0 0 100%)',scale:1.14},{clipPath:'inset(0)',scale:1}],{duration:460,easing:'cubic-bezier(.16,.8,.22,1)'})
 }
 proof.querySelectorAll('button').forEach((el,i)=>el.onclick=()=>next(i?1:-1));
 swipe(tile,next);
 $('.ledger').innerHTML=order.map(([title,type,,[id]],i)=>`<a class="entry" href="work.html#${id}"><small>${two(i+1)}</small><img loading="lazy" src="assets/work/${id}-sm.webp" alt="">${title}<small>${type.toUpperCase()}</small><span>↗</span></a>`).join('')
}
if($('#large'))swipe($('#large'),step=>$(step>0?'#next':'#prev').click())
if(matchMedia('(hover:hover)').matches&&!reduce.matches){
 const cursor=document.createElement('div');cursor.hidden=true;cursor.className='mouse';cursor.ariaHidden='true';reduce.addEventListener('change',()=>cursor.hidden=true);document.body.append(cursor)
 let frame,x=0,y=0,tx=0,ty=0
 function follow(){
   x+=(tx-x)*.34;y+=(ty-y)*.34;
   cursor.style.transform='translate3d('+x+'px,'+y+'px,0)';
   frame=Math.hypot(tx-x,ty-y)>.2?requestAnimationFrame(follow):0
 }
 document.addEventListener('pointermove',e=>{
   if(e.pointerType!=='mouse'||reduce.matches){cursor.hidden=true;return}
   tx=e.clientX;ty=e.clientY;
   const drag=e.target.closest('.sample,.viewer:not(.zoom) img');
   cursor.textContent=drag?'DRAG':'';
   cursor.hidden=!drag&&!e.target.closest('.entry,.menu a,.filters button');
   if(cursor.hidden){x=tx;y=ty}else if(!frame)follow();
 })
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget)cursor.hidden=true})
 document.querySelectorAll('.line button,.replay svg,.action span').forEach(b=>{
   b.onpointermove=e=>{if(reduce.matches)return;const r=b.getBoundingClientRect();b.style.translate=(e.clientX-r.left-r.width/2)*.24+'px '+(e.clientY-r.top-r.height/2)*.24+'px'}
   b.onpointerleave=()=>b.style.translate=''
 })
}
document.addEventListener('click',e=>{
 const link=e.target.closest('a[href]')
 if(!link||link.target||link.origin!==location.origin||link.pathname===location.pathname||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||reduce.matches)return
 e.preventDefault()
 if($('.turn'))return
 const sheet=document.createElement('div')
 sheet.className='turn'
 document.body.append(sheet)
 setTimeout(()=>{location.assign(link.href);setTimeout(()=>sheet.remove(),900)},250)
})
window.addEventListener('pageshow',()=>$('.turn')?.remove())
