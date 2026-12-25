import {edition as ed} from './edition.js';
import {createKanjiFX} from './kanji-fx.js?v=68';
import {createVeil} from './paper-reveal.js?v=69';
import {createMistPath} from './mist-path.js';
import {createSpiralText} from './spiral-text.js?v=60';
import {createLatinFlight} from './latin-flight.js?v=68';
import {createVortex} from './vortex.js?v=53';
import {createInk,liquids} from './liquid.js';
import {createTrail} from './trail-motion.js';
import * as T from 'three';
import {forestSettings as c} from './forest-settings.js?v=53';

const vertex='varying vec2 uvp;void main(){uvp=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pre='varying vec2 uvp; uniform sampler2D field,source; uniform vec2 texel,metric; uniform float dt;';
const sample='vec2 vel(vec2 p){return texture2D(field,clamp(p,texel*.5,1.-texel*.5)).xy;}';
const smooth=T.MathUtils.smoothstep;
function pair(w,h){
  const options={type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter};
  return {read:new T.WebGLRenderTarget(w,h,options),write:new T.WebGLRenderTarget(w,h,options),
    swap(){[this.read,this.write]=[this.write,this.read];}};
}
export async function createForest(renderer,hero,proofImage,fluid,interaction){
  const photo=await new T.TextureLoader().loadAsync(proofImage || c.image);
  let customTrail, customTexture, ink;
  const paper=new T.Vector3();
  const vortex=createVortex();
  const text=createSpiralText();
  const fx=createKanjiFX(hero);
  const latin=createLatinFlight();

  function changeMotion(id) {
    interaction.trail=id;
    ink?.reset();
    if(liquids.some(([key])=>key===id)){
      ink ??=createInk();
      u.useTrail.value=0;
      reset();
      return;
    }
    if (id && !customTrail) {
      const canvas=document.createElement('canvas');
      customTrail=createTrail(canvas,photo.image);
      customTexture=new T.CanvasTexture(canvas);
      customTexture.generateMipmaps=false;
      customTexture.minFilter=T.LinearFilter;
      resizeTrail();
    }
    customTrail?.reset();
    if(customTexture)customTexture.needsUpdate=true;
    u.useTrail.value=id ? 1 : 0;
    u.pattern.value=customTexture || null;
    reset();
  }
  function resizeTrail() {
    if(!customTrail || !w || !h) return;
    const scale=Math.min(1,1600/Math.max(w,h));
    customTrail.resize(Math.round(w*scale),Math.round(h*scale));
    customTexture.needsUpdate=true;
  }
  const geometry=new T.PlaneGeometry(2,2), quad=new T.Mesh(geometry);
  const screen=new T.Scene();screen.add(quad);
  const ortho=new T.Camera();
  const trail=pair(1,1);
  const velocity=pair(1,1), pressure=pair(1,1), displacement=pair(1,1);
  const divergence=velocity.read.clone(), curl=velocity.read.clone();
  const composite=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
  const u={};
  function uniform(name,value){u[name]={value};}
  for(const k of ['field','source','omega','rhs','frame','offset','trailMap']) uniform(k,null);
  for(const k of ['texel','metric','size','from','to','force'])uniform(k,new T.Vector2());
  for(const k of ['dt','clock','radius','front','density','light','drive','restore','elapsed'])uniform(k,0);
  uniform('paper',paper);
  uniform('paperOpacity',1);
  uniform('halo',1);
  uniform('mist',0);
  let mistPath;
  const veil=createVeil(u,vertex);
  uniform('pattern',null);uniform('useTrail',0);
  uniform('photo',photo);uniform('photoAspect',photo.image.width/photo.image.height);
  const mat=body=>new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:pre+sample+body,depthTest:false,depthWrite:false});
  const advect=mat(`void main(){vec2 v=vel(uvp);gl_FragColor=vec4(vel(uvp-dt*v/metric)*exp(-dt*${c.velocityDecay}),0.,1.);}`);
  const injection=mat(`uniform vec2 from,to,force;uniform float radius;
    void main(){vec2 seg=(to-from)*metric; vec2 p=(uvp-from)*metric;
    p-=seg*clamp(dot(p,seg)/max(dot(seg,seg),1.e-8),0.,1.);
    float w=exp(-dot(p,p)/(radius*radius*.55));
    vec2 v=vel(uvp)+force*w;gl_FragColor=vec4(v/max(1.,length(v)/3.),0.,1.);}`);
  const ageTrail=mat(`uniform float elapsed;void main(){
    gl_FragColor=vec4(max(0.,vel(uvp).x-elapsed),0.,0.,1.);}`);
  const stampTrail=mat(`uniform vec2 from,to;uniform float radius;
    void main(){vec2 ab=(to-from)*metric, ap=(uvp-from)*metric;
    float d=length(ap-ab*clamp(dot(ap,ab)/max(dot(ab,ab),1.e-8),0.,1.));
    float coverage=max(0.,1.-.72*pow(d/radius,1.6));
    gl_FragColor=vec4(max(vel(uvp).x,coverage),0.,0.,1.);}`);
  const derivatives=`vec2 l=vel(uvp-vec2(texel.x,0)),r=vel(uvp+vec2(texel.x,0));
    vec2 b=vel(uvp-vec2(0,texel.y)),t=vel(uvp+vec2(0,texel.y));`;
  const getCurl=mat('void main(){'+derivatives+'gl_FragColor=vec4((r.y-l.y-t.x+b.x)*.5,0.,0.,1.);}');
  const confine=mat(`uniform sampler2D omega;
    float spin(vec2 d){return texture2D(omega,uvp+d*texel).x;}
    void main(){vec2 n=vec2(abs(spin(vec2(1,0)))-abs(spin(vec2(-1,0))),abs(spin(vec2(0,1)))-abs(spin(vec2(0,-1))));
    n/=max(length(n),.0001);gl_FragColor=vec4(vel(uvp)+vec2(n.y,-n.x)*spin(vec2(0))*dt*${c.vorticity.toFixed(1)},0.,1.);}`);
  const getDiv=mat('void main(){'+derivatives+'gl_FragColor=vec4(.5*(r.x-l.x+t.y-b.y),0.,0.,1.);}');
  const jacobi=mat('uniform sampler2D rhs;void main(){'+derivatives+'gl_FragColor=vec4(.25*(l.x+r.x+t.x+b.x-texture2D(rhs,uvp).x),0.,0.,1.);}');
  const project=mat('void main(){'+derivatives+'gl_FragColor=vec4(texture2D(source,uvp).xy-.5*vec2(r.x-l.x,t.x-b.x),0.,1.);}');
  const transport=mat(`uniform float drive,restore;void main(){vec2 v=vel(uvp);vec2 d=texture2D(source,clamp(uvp-dt*v/metric,0.,1.)).xy;
    gl_FragColor=vec4(clamp(d*exp(-dt*restore)+v*dt*drive,-.8,.8),0.,1.);}`);
  const background=proofImage ? mat(`uniform vec3 paper;uniform sampler2D photo,pattern;uniform vec2 size;uniform float photoAspect,useTrail;
    void main(){float ratio=size.x/size.y/photoAspect;
      if(useTrail>.5){
        vec4 ink=texture2D(pattern,uvp);
        gl_FragColor=vec4(mix(paper,ink.rgb,ink.a),1.);
        return;
      }
      vec3 painting=texture2D(photo,(uvp-.5)*min(vec2(1.),vec2(ratio,1./ratio))+.5).rgb;
      gl_FragColor=vec4(mix(paper,painting,exposureMask),1.);}`) : mat(`uniform sampler2D photo;uniform vec2 size;uniform float photoAspect,clock,front,density,light;
    float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float noise(vec2 p){vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);}
    void main(){vec2 cell=floor(uvp*size/${c.spacing});float seed=hash(cell);
    float diam=mix(${c.particleMin},${c.particleMax},sqrt(hash(cell+23.)));
    vec2 center=(cell+.5)*${c.spacing}+(vec2(seed,hash(cell+11.))-.5)*max(0.,${c.spacing}-diam-.02);
    vec2 uv=center/size;
    float d=length((uv-.5)*vec2(1.,size.y/size.x));
    float n=noise(uv*5.)-.5;float band=mix(.008,${c.transitionWidth},smoothstep(${c.expansion},${c.edges},clock));
    float weight=smoothstep(0.,1.,(front-d)/band+.5+n*1.5);
    float visible=smoothstep(seed-.015,seed+.015,weight*density);
    float grain=1.-smoothstep(diam*.5-.22,diam*.5+.22,length(uvp*size-center));
    float ratio=size.x/size.y/photoAspect;
    vec3 rgb=texture2D(photo,(uv-.5)*min(vec2(1.),vec2(ratio,1./ratio))+.5).rgb;
    gl_FragColor=vec4(pow(rgb,vec3(.68))*(1.12+.18*hash(cell+42.))*light*grain*visible*weight,1.);}`);
  const stampOverlay=mat(`uniform sampler2D pattern;
    void main(){gl_FragColor=texture2D(pattern,uvp);}`);
  stampOverlay.transparent=true;
  const warpKanji={value:0};
  function switchFluid(mode){
    fluid=mode;warpKanji.value=+(mode==='F02'||mode==='F03');
  }
  switchFluid(fluid);
  function deform(material,enabled){
    material.onBeforeCompile=shader=>{
      fx.bind(shader);
      Object.assign(shader.uniforms,{flowMap:u.offset,flowMetric:u.metric,flowOn:enabled});
      shader.vertexShader='uniform sampler2D flowMap;uniform vec2 flowMetric;uniform float flowOn;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        vec2 fieldUV=gl_Position.xy/gl_Position.w*.5+.5;
        gl_Position.xy+=2.*gl_Position.w*flowOn*texture2D(flowMap,clamp(fieldUV,0.,1.)).xy/flowMetric;`);
    };
  }
  const bgWarp={value:0};u.bgWarp=bgWarp;
  background.fragmentShader=background.fragmentShader.replace('void main(){',
    'uniform sampler2D offset,trailMap;uniform float bgWarp,radius;void main(){vec2 flow=texture2D(offset,uvp).xy;vec2 unit=uvp*metric/max(radius,.01);vec2 cell=floor(unit*1.4);vec2 local=fract(unit*1.4)-.5;float seed=fract(sin(dot(cell,vec2(41.3,87.1)))*4375.7);float turn=(seed-.5)*15.*pow(max(0.,1.-2.*length(local)),2.);vec2 fold=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*local-local;vec2 ripple=vec2(sin(unit.y*11.+2.*sin(unit.x*4.)),cos(unit.x*9.+2.*sin(unit.y*5.)));vec2 sampleUV=uvp+(fold*1.9+ripple*.09)*radius/metric;float exposureMask=smoothstep(.015,.40,texture2D(trailMap,clamp(sampleUV,0.,1.)).r);flow*=exposureMask;vec2 bgUV=clamp(uvp-bgWarp*flow/metric,0.,1.);');
  const split=background.fragmentShader.indexOf('vec2 bgUV=');
  const end=background.fragmentShader.indexOf(';',split)+1;
  background.fragmentShader=background.fragmentShader.slice(0,end)+background.fragmentShader.slice(end).replaceAll('uvp','bgUV');
  u.fullWarp={value:1};
  const present=mat('uniform float fullWarp;uniform sampler2D frame,offset;void main(){vec2 d=texture2D(offset,uvp).xy;gl_FragColor=texture2D(frame,clamp(uvp-fullWarp*d/metric,0.,1.));}');
  function pass(material,target,field=null){quad.material=material;u.field.value=field?.texture||null;
    renderer.setRenderTarget(target);renderer.render(screen,ortho);}
  function swapPass(material,p,field=p.read){pass(material,p.write,field);p.swap();}

  let w=0,h=0,queue=[],idleSeconds=Infinity;
  let targetPoint=null,tip=null;
  function reset(){fx.cut.reset();mistPath?.reset();targetPoint=tip=null;queue=[];idleSeconds=Infinity;
    for(const p of [velocity,displacement,pressure,trail])for(const target of [p.read,p.write]){
      renderer.setRenderTarget(target);renderer.clear();
    }renderer.setRenderTarget(null);}
  function resize(){
    w=hero.clientWidth;h=hero.clientHeight;
    const short=Math.max(1,Math.min(w,h));
    u.metric.value.set(w/short,h/short);u.size.value.set(w,h);
    const scale=Math.min(c.simulationShortEdge/short,300/Math.max(w,h));
    const nx=Math.max(8,Math.round(w*scale)),ny=Math.max(8,Math.round(h*scale));
    for(const target of [trail.read,trail.write,velocity.read,velocity.write,pressure.read,pressure.write,displacement.read,displacement.write,divergence,curl])target.setSize(nx,ny);
    u.texel.value.set(1/nx,1/ny);
    const buffer=renderer.getDrawingBufferSize(new T.Vector2());composite.setSize(buffer.x,buffer.y);
    fx.cut.reset();resizeTrail();reset();
  }
  function follow(event){
    if(event.target.closest('.studio-controls')){fx.cut.leave();targetPoint=tip=null;return;}
    if(hero.hasAttribute('data-paused') || !hero.classList.contains('neon') || hero.querySelector('canvas.hat-scene')?.hidden){return;}
    const rect=hero.getBoundingClientRect();
    const point=new T.Vector2((event.clientX-rect.left)/rect.width,1-(event.clientY-rect.top)/rect.height);
    fx.move(point,event.timeStamp);
    followBackground(point);
  }
  function followBackground(point){
    if(interaction.trail && !u.useTrail.value){
      ink.add(point.x,point.y,performance.now());
      return;
    }
    if(u.useTrail.value){
      const surface=customTexture.image;
      const radius=Math.min(surface.width,surface.height)*interaction.radius/100;
      customTrail.add(point.x*surface.width,(1-point.y)*surface.height,performance.now(),radius);
      return;
    }
    if(!tip)tip=point.clone();
    targetPoint=point;
    idleSeconds=0;
  }
  hero.addEventListener('pointermove',follow);
  hero.addEventListener('pointerdown',follow);
  hero.addEventListener('pointercancel',fx.cut.leave);
  hero.addEventListener('pointerleave',()=>{fx.cut.leave();targetPoint=tip=null;customTrail?.leave();ink?.leave();});
  function chase(dt,t,mist){
    if(!targetPoint)return;
    const from=tip.clone();
    tip.lerp(targetPoint,1.-Math.exp(-dt*1000/Math.max(1,interaction.lag)));
    if(tip.distanceToSquared(targetPoint)<.000002){tip.copy(targetPoint);targetPoint=null;}
    if(mist){
      mistPath??=createMistPath(renderer);
      mistPath.add(from,tip.clone(),t,dt);
    }
    const delta=tip.clone().sub(from).multiply(u.metric.value);
    const speed=delta.length()/Math.max(.008,dt);
    queue.push([from,tip.clone(),delta.multiplyScalar(c.strength*(.45+Math.min(1.7,speed)))]);
    idleSeconds=0;
  }
  function step(dt,elapsed){
    u.elapsed.value=elapsed/interaction.recovery;swapPass(ageTrail,trail);
    u.dt.value=dt;
    const idle=idleSeconds;
    u.drive.value=Math.exp(-idle*10);
    u.restore.value=c.displacementDecay + 4.6/interaction.recovery*smooth(idle,0,interaction.recovery*.4);
    swapPass(advect,velocity);
    for(const [a,b,f] of queue){u.from.value=a;u.to.value=b;u.force.value=f.multiplyScalar(ed.fluid);u.radius.value=interaction.radius/100;swapPass(injection,velocity);swapPass(stampTrail,trail);}
    queue=[];
    pass(getCurl,curl,velocity.read);u.omega.value=curl.texture;swapPass(confine,velocity);
    pass(getDiv,divergence,velocity.read);u.rhs.value=divergence.texture;
    for(let i=0;i<c.pressureIterations;i++)swapPass(jacobi,pressure);
    u.source.value=velocity.read.texture;swapPass(project,velocity,pressure.read);
    u.source.value=displacement.read.texture;swapPass(transport,displacement,velocity.read);
  }
  function draw(t,delta,world,worldCamera,still=false,sculpture,sculptureCamera,changed,hatScene){
    if(w!==hero.clientWidth||h!==hero.clientHeight)resize();
    const mist=interaction.mist && interaction.vortex && !interaction.full && !interaction.trail;
    const lifetime=mist ? interaction.mistTime : interaction.recovery;
    if(Number.isFinite(idleSeconds)&&!still&&delta>0){
      chase(Math.min(delta,.065),t,mist);
      if(!mist || idleSeconds<interaction.recovery)step(Math.min(delta,.065),delta);
      idleSeconds+=delta;
      if(!targetPoint && idleSeconds>=lifetime)reset();
    }
    if(u.useTrail.value){
      const surface=customTexture.image;
      const radius=Math.min(surface.width,surface.height)*interaction.radius/100;
      if(customTrail.draw(interaction.trail,performance.now(),radius,interaction.recovery*1000)){
        customTexture.needsUpdate=true;
      }
    }
    u.offset.value=displacement.read.texture;
    u.trailMap.value=trail.read.texture;
    bgWarp.value=+(fluid==='F01');u.fullWarp.value=+(fluid==='F04');
    u.clock.value=t;
    const diagonal=Math.hypot(1,h/w)*.5;
    u.front.value=t<c.first ? -1 : .022+(diagonal+c.transitionWidth*1.5)*smooth(t,c.expansion,c.edges);
    u.density.value=t<c.first?0:.10+.90*smooth(t,c.first,c.expansion);
    u.light.value=t<c.first?0:(.26+.74*smooth(t,c.flicker,c.complete))*(1+.20*Math.sin(t*41)*(1-smooth(t,c.flicker,c.expansion)));
    renderer.autoClear=false;renderer.setRenderTarget(composite);renderer.clear();
    if(changed){
      u.front.value=4;u.density.value=1;u.light.value=1;
      const warmth=interaction.paper/100;
      if(interaction.paper===143)paper.fromArray(ed.stock.match(/../g).map(v=>parseInt(v,16)/255));
      else paper.set(1-22*warmth/255,1-25*warmth/255,1-31*warmth/255);
      u.halo.value=interaction.halo/100;
      u.radius.value=interaction.radius/100;
      if(interaction.vortex){
        const warp=fluid==='F01' ? .46 : 0;
        u.paperOpacity.value=interaction.veil?interaction.paperOpacity/100:1;
        if(interaction.full || interaction.veil || Number.isFinite(idleSeconds)){
          pass(vortex.update(interaction.vortex,t,w,h,u.offset.value,warp),composite);
        }
        u.mist.value=mist?1:0;
        if(mist && mistPath){
          u.trailMap.value=mistPath.draw(w,h,t,interaction.radius/100,lifetime)||trail.read.texture;
        }
        if(!interaction.full)pass(veil,composite);
        if(u.useTrail.value)pass(stampOverlay,composite);
      }else{
        pass(background,composite);
      }
      if(interaction.trail && !u.useTrail.value &&
         ink.update(interaction.trail,performance.now(),w,h,interaction.radius/100,interaction.recovery*1000)){
        pass(ink.material,composite);
      }
      text.update(w,h,still ? 0 : delta*ed.speed,interaction);
      renderer.setRenderTarget(composite);
      renderer.render(text.scene,ortho);
      latin.draw(renderer,t,w/h);
    }else{
      renderer.setClearColor(0xffffff);renderer.clear();renderer.setClearColor(0);
    }
    renderer.clearDepth();renderer.render(world,worldCamera);
    if(worldCamera!==sculptureCamera)renderer.clearDepth();
    const cutting=fx.update(t,composite.width,composite.height,u.offset.value,followBackground);
    if(cutting){
      // Leave the scene behind the lettering intact, including the live paper reveal.
      const alpha=renderer.getClearAlpha();
      renderer.setRenderTarget(fx.cut.layer);
      renderer.setClearAlpha(0);renderer.clear();renderer.setClearAlpha(alpha);
      renderer.render(sculpture,sculptureCamera);
      pass(fx.cut.material,composite);
    }else renderer.render(sculpture,sculptureCamera);
    renderer.render(hatScene,sculptureCamera);
    u.frame.value=composite.texture;u.offset.value=displacement.read.texture;
    pass(present,null);
    if(cutting&&fx.cut.foreground.uniforms.sugar.value===2)pass(fx.cut.foreground,null);
    renderer.autoClear=true;
  }
  if(interaction.trail)changeMotion(interaction.trail);
  return {draw,reset,resetText:text.reset,changeMotion,switchFluid,bindKanji:m=>deform(m,warpKanji)};
}
