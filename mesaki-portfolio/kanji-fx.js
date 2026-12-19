import {sugars} from './sugar.js?v=67';
import {createCut,firstCut,lastCut,shapes,palettes,cutId,cutParts,responses} from './kanji-cut.js?v=67';
import * as T from 'three';

const textures='発光ピクセル 水玉 印刷網点 縦の雨 稲妻 大理石 蜂の巣 砂鉄 光ファイバー 黒い格子'.split(' ');
const motions='残光 波紋 双子星 渦巻き 横ずれ 結晶 放射線 溶岩 万華鏡 彗星'.split(' ');
const inks=['ff165c','26e5ff','bbff00','ff5900','953aff','00ffac','ffe844','e2d5ff','ff58f1','4880ff'];
const code=i=>'K'+String(i).padStart(3,'0');
const url=new URL(location.href);
const id=Number(url.searchParams.get('fx')?.replace(/^K/,''));
const shaderCode=`
uniform vec4 kTrail[10];
uniform vec2 kSize;
uniform vec3 kColor;
uniform float kMode,kClock,kGrain;
float kHash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 kanjiLight(vec3 base){
  if(kMode<0.||kTrail[0].w<=0.)return base;
  float kind=mod(kMode,10.),mode=floor(kMode/10.);
  vec2 xy=gl_FragCoord.xy/kSize;
  float unit=min(kSize.x,kSize.y)*(.096+.012*mod(kMode,4.));
  vec2 p=(xy-kTrail[0].xy)*kSize/unit;
  float age=0.,score=10.;
  for(int i=0;i<10;i++){
    vec2 q=(xy-kTrail[i].xy)*kSize/unit;
    float d=length(q)+kTrail[i].z*.73;
    if(kTrail[i].w>0.&&d<score){p=q;age=kTrail[i].z;score=d;}
  }
  if(score>2.1)return base;
  float t=kClock*3.,r=length(p),a=atan(p.y,p.x+.00001);
  float d=r+.56*age;
  vec2 uv=p;
  if(mode==1.){d=abs(r-fract(age+t*.28)*1.3)*3.+age*.35;uv=vec2(r,a);}
  if(mode==2.)d=length(vec2(abs(p.x)-.49,p.y+.24*sin(5.*p.x+t)))*1.75+age;
  if(mode==3.){float b=a+5.*r-t;uv=vec2(cos(b),sin(b))*r;d+=.36*sin(3.*b);}
  if(mode==4.){uv.x+=.85*(kHash(vec2(floor(p.y*19.),floor(t*7.)))-.5);d=length(uv*vec2(.72,1.7))+age;}
  if(mode==5.){uv=abs(p);d=max(uv.x,uv.y)+.4*min(uv.x,uv.y)+.34*sin(16.*r-t)+age;}
  if(mode==6.){uv=vec2(a*2.,r-t);d+=.52*cos(a*23.+r*3.+t);}
  if(mode==7.){uv+=.24*sin(8.*p.yx+t+sin(p*4.));d=length(uv)+.23*cos(13.*uv.x-t)+age*.5;}
  if(mode==8.){float b=abs(mod(a+t*.3,1.0472)-.5236);uv=vec2(cos(b),sin(b))*r;d+=.5*cos(b*11.+r*7.);}
  if(mode==9.){uv=vec2(p.x*2.,p.y*.65);d=length(uv)+.34*p.y+age+.24*sin(40.*p.x+t);}
  vec2 g=uv*kGrain;
  vec2 c=fract(g)-.5;
  float h=kHash(floor(g)),pattern=1.;
  if(kind==0.){d+=.23*(h-.5);pattern=.38+.62*step(.25,h)*step(abs(c.y),.38);}
  if(kind==1.)pattern=1.-smoothstep(.31,.38,length(c));
  if(kind==2.)pattern=step(length(c),.15+.33*sin(6.*r-t));
  if(kind==3.)pattern=step(.47,fract(g.y*.21+t+kHash(vec2(floor(g.x),0.))))*step(abs(c.x),.28);
  if(kind==4.)pattern=exp(-8.*abs(sin(uv.x*10.+sin(uv.y*15.+t)+.25*h)));
  if(kind==5.)pattern=.5+.5*sin(12.*g.x/kGrain+sin(8.*uv.y+t)*4.+sin(14.*uv.x+t));
  if(kind==6.){
    vec2 cell=vec2(1.,1.732);
    vec2 b=mod(g,cell)-cell*.5,f=mod(g+cell*.5,cell)-cell*.5;
    vec2 v=abs(dot(b,b)<dot(f,f)?b:f);
    pattern=smoothstep(.36,.47,max(v.x,dot(v,vec2(.5,.866))));
  }
  if(kind==7.)pattern=step(.55,kHash(floor(g*3.)+floor(t*4.)));
  if(kind==8.)pattern=pow(.5+.5*cos(g.y*4.+5.*sin(6.*uv.x-t)),6.);
  if(kind==9.)pattern=step(.32,max(abs(c.x),abs(c.y)));
  float mask=1.-smoothstep(.18,1.14,d);
  vec3 tint=kColor;
  if(mod(mode+kind,3.)==2.)tint=mix(tint,tint.zxy,.5+.5*cos(t-6.*r));
  float core=1.-smoothstep(.19,.54,d+.13*h);
  vec3 light=mix(tint,vec3(1.),core*(kind==0.?1.:pattern));
  return mix(base,light,clamp(mask*(.24+pattern*1.12)+core*(kind==0.?.9:.0),0.,1.)*(1.-smoothstep(.28,1.,age)));
}\n`;

export function createKanjiFX(hero){
  const cut=createCut();
  let current=0,auto=false,last=-Infinity;
  const motionCode=i=>'D'+String(i).padStart(2,'0');
  const sugarCode=i=>'G'+String(i).padStart(2,'0');
  // Keep saved URLs which specified an FX but no sugar variant on G00.
  const sugarParam=url.searchParams.get('sugar')??(Number.isNaN(id)?'G02':'G00');
  let sugar=Math.max(0,sugars.findIndex((_,i)=>sugarCode(i)===sugarParam));
  const wakeParam=url.searchParams.get('wake')??'D00';
  let response=Math.max(0,responses.findIndex((_,i)=>motionCode(i)===wakeParam));
  cut.setResponse(response);
  const history=Array.from({length:10},()=>new T.Vector4(0,0,1,0));
  const uniforms={kTrail:{value:history},kSize:{value:new T.Vector2()},kClock:{value:0},
    kMode:{value:0},kGrain:{value:14},kColor:{value:new T.Color()}};
  const path=[];
  function move(point,now=performance.now()){
    if(current>=firstCut)return cut.move(point,now);
    if(now-last<17)path.shift();
    path.unshift({x:point.x,y:point.y,now});
    path.length=Math.min(10,path.length);last=now;
  }
  function choose(n){
    cut.reset();path.length=0;
    current=n;
    uniforms.kMode.value=n-1;
    if(n>=firstCut){cut.select(n,sugar);uniforms.kMode.value=-1;return;}
    if(!n)return;
    const m=Math.floor((n-1)/10),k=(n-1)%10;
    uniforms.kGrain.value=[15,6,10,21,8,4,12,25,5,9][(m+3*k)%10];
    uniforms.kColor.value.set('#'+inks[(m*3+k)%10]).convertLinearToSRGB();
  }
  choose(Number.isInteger(id)&&id>=0&&id<=lastCut?id:287);
  if(url.searchParams.get('edit')==='fx'){
    const panel=document.createElement('div');
    panel.className='studio-controls fx-panel';
    panel.innerHTML='<div class="type-tools"><button>←</button><select aria-label="漢字の効果"></select><button>→</button><button aria-pressed="false">自動デモ</button><button>URLコピー</button></div>';
    const menu=panel.querySelector('select');
    const group=document.createElement('optgroup');group.label='空洞の形';
    shapes.forEach(([name],i)=>group.append(new Option(name,'shape'+i)));
    menu.append(group);
    menu.add(new Option('効果なし','0'));
    motions.forEach((motion,j)=>{
      const group=document.createElement('optgroup');group.label=motion;
      textures.forEach((name,i)=>{
        const n=j*10+i+1;
        group.append(new Option(code(n)+' '+motion+'・'+name,n));
      });
      menu.append(group);
    });
    const [prev,next,demo,copy]=panel.querySelectorAll('button');
    const swatches=document.createElement('div'),label=document.createElement('output');
    swatches.className='fx-colors';
    const wake=document.createElement('select');
    wake.ariaLabel='触れた周辺の動き';
    responses.forEach((name,i)=>wake.add(new Option(motionCode(i)+' '+name,i)));
    wake.value=response;
    wake.onchange=()=>{
      response=Number(wake.value);
      cut.setResponse(response);
      updateUrl();
    };
    const row=document.createElement('div');
    row.className='fx-response';row.append(wake,label);
    panel.append(row);
    const recipes=document.createElement('div');
    recipes.className='fx-recipes';
    recipes.innerHTML='<button aria-label="前の角砂糖">‹</button><select aria-label="角砂糖の派生案"></select><button aria-label="次の角砂糖">›</button>';
    const recipe=recipes.querySelector('select');
    sugars.forEach(([name],i)=>recipe.add(new Option(sugarCode(i)+' '+name,i)));
    function setSugar(i){
      sugar=i;
      change(cutId(3,sugars[i][1]));
    }
    recipe.onchange=()=>setSugar(Number(recipe.value));
    recipes.firstChild.onclick=()=>setSugar((sugar+sugars.length-1)%sugars.length);
    recipes.lastChild.onclick=()=>setSugar((sugar+1)%sugars.length);
    panel.append(recipes);
    const chips=palettes.map(([name,outer,inner],i)=>{
      const button=document.createElement('button');
      button.title=name;button.ariaLabel=name;
      button.style.background='linear-gradient(135deg,#'+outer+',#'+inner+')';
      button.onclick=()=>change(cutId(cutParts(current).shape,i));
      swatches.append(button);
      return button;
    });
    panel.append(swatches);
    function colorIndex(){return cutParts(current).color;}
    function reflect(){
      recipes.hidden=current<firstCut||cutParts(current).shape!==3;
      recipe.value=sugar;
      row.hidden=swatches.hidden=current<firstCut;
      if(swatches.hidden){menu.value=current;return;}
      menu.value='shape'+cutParts(current).shape;
      label.textContent=code(current)+' '+palettes[colorIndex()][0];
      chips.forEach((chip,i)=>chip.ariaPressed=String(colorIndex()===i));
    }
    reflect();
    function updateUrl(){
      const link=new URL(location.href);
      link.searchParams.set('fx',code(current));
      link.searchParams.set('wake',motionCode(response));
      if(sugar&&!recipes.hidden)link.searchParams.set('sugar',sugarCode(sugar));
      else link.searchParams.delete('sugar');
      if(auto)link.searchParams.set('demo','1');else link.searchParams.delete('demo');
      window.history.replaceState(null,'',link);
    }
    function change(n){
      choose(n);reflect();updateUrl();
    }
    menu.onchange=()=>change(menu.value.startsWith('shape')
      ?cutId(Number(menu.value.slice(5)),current>=firstCut?colorIndex():0)
      :Number(menu.value));
    function step(direction){
      if(current<firstCut)return change(current===0?firstCut:current+direction);
      const i=(colorIndex()+direction+palettes.length)%palettes.length;
      change(cutId(cutParts(current).shape,i));
    }
    prev.ariaLabel='前の色・効果';next.ariaLabel='次の色・効果';
    prev.onclick=()=>step(-1);
    next.onclick=()=>step(1);
    demo.onclick=()=>{auto=!auto;cut.leave();demo.ariaPressed=String(auto);demo.textContent=auto?'停止':'自動デモ';updateUrl();};
    if(url.searchParams.get('demo')==='1')demo.click();
    copy.onclick=async()=>{
      await navigator.clipboard.writeText(location.href);
      copy.textContent='コピー済み';setTimeout(()=>copy.textContent='URLコピー',1200);
    };
    hero.append(panel);
  }
  return {move,cut,bind(shader){
    Object.assign(shader.uniforms,uniforms);
    shader.fragmentShader=shaderCode+shader.fragmentShader.replace('#include <colorspace_fragment>',
      '#include <colorspace_fragment>\ngl_FragColor.rgb=kanjiLight(gl_FragColor.rgb);');
  },update(t,w,h,flow,demoFollow){
    if(auto){
      // Pause between short passes so the closing pixels are visible.
      const cycle=t%2.4;
      const sweep=current>=firstCut&&cutParts(current).shape===3;
      if(!sweep||cycle<1.56){
        const u=cycle;
        const point=sweep
          ?new T.Vector2(.5+Math.min(.15,.086*h/w)*Math.sin(7*u),.5+Math.min(.36,.39*w/h)*Math.sin(u*2.9-1.28))
          :new T.Vector2(.5+Math.min(.15,.106*h/w)*Math.sin(6*t),.5+Math.min(.36,.39*w/h)*Math.sin(t*1.9));
        move(point);
        if(current>=firstCut)demoFollow(point);
      }else cut.leave();
    }
    uniforms.kClock.value=t;uniforms.kSize.value.set(w,h);
    const now=performance.now();
    if(current>=firstCut)return cut.prepare(now,w,h,flow);
    history.forEach((v,i)=>{
      const sample=path[i],age=sample?(now-sample.now)/430:1;
      if(age>=1)v.w=0;
      else v.set(sample.x,sample.y,age,1);
    });
  }};
}
