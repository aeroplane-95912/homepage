import {createTrail,motions} from './trail-motion.js';
const families=[
 ['白の透過','薄氷 霞 乳白 磨りガラス 透明窓'],
 ['グラデーション','柔らかな中心 輪の光 片側の影 二重の暈 光の帯'],
 ['ファスナー','金属歯 斜め歯 太い樹脂歯 細かなコイル ダブルジップ'],
 ['破れた紙','薄紙 段ボール 毛羽立ち 斜裂き ギザギザ'],
 ['インク','墨のにじみ 油膜 墨溜まり うず潮 飛沫'],
 ['印刷','網点 縦線 横線 クロスハッチ 市松'],
 ['光学','プリズム シャッター スリット 同心円 放射線'],
 ['布地','経糸 緯糸 綾織 ほつれ 刺し子'],
 ['幾何','六角形 三角片 菱形 タイル 八角形'],
 ['切り込み','一本傷 二枚刃 爪跡 扇形 羽根']
];
const photo=new Image();photo.src='proofs/B03.webp';await photo.decode();
const filter=document.querySelector('select'),main=document.querySelector('main'),cards=[];
const tau=2*Math.PI;
function stamp(ctx,x,y,angle,f,k,alpha,seed){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=alpha;ctx.fillStyle='black';
 const rect=(a,b,w,h)=>ctx.fillRect(a,b,w,h);
 const oval=(a,b,w,h)=>{ctx.beginPath();ctx.ellipse(a,b,w,h,0,0,tau);ctx.fill()};
 const polygon=(n,r,noise=0)=>{ctx.beginPath();for(let i=0;i<n;i++){const a=i*tau/n,v=r*(1+noise*Math.sin(i*13.7+seed));ctx.lineTo(Math.cos(a)*v,Math.sin(a)*v)}ctx.closePath();ctx.fill()};
 if(f===0){ctx.globalAlpha*= [.08,.16,.29,.5,1][k];oval(0,0,12,24)}
 if(f===1){const g=k===2||k===4?ctx.createLinearGradient(0,-25,0,25):ctx.createRadialGradient(0,0,0,0,0,25);const stops=[[1,.65,0],[0,1,0],[0,.4,1],[1,.12,.8],[0,1,.1]][k];stops.forEach((v,i)=>g.addColorStop(i/2,'rgba(0,0,0,'+v+')'));ctx.fillStyle=g;oval(0,0,25,25)}
 if(f===2){rect(-5,-10,10,20);for(const sign of [-1,1]){ctx.save();ctx.scale(1,sign);ctx.rotate(k===1?.42:0);rect(-3,10, [4,4,7,2,3][k],8+k);if(k===4)rect(-2,21,4,4);ctx.restore()}}
 if(f===3){ctx.scale(.55+k*.04,1);ctx.rotate(k===3?.65:0);polygon([17,9,41,12,7][k],21,.2+k*.04)}
 if(f===4){for(let j=0;j<7;j++){const a=j*2.4+seed*.15;const r=3+j*(1.6+k*.4);oval(Math.cos(a)*r,Math.sin(a)*r,8-k,5+k%2)}}
 if(f===5||f===7){ctx.rotate(f===7?.48:0);for(let j=-3;j<=3;j++){if(k===0&&f===5)oval(0,j*6,2,2);else if(k===4)rect((j%2)*3,j*6,4,4);else if(k===0||k===1&&f===5)rect(j*3,-20,1.6,40);else {rect(-5,j*6,10+(k===3?j:0),2);if(k>=2)rect(j*3,-18,1,36)}}}
 if(f===6){if(k===0)polygon(3,22);else if(k===3){ctx.strokeStyle='black';for(let r=5;r<24;r+=7){ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke()}}else for(let j=-3;j<=3;j++){ctx.save();ctx.rotate(k===4?j*.43:k===1?.8:0);rect(j*3,-20,2,40);ctx.restore()}}
 if(f===8){ctx.rotate(k===3?Math.PI/4:0);polygon([6,3,4,4,8][k],18)}
 if(f===9){for(let j=0;j<=k;j++){ctx.save();ctx.rotate(k>=3?(j-k/2)*.23:0);oval(0,(j-k/2)*6,13,1.5+j*.3);ctx.restore()}}
 ctx.restore()
}
function draw(card,points,now){
 const {ctx,f,k}=card;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,360,170);
 points.forEach(([x,y,a,t],i)=>stamp(ctx,x,y,a,f,k,Math.min(1,Math.max(0,(t+800-now)/260)),i));
 ctx.globalCompositeOperation='source-in';const h=360*photo.height/photo.width;ctx.drawImage(photo,0,(170-h)/2,360,h)
}
function demo(i){return [35+i*5,88+24*Math.sin(i*.09),.42*Math.cos(i*.09),0]}
families.forEach(([family,names],f)=>{filter.add(new Option(family));names.split(' ').forEach((name,k)=>{
 const id='C'+String(f*5+k+1).padStart(2,'0'),el=document.createElement('article');el.id=id;
 el.innerHTML='<canvas width="360" height="170"></canvas><h2><a href="#'+id+'">'+id+' · '+name+'</a></h2>';main.append(el);
 const canvas=el.firstChild,card={el,ctx:canvas.getContext('2d'),f,k,points:[]};cards.push(card);
 draw(card,Array.from({length:58},(_,i)=>demo(i)),0);
 canvas.onpointerenter=()=>card.last=null;
 canvas.onpointermove=e=>{const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*360/b.width,y=(e.clientY-b.top)*170/b.height,t=performance.now(),[px,py]=card.last||[x,y],dx=x-px,dy=y-py,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/5));for(let j=1;j<=n;j++)card.points.push([px+dx*j/n,py+dy*j/n,Math.atan2(dy,dx),t]);card.last=[x,y];animate()};
 })});
let frame=0,start=null;
function animate(){if(!frame)frame=requestAnimationFrame(t=>{frame=0;let busy=false;for(const card of cards){if(card.el.hidden)continue;if(start!==null){const n=Math.min(58,Math.floor((t-start)/14));draw(card,Array.from({length:n},(_,i)=>{const p=demo(i);p[3]=start+i*14;return p}),t)}else if(card.points.length){card.points=card.points.filter(p=>p[3]+800>t);draw(card,card.points,t);busy||=!!card.points.length}}if(start!==null&&t-start>1650)start=null;if(start!==null||busy)animate()})}
filter.onchange=()=>cards.forEach(c=>c.el.hidden=filter.selectedIndex!==0&&filter.selectedIndex!==c.f+1);
const studies=[];
function play(study){
  const {trail,id}=study;
  trail.reset();
  cancelAnimationFrame(study.frame);
  const start=performance.now();
  let index=0;
  function render(now){
    while(index<92 && index*10<=now-start){
      const t=index/91;
      trail.add(40+640*t,168+67*Math.sin(t*6.4),start+index*10,50);
      index++;
    }
    if(trail.draw(id,now,50,800) || index<92)study.frame=requestAnimationFrame(render);
  }
  render(start);
}
for(const [id,title,detail] of motions){
  const card=document.createElement('article');
  card.id=id;
  card.innerHTML=`<canvas width="720" height="340"></canvas>
    <h2><a href="#${id}">${id} · ${title}</a><button>再生 ↻</button></h2>
    <p>${detail}</p><a href="./?preview=design&trail=${id}">3D文字と試す ↗</a>`;
  document.querySelector('#studies').append(card);
  const canvas=card.querySelector('canvas');
  const trail=createTrail(canvas,photo);
  const study={trail,id};
  studies.push(study);
  card.querySelector('button').onclick=()=>play(study);
  function follow(now){
    if(trail.draw(id,now,50,800)) study.frame=requestAnimationFrame(follow);
  }
  canvas.onpointerenter=()=>{cancelAnimationFrame(study.frame);trail.reset()};
  canvas.onpointerleave=()=>trail.leave();
  canvas.onpointermove=e=>{
    const rect=canvas.getBoundingClientRect();
    trail.add((e.clientX-rect.left)*720/rect.width,(e.clientY-rect.top)*340/rect.height,performance.now(),50);
    cancelAnimationFrame(study.frame);
    study.frame=requestAnimationFrame(follow);
  };
  for(let i=0;i<92;i++)trail.add(40+640*i/91,168+67*Math.sin(i/91*6.4),i*7,50);
  trail.draw(id,650,50,800);
}
document.querySelector('#replay').onclick=()=>{
  start=performance.now();
  animate();
  studies.forEach(play);
};
filter.addEventListener('change',()=>{document.querySelector('#moving').hidden=filter.selectedIndex!==0});

if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
