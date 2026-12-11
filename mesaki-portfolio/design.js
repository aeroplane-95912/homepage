import {lights,fluids} from './studio-options.js';
import {backgrounds,sounds,motions,selection,landingClip,burst} from './proof-presets.js?v=39';
const $=s=>document.querySelector(s);
const lists={bg:backgrounds,sound:sounds,motion:motions,light:lights,fluid:fluids};
const names={bg:'背景',sound:'着地音',motion:'クリック',light:'照明',fluid:'液体'};
const key='mesaki.design.v1';
let stored={};
try{stored=JSON.parse(localStorage.getItem(key))||{}}catch{}
const query=new URLSearchParams(location.search);
const picks=selection(Object.keys(lists).some(k=>query.has(k))?query:new URLSearchParams(stored.ids));
$('#memo').value=stored.memo||'';
let tab=query.get('tab') in lists?query.get('tab'):'bg',audio,playing;
const ids=()=>Object.fromEntries(Object.entries(picks).map(([k,v])=>[k,v.id]));
function save(){try{localStorage.setItem(key,JSON.stringify({ids:ids(),memo:$('#memo').value}))}catch{}}
function update(){
  const params=new URLSearchParams(ids());
  history.replaceState(null,'','?'+params+'&tab='+tab);
  $('#try').href='./?preview=design&'+params;
  $('#large').src=picks.bg.image;
  $('#caption').textContent=picks.bg.id+'　'+picks.bg.name+'　'+picks.bg.detail;
  $('#choices').innerHTML=Object.entries(picks).map(([k,v])=>'<div><dt>'+names[k]+'</dt><dd>'+v.id+' · '+v.name+'</dd></div>').join('');
  $('#status').textContent='';save();
}
async function listen(item){
  audio||=new AudioContext();await audio.resume();
  playing?.stop();playing=audio.createBufferSource();playing.buffer=landingClip(audio,item);playing.connect(audio.destination);playing.start();
}
function waveform(spec){
  const clip=landingClip(new OfflineAudioContext(1,2880,48000),spec).getChannelData(0);
  const bars=Array.from({length:60},(_,i)=>{
    const h=Math.max(.6,Math.max(...clip.slice(i*48,i*48+48).map(Math.abs))*65);
    return '<path d="M'+(18+i*3)+' '+(40-h)+'v'+(2*h)+'"/>';
  });
  return '<svg aria-hidden="true" viewBox="0 0 216 80" fill="none" stroke="#236345" stroke-width="1.7">'+bars.join('')+'</svg>';
}
function render(){
  $('#hint').textContent={light:'照明を選び「オープニングで試す」を押すと、立体上で照明を切り替えられます。',fluid:'試したい対象を選び、オープニングでカーソルを動かしてください。',bg:'画像を選ぶと、上のプレビューで質感と色を確認できます。',sound:'候補を押すと着地音を1回試聴できます。倍率は現在の公開版を基準にしています。',motion:'候補を押すと、その位置から緑の輪と粒が弾けます。M01が録画に合わせた案です。'}[tab];
  for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(b.dataset.key===tab));
  const grid=$('#grid');grid.replaceChildren();
  for(const item of lists[tab]){
    const b=document.createElement('button');b.className='card';b.setAttribute('aria-pressed',String(item===picks[tab]));
    const media=tab==='light'?'<span class="metal-swatch" style="--w:'+item.powers[0]/12+';--g:'+item.powers[1]/12+';--p:'+item.powers[2]/12+';--angle:'+item.rotation+'rad"></span>':tab==='fluid'?item.name:tab==='bg'?'<img loading="lazy" src="'+item.thumb+'" alt="">':tab==='sound'?waveform(item):'<span class="cross"></span>';
    b.innerHTML='<span class="media">'+media+'</span><footer><span class="id">'+item.id+'</span><strong>'+item.name+'</strong><span class="detail">'+item.detail+'</span></footer><span class="mark">選択中</span>';
    b.onclick=e=>{
      picks[tab]=item;update();
      for(const card of grid.children)card.setAttribute('aria-pressed',String(card===b));
      if(tab==='sound')listen(item).catch(()=>$('#status').textContent='音声を再生できませんでした。');
      if(tab==='motion'){
        const box=b.getBoundingClientRect();
        burst(b,e.detail?e.clientX-box.left:box.width/2,e.detail?e.clientY-box.top:box.height/3,item);
      }
    };
    grid.append(b);
  }
}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>{tab=b.dataset.key;render()};
$('#memo').oninput=save;
$('#copy').onclick=async()=>{
  const text=Object.values(ids()).join(' / ')+'\n'+$('#memo').value.trim()+'\n'+location.href;
  try{await navigator.clipboard.writeText(text);$('#status').textContent='番号・メモ・比較用リンクをコピーしました。'}
  catch{window.prompt('選択とメモをコピー',text)}
};
update();render();
