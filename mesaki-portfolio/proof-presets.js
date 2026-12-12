import {lights,fluids} from './studio-options.js';
const padded=(prefix,index)=>prefix+String(index+1).padStart(2,'0');
const treatments=['顔料のコントラスト','深緑と砂色','紫と珊瑚','銀塩モノクロ','色面の分割','筆跡の浮き彫り','網点印刷','色版のずれ','粗い階調とディザ','夢の光暈','オーロラの反射','走査線モニター','発光する輪郭','断片のモザイク'];
export const backgrounds=treatments.flatMap((name,i)=>[40,72,100].map((strength,j)=>{
  const id=padded('B',i*3+j);
  return {id,name,detail:'効果 '+strength+'%',image:'proofs/'+id+'.webp',thumb:'proofs/'+id+'-sm.webp'};
}));
export const sounds=[['元の着地音',1740,.016,270],['低い接点',820,.019,205],['金属の留め金',3150,.012,325],['短いラッチ',2180,.008,480]].flatMap(([name,hz,gap,decay],i)=>
  [1.5,2,2.5].map((gain,j)=>({id:padded('S',i*3+j),name,detail:'音量 ×'+gain,hz,gap,decay,gain})));
export const motions=[['基準の広がり',62],['小さな広がり',43],['広い広がり',82],['大きな広がり',104]].flatMap(([name,radius],i)=>
  [740,530,960].map((ms,j)=>({id:padded('M',i*3+j),name,detail:radius+'px · '+ms+'ms',radius,ms})));
export function selection(params){
  const pick=(key,items,initial)=>items.find(item=>item.id===params.get(key))||items[initial];
  return {bg:pick('bg',backgrounds,2),sound:pick('sound',sounds,2),motion:pick('motion',motions,9),light:pick('light',lights,10),fluid:pick('fluid',fluids,0)};
}
export function landingClip(context,spec){
  const clip=context.createBuffer(1,Math.ceil(context.sampleRate*.06),context.sampleRate);
  const samples=clip.getChannelData(0);
  let previous=0,seed=27529;
  for(let i=0;i<samples.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const n=seed/2147483648-1,t=i/context.sampleRate;
    const env=Math.exp(-t*620)+(t >= spec.gap ? .8*Math.exp(-(t-spec.gap)*spec.decay) : 0);
    samples[i]=spec.gain*env*(.12*(n-previous)+.09*Math.sin(2*Math.PI*spec.hz*t));
    previous=n;
  }
  return clip;
}
export function burst(host,x,y,spec){
  host.querySelector('.proof-burst')?.remove();
  const layer=document.createElement('span');layer.className='proof-burst';
  Object.assign(layer.style,{position:'absolute',pointerEvents:'none',left:x+'px',top:y+'px',zIndex:'11',color:'#139447'});
  host.append(layer);
  const draw=(tag,style,frames,delay=0)=>{
    const part=document.createElement(tag);
    Object.assign(part.style,{position:'absolute',borderRadius:'100%',...style});
    layer.append(part);
    part.animate(frames,{duration:spec.ms-delay,delay,easing:'cubic-bezier(.12,.68,.26,1)',fill:'both'});
  };
  for(const [radius,delay] of [[spec.radius,0],[spec.radius*.84,32]]){
    draw('i',{width:2*radius+'px',height:2*radius+'px',left:-radius+'px',top:-radius+'px',border:'1px solid currentColor'},
      [{transform:'scale(.07)',opacity:.95},{opacity:.48,offset:.45},{transform:'scale(1)',opacity:0}],delay);
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,r=spec.radius*.83;
    draw('i',{width:'3px',height:'3px',left:'-1.5px',top:'-1.5px',background:'currentColor'},
      [{transform:'translate(0,0) scale(.6)',opacity:1},{opacity:.9,offset:.55},
       {transform:'translate('+Math.cos(a)*r+'px,'+Math.sin(a)*r+'px) scale(.45)',opacity:0}]);
  }
  setTimeout(()=>layer.remove(),spec.ms+40);
}
