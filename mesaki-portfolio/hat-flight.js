import {orbit} from './orbit.js';
import {edition as ed} from './edition.js';
import {typeControls,typeColor} from './spiral-text.js?v=60';
import {presets,flatPresets,favorites,suggestions,lookup,storeKey,readVortex,writeVortex} from './vortex-presets.js?v=55';
import {liquids} from './liquid.js';
import {motions as originalTrails} from './trail-motion.js';
import {extrudedGlyph} from './ribbon-type.js?v=41';
import {lights,fluids} from './studio-options.js?v=53';
import {createForest} from './forest.js?v=69';
import {forestSettings} from './forest-settings.js?v=53';

import * as T from 'three';
import {GLTFLoader} from './vendor/three/loaders/GLTFLoader.js';
import {createHat} from './hat-model.js?v=37';

export async function createFlight(hero,settings,preview) {
  const lighting=settings.light,fluid=settings.fluid.id;
  const trails=[...liquids,...originalTrails];
  const controls=[
    ['paperOpacity','白の不透明度',0,100,60],
    ['paper','白の色味',0,250,143],
    ...typeControls,
    ['size','文字サイズ',25,400,134],['weight','線の太さ',75,165,92],['corner','角ばり',0,100,100],
    ['float','揺れ幅',0,1000,83],['speed','揺れの速さ',0,1000,258],['tilt','揺れの傾き',0,1000,396],
    ['gloss','光沢',0,100,100],['depth','押し出しの厚み',5,1000,290],
    ['power','反射光量',0,2500,2500],
    ['radius','カーソルの半径',1,40,9,'%'],
    ['lag','追従の遅れ',0,300,23,'ms'],
    ['halo','縁の光',0,250,250,'%'],
    ['mistTime','滲みの残る時間',.2,3,1.5,'秒',.1],
    ['recovery','白に戻る時間',.1,12,.3,'秒',.1]
  ];
  const params=new URLSearchParams(location.search);
  const type={trail:trails.find(([id])=>id===params.get('trail'))?.[0] || ''};
  type.typeColor=/^[a-f0-9]{6}$/i.test(params.get('typeColor'))?params.get('typeColor'):typeColor;
  type.mist=params.get('brush')==='mist';
  type.veil=params.get('reveal')==='veil';
  type.full=params.get('reveal')==='full';
  type.vortex=params.get('vortex')==='paper'?null:readVortex(params);
  hero.classList.toggle('has-vortex',Boolean(type.vortex && type.full));
  function paperTone(){
    const rgb=[22,25,31].map(k=>255-Math.round(k*type.paper/100));
    document.body.style.setProperty('--veil-paper','rgb('+rgb.join(' ')+')');
  }
  for(const [id,,min,max,initial] of controls){
    const value=params.get(id);
    type[id]=value!==null && value!=='' && Number.isFinite(+value) ? T.MathUtils.clamp(+value,min,max) : initial;
  }
  for(const [k,value] of Object.entries({size:100,typeSize:ed.height,typeOpacity:ed.opacity,typePitch:ed.pitch,typeColor:ed.spiral,tilt:210,speed:158,marquee:54,typeSpin:52})){
    if(!params.has(k))type[k]=value;
  }

  paperTone();
  function makeGlyph(i,height){
    const g=extrudedGlyph(i,type.weight/100,type.corner/100);
    const scale=height/(2*g.boundingBox.max.y);g.scale(scale,scale,scale);g.computeBoundingBox();return g;
  }
  const model = await createHat();
  model.traverse(obj=>{
    if(!obj.isMesh)return;
    const m=obj.material;
    m.color.multiplyScalar(1.55);
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat lum=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=max(vec3(0.),mix(vec3(lum),diffuseColor.rgb,1.26));');
    };
  });
  const renderer = new T.WebGLRenderer({antialias:true,alpha:false});
  renderer.setClearColor(0x000000);
  renderer.setPixelRatio(Math.min(devicePixelRatio,forestSettings.maxDisplayDpr,Math.max(1,Math.sqrt(2500000/(innerWidth*innerHeight)))));
  const canvas=renderer.domElement;
  canvas.className='hat-scene';
  canvas.setAttribute('aria-hidden','true');
  hero.append(canvas);
  const scene=new T.Scene();
  const forest=await createForest(renderer,hero,settings.bg.image,fluid,type);

  const camera=new T.PerspectiveCamera(2*Math.atan(1/6)*180/Math.PI,1,.03,12);
  camera.position.z=3*Math.max(.45,ed.cameraZ);camera.fov*=Math.max(.5,ed.fov);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=ed.exposure;
  camera.updateMatrixWorld();
  scene.add(new T.HemisphereLight(0xffffff,0xc7d5c9,2));
  const key=new T.DirectionalLight(0xfffaf2,2.4);
  key.position.set(-3,5,4); scene.add(key);
  const ink=new T.MeshBasicMaterial({color:0xafff32,toneMapped:false,side:T.DoubleSide});
  const sculpture = new T.Scene();
  const asset=await new GLTFLoader().loadAsync('./assets/black-metal-name.glb');
  asset.scene.updateMatrixWorld(true);
  const letters=Array.from({length:4},(_,i)=>{
    const source=asset.scene.getObjectByName('Kanji'+i);
    const geometry=source.geometry.clone().applyMatrix4(source.matrixWorld).center();
    geometry.scale(1000,1000,1000); geometry.computeBoundingBox();
    const glyph=new T.Mesh(geometry,ink);
    const height=geometry.boundingBox.max.y*2;
    glyph.userData.originalHeight=height;
    glyph.userData.ribbon=makeGlyph(i,height);
    glyph.userData.steel=source.material.clone();
    glyph.userData.steel.metalness=Math.min(1,.95*ed.metalness);glyph.userData.steel.roughness=Math.min(1,(.43-type.gloss*.0036)*ed.roughness);
    forest.bindKanji(glyph.userData.steel);
    sculpture.add(glyph); return glyph;
  });
  const colors=[0xf3f7ff,0x41ff93,0xbc7aff];
  const rig=new T.Group();rig.rotation.y=lighting.rotation;
  [[1,2,3],[-2,1,2],[2,.6,-1]].forEach((pos,i)=>{
    const light=new T.DirectionalLight(colors[i],lighting.powers[i]);light.position.set(...pos);rig.add(light);
  });sculpture.add(rig);
  const studio=document.createElement('canvas');studio.width=512;studio.height=256;
  const ctx=studio.getContext('2d');
  ctx.fillStyle='#18251e';ctx.fillRect(0,0,512,256);
  const reflections=new T.CanvasTexture(studio);
  reflections.mapping=T.EquirectangularReflectionMapping;reflections.colorSpace=T.SRGBColorSpace;
  const pmrem=new T.PMREMGenerator(renderer);let reflected;
  function setLight(option){
    rig.rotation.y=option.rotation*ed.lightDirection;rig.userData.option=option;
    ctx.fillStyle='#1d2225';ctx.fillRect(0,0,512,256);
    [[280,32,18,176],[24,20,90,160],[335,65,90,70]].forEach(([x,y,w,h],i)=>{
      rig.children[i].intensity=option.powers[i]*type.power/100*ed.lightIntensity;
      ctx.fillStyle=new T.Color(colors[i]).multiplyScalar(option.powers[i]/7).getStyle();
      const card=(x+option.rotation/6.283*512+512)%512;
      const tint=ctx.fillStyle;
      for(const left of [card,card-512]){
        const strip=ctx.createLinearGradient(left,0,left+w,0);
        strip.addColorStop(0,'#1d2225');strip.addColorStop(.18,tint);
        strip.addColorStop(.44,tint);strip.addColorStop(.56,'#313337');
        strip.addColorStop(.65,tint);strip.addColorStop(1,'#1d2225');
        ctx.fillStyle=strip;ctx.fillRect(left,y,w,h);
        ctx.fillStyle=tint;ctx.fillRect(left+w+5,y+12,3,h*.82);
      }
    });
    reflections.needsUpdate=true;reflected?.dispose();reflected=pmrem.fromEquirectangular(reflections);sculpture.environment=reflected.texture;letters.forEach(letter=>letter.userData.steel.envMapIntensity=type.power/100*ed.reflection);
  }
  setLight(lighting);
  if(preview&&params.has('edit')&&params.get('edit')!=='fx'){
    const panel=document.createElement('div');panel.className='studio-controls';
    for(const [label,options,selected,apply] of [
      ['照明',lights,lighting.id,setLight],['液体',fluids,fluid,f=>forest.switchFluid(f.id)]
    ]){
      const field=document.createElement('label'),select=document.createElement('select');field.append(label,select);
      for(const v of options)select.add(new Option(v.id+' '+v.name,v.id));
      select.value=selected;select.onchange=()=>{
        apply(options.find(v=>v.id===select.value));
        const url=new URL(location.href);url.searchParams.set(options===lights?'light':'fluid',select.value);history.replaceState(null,'',url);
        if(active)render();
      };
      panel.append(field);
    }
    const textPanel=document.createElement('section');
    textPanel.className='type-panel';
    textPanel.ariaLabel='英文の調整';
    const bgPanel=document.createElement('section');
    bgPanel.className='bg-panel';
    const bgToggle=document.createElement('button');
    const toolbar=document.createElement('div');
    toolbar.className='type-tools';
    const toggle=document.createElement('button');
    const collapse=document.createElement('button');
    collapse.textContent='隠す';
    collapse.onclick=()=>{
      const hidden=panel.classList.toggle('is-collapsed');
      collapse.textContent=hidden?'調整を表示':'隠す';
      collapse.ariaExpanded=String(!hidden);
      panel.scrollTop=0;
    };
    const reset=document.createElement('button');
    const copy=document.createElement('button');
    const color=document.createElement('input');
    color.type='color';color.ariaLabel='英文の色';color.value='#'+type.typeColor;
    color.oninput=()=>{
      type.typeColor=color.value.slice(1);
      const url=new URL(location.href);
      url.searchParams.set('typeColor',type.typeColor);
      history.replaceState(null,'',url);
      if(active)render();
    };
    reset.textContent='英文をリセット';
    reset.onclick=()=>{
      const url=new URL(location.href);
      for(const [id,title,,,initial] of typeControls){
        const input=textPanel.querySelector('[name="'+id+'"]');
        type[id]=initial;input.value=initial;
        input.previousElementSibling.textContent=title+' '+initial+'%';
        url.searchParams.delete(id);
      }
      type.typeColor=typeColor;
      color.value='#'+typeColor;
      url.searchParams.delete('typeColor');
      history.replaceState(null,'',url);
      if(active)render();
    };
    copy.textContent='設定URLをコピー';
    copy.onclick=async()=>{
      const url=new URL(location.href);
      url.searchParams.set('edit',panel.classList.contains('bg-only')?'bg':'type');
      try{
        await navigator.clipboard.writeText(url.href);
        copy.textContent='コピーしました';
        setTimeout(()=>copy.textContent='設定URLをコピー',1400);
      }catch{window.prompt('設定URL',url.href)}
    };
    const switchView=mode=>{
      panel.classList.toggle('type-only',mode==='type');
      panel.classList.toggle('bg-only',mode==='bg');
      toggle.textContent=mode==='type'?'すべての調整':'英文を調整';
      bgToggle.textContent=mode==='bg'?'すべての調整':'背景を調整';
      toggle.ariaPressed=String(mode==='type');
      bgToggle.ariaPressed=String(mode==='bg');
      panel.scrollTop=0;
    };
    toggle.onclick=()=>switchView(panel.classList.contains('type-only')?'all':'type');
    bgToggle.onclick=()=>switchView(panel.classList.contains('bg-only')?'all':'bg');
    switchView(params.get('edit'));
    toolbar.append(toggle,color,reset,bgToggle,copy,collapse);
    for(const [id,title,min,max,,unit='%',step=1] of controls){
      const label=document.createElement('label'),input=document.createElement('input'),caption=document.createElement('span');
      input.type='range';input.step=step;input.min=min;input.max=max;input.value=type[id];input.setAttribute('aria-label',title);
      caption.textContent=title+' '+input.value+unit;
      input.oninput=()=>{
        type[id]=input.valueAsNumber;
        caption.textContent=title+' '+input.value+unit;
        if(id==='paper')paperTone();
        if(id==='power'){
          letters.forEach(letter=>letter.userData.steel.envMapIntensity=type.power/100*ed.reflection);
          rig.children.forEach((light,i)=>light.intensity=rig.userData.option.powers[i]*type.power/100*ed.lightIntensity);
        }
        if(id==='gloss')letters.forEach(l=>l.userData.steel.roughness=Math.min(1,(.43-type.gloss*.0036)*ed.roughness));
        if(id==='corner'||id==='weight')letters.forEach((letter,i)=>{
          const old=letter.userData.ribbon;
          letter.userData.ribbon=makeGlyph(i,letter.userData.originalHeight);
          if(letter.geometry===old)letter.geometry=letter.userData.ribbon;
          old.dispose();
        });
        const url=new URL(location.href);url.searchParams.set(id,input.value);history.replaceState(null,'',url);
        if(active)render();
      };
      input.name=id;
      label.append(caption,input);
      const group=typeControls.some(([key])=>key===id)?textPanel:
        ['paperOpacity','paper','radius','recovery','lag','halo','mistTime'].includes(id)?bgPanel:panel;
      group.append(label);
    }
    const trailLabel=document.createElement('label');
    const trailSelect=document.createElement('select');
    trailSelect.add(new Option('裏側を見せる',''));
    for(const [id,title] of trails)trailSelect.add(new Option(id+' '+title,id));
    trailSelect.value=type.trail;
    trailSelect.onchange=()=>{
      forest.changeMotion(trailSelect.value);
      reflectPreset();
      const url=new URL(location.href);
      if(type.trail)url.searchParams.set('trail',type.trail);
      else url.searchParams.delete('trail');
      history.replaceState(null,'',url);
    };
    trailLabel.append('カーソルの動き',trailSelect);
    panel.append(trailLabel);
    const presetLabel=document.createElement('label');
    const presetMenu=document.createElement('select');
    presetMenu.ariaLabel='背景';
    presetLabel.append('背景',presetMenu);
    const refreshOptions=()=>{
      const stars=favorites();
      const extra=suggestions(stars);
      if(type.vortex?.source && !extra.some(p=>p.id===type.vortex.id))extra.unshift(type.vortex);
      presetMenu.replaceChildren();
      for(const [name,list] of [['★ お気に入り',[...stars].map(lookup)],['★からの派生',extra],
          ['吸い込みなし',flatPresets],['中心へ吸い込む',presets.filter(p=>p.shape<10)]]){
        if(!list.length)continue;
        const group=document.createElement('optgroup');
        group.label=name;
        for(const item of list)group.append(new Option(item.id+' '+item.name,item.id));
        presetMenu.append(group);
      }
      presetMenu.add(new Option('元の画像','paper'));
      presetMenu.value=type.vortex?.id ?? 'paper';
    };
    refreshOptions();
    window.addEventListener('storage',e=>{if(e.key===storeKey)refreshOptions()});
    const modeLabel=document.createElement('label'),mode=document.createElement('select');
    modeLabel.append('表示方法',mode);
    mode.add(new Option('カーソルで見せる','cursor'));
    mode.add(new Option('半透明の白','veil'));
    mode.add(new Option('全面で見る','full'));
    mode.value=type.full?'full':type.veil?'veil':'cursor';
    mode.onchange=()=>{
      type.veil=mode.value==='veil';
      type.full=mode.value==='full';
      const url=new URL(location.href);
      url.searchParams.set('reveal',mode.value);
      history.replaceState(null,'',url);
      reflectPreset();
      if(active)render();
    };
    const brushLabel=document.createElement('label'),brush=document.createElement('select');
    brushLabel.append('カーソルの輪郭',brush);
    brush.add(new Option('A　現行の光る縁','edge'));
    brush.add(new Option('B　細い先端と滲み','mist'));
    brush.value=type.mist?'mist':'edge';
    brush.onchange=()=>{
      type.mist=brush.value==='mist';
      const url=new URL(location.href);
      url.searchParams.set('brush',brush.value);
      history.replaceState(null,'',url);
      forest.reset();
      reflectPreset();
      if(active)render();
    };
    const editor=document.createElement('a');
    editor.textContent='背景一覧・お気に入り ↗';
    const adjust=document.createElement('a');
    adjust.textContent='この背景を調整';
    editor.href='vortex.html';
    editor.target=adjust.target='_blank';
    function reflectPreset(){
      hero.classList.toggle('has-vortex',Boolean(type.vortex && type.full));
      brushLabel.hidden=!type.vortex||type.full||!!type.trail;
      const useMist=type.mist&&!brushLabel.hidden;
      bgPanel.querySelector('[name=mistTime]').parentElement.hidden=!useMist;
      bgPanel.querySelector('[name=recovery]').parentElement.hidden=useMist;
      bgPanel.querySelector('[name=paperOpacity]').parentElement.hidden=!type.vortex||!type.veil;
      modeLabel.hidden=!type.vortex;
      adjust.hidden=!type.vortex;
      if(type.vortex)adjust.href=writeVortex(new URL('vortex.html',location.href),type.vortex);
    }
    presetMenu.onchange=()=>{
      const url=new URL(location.href);
      for(const key of [...url.searchParams.keys()])if(key.startsWith('vx_'))url.searchParams.delete(key);
      url.searchParams.set('vortex',presetMenu.value);
      type.vortex=presetMenu.value==='paper'?null:readVortex(url.searchParams);
      history.replaceState(null,'',url);
      reflectPreset();
      if(active)render();
    };
    bgPanel.prepend(brushLabel,presetLabel,modeLabel);
    bgPanel.append(editor,adjust);
    panel.prepend(toolbar,bgPanel,textPanel);
    reflectPreset();
    const gallery=document.createElement('a');gallery.href='liquid.html';gallery.textContent='液体50案を比較';panel.append(gallery);
    const fxLink=document.createElement('a');
    const fxURL=new URL(location.href);fxURL.searchParams.set('edit','fx');
    fxLink.href=fxURL;fxLink.textContent='漢字の効果・空洞を比較';panel.append(fxLink);
    hero.append(panel);
  }
  const eye=letters[0], hat=new T.Group();
  hat.add(model); const hatScene=new T.Scene();hatScene.add(hat,key.clone(),new T.HemisphereLight(0xffffff,0xafcfbc,2.8));
  let time=0,aspect=1,active=false,playing=false,frame=0,previous=0;
  function dimensions(){
    aspect=hero.clientWidth/hero.clientHeight;
    renderer.setSize(hero.clientWidth,hero.clientHeight,false);
    camera.aspect=aspect;camera.updateProjectionMatrix();
    hat.scale.setScalar(2*Math.min(.109*aspect,.14));
  }
  // Different dominant axes and rhythms keep the four glyphs from tilting in unison.
  const tiltAxes=[
    [.86,.32,-.17,.92,.3],[-.26,.94,.23,1.13,2.4],
    [.48,-.72,.42,.83,4.8],[-.81,-.33,-.37,1.04,1.6]
  ];
  function arrange(){
    const base=Math.min(.244*aspect,.174)/1000;
    const finalScale=base*1.4*1.15*.83*type.size/100;
    const sizes=letters.map(l=>l.userData.ribbon.boundingBox.max.y*2*finalScale);
    const oldHeight=Math.max(...letters.map(l=>l.userData.originalHeight*base*1.15*.83));
    const gap=Math.max(.002,(Math.min(.18,.17*aspect)-oldHeight)/3);
    let top=(sizes.reduce((a,b)=>a+b,0)+3*gap)/2;
    letters.forEach((letter,i)=>{
      letter.geometry=letter.userData.ribbon;letter.material=letter.userData.steel;
      letter.scale.set(finalScale,finalScale,finalScale*type.depth/100*ed.depth);
      letter.position.set(0,top-sizes[i]/2,0);
      top-=sizes[i]+gap;
      letter.rotation.set(0,0,0);
      const fade=stillFrame&&!params.has("still")?0:1;
      const phase=floatPhase+i*.57,amp=type.float*.00015*fade,tilt=type.tilt*.00155*fade;
      letter.position.x+=amp*.48*Math.sin(phase*.81);
      letter.position.y+=amp*(.77*Math.sin(phase)+.23*Math.sin(phase*.61+.8));
      letter.position.z+=amp*.65*Math.sin(phase*.73+.5);
      const [ax,ay,az,rate,offset]=tiltAxes[i];
      const swing=floatPhase*rate+offset;
      letter.rotation.x+=tilt*(ax*Math.sin(swing)+.09*Math.sin(swing*.64));
      letter.rotation.y+=tilt*(ay*Math.sin(swing+.4)+.12*Math.cos(swing*.77));
      letter.rotation.z+=tilt*az*Math.sin(swing-.3);
    });
    const seated=eye.quaternion.clone();
    const target=new T.Vector3(0,sizes[0]/2+hat.scale.y*.092,.028).applyQuaternion(seated).add(eye.position);
    hat.position.copy(target);
    hat.quaternion.copy(seated).multiply(new T.Quaternion().setFromEuler(new T.Euler(.10,-.18,-.10)));
  }
  let inOrbit=false,floatPhase=0,stillFrame=false;
  function render(delta=0){
    arrange();
    forest.draw(time,delta,scene,camera,stillFrame,sculpture,camera,true,hatScene);
  }
  const display=orbit({camera,letters,hat,renderer,sculpture,hatScene,ink,arrange,draw(age){
    forest.draw(14.28+age,0,scene,camera,true,sculpture,camera,true,hatScene);
  }});
  function launch(done){
    stop();forest.reset();inOrbit=active=true;canvas.hidden=false;floatPhase=0;stillFrame=false;
    dimensions();
    let seconds=0,last=performance.now();
    function run(now){
      if(!document.hidden)seconds+=Math.min(.08,(now-last)/1000);
      last=now;
      if(display(seconds,aspect)){done();return}
      frame=requestAnimationFrame(run);
    }
    run(last);
  }
  let onScreen=true;
  function resume(){
    if(!playing)return;
    cancelAnimationFrame(frame);
    previous=performance.now();
    if(onScreen&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;resume()}).observe(hero);
  document.addEventListener('visibilitychange',resume);
  function tick(now){
    const delta=Math.min(.1,Math.max(0,(now-previous)/1000));
    previous=now;time+=delta*ed.speed;floatPhase+=delta*ed.speed*type.speed*.012;
    render(delta);
    if(playing)frame=requestAnimationFrame(tick);
  }
  new ResizeObserver(()=>{if(active){dimensions();if(!inOrbit)render();}}).observe(hero);
  function stop() {
    cancelAnimationFrame(frame);inOrbit=active=false;playing=false;canvas.hidden=true;
  }
  stop();
  return {stop,launch,pause(value){
    playing=!value;hero.toggleAttribute("data-paused",value);
    cancelAnimationFrame(frame);
    if(playing){stillFrame=false;resume()}
  },start(still){
    stop();const seek=Number(params.get('still'));const freeze=preview&&params.has('still')&&Number.isFinite(seek)&&seek>=0&&seek<=600;stillFrame=still||freeze;forest.reset();forest.resetText();
    floatPhase=freeze?seek*type.speed*.012:0;time=16.2+(freeze?seek:0);active=true;playing=!stillFrame;canvas.hidden=false;
    hat.scale.setScalar(2*Math.min(.109*aspect,.14));hero.classList.add('neon');
    dimensions();render();
    previous=performance.now();
    if(playing) frame=requestAnimationFrame(tick);
  }};
}
