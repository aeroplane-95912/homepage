import {createVortex} from './vortex.js';
import {createInk,liquids} from './liquid.js';
import {createTrail} from './trail-motion.js';
import * as T from 'three';
import {forestSettings as c} from './forest-settings.js';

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
  const message=document.createElement('canvas');
  const print=message.getContext('2d');
  const phrase='Live in the world.Love the world.';
  const font='bold 248px Arial, sans-serif';
  print.font=font;
  print.letterSpacing='-14px';
  const bounds=print.measureText(phrase);
  message.width=Math.ceil(bounds.width+100);
  message.height=320;
  print.font=font;
  print.letterSpacing='-14px';
  print.fillStyle='#121214';
  print.fillText(phrase,28,160+(bounds.actualBoundingBoxAscent-bounds.actualBoundingBoxDescent)/2);
  const words=new T.CanvasTexture(message);
  words.wrapS=T.RepeatWrapping;
  const line=new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,vertexShader:vertex,
    uniforms:{words:{value:words},span:{value:new T.Vector2()},positionX:{value:0}},
    fragmentShader:`varying vec2 uvp;
      uniform sampler2D words;
      uniform vec2 span;
      uniform float positionX;
      void main(){
        vec2 coord=(uvp-.5)*span+vec2(positionX,.5);
        if(coord.y<0.||coord.y>1.)discard;
        gl_FragColor=texture2D(words,coord);
      }`
  });
  let scroll=0;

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
    float coverage=1.-smoothstep(radius*.85,radius,d);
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
  const warpKanji={value:0},warpRing={value:0};
  function switchFluid(mode){
    fluid=mode;warpKanji.value=+(mode==='F02'||mode==='F03');warpRing.value=+(mode==='F02');
  }
  switchFluid(fluid);
  function deform(material,enabled){
    material.onBeforeCompile=shader=>{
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

  const label=document.createElement('canvas');label.width=2048;label.height=180;
  const ctx=label.getContext('2d');ctx.fillStyle='#777777';ctx.font='600 42px "LINE Seed JP"';ctx.textAlign='center';ctx.textBaseline='middle';
  for(let i=0;i<3;i++){ctx.strokeStyle='#777777';ctx.lineWidth=.6;ctx.strokeText(c.text,(i+.5)*label.width/3,90,label.width/3-40);ctx.fillText(c.text,(i+.5)*label.width/3,90,label.width/3-40);}
  const lettering=new T.CanvasTexture(label);
  const band=new T.Mesh(new T.CylinderGeometry(1,1,.50,160,12,true),
    new T.MeshBasicMaterial({map:lettering,transparent:true,alphaTest:.04,side:T.DoubleSide,depthWrite:false}));
  deform(band.material,warpRing);
  const ring=new T.Group();ring.add(band);ring.rotation.x=.36;
  const title=new T.Scene();title.add(ring);
  const camera=new T.PerspectiveCamera(35,1,.05,30);camera.position.z=3;

  let w=0,h=0,previous=null,queue=[],idleSeconds=Infinity;
  function reset(){queue=[];previous=null;idleSeconds=Infinity;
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
    resizeTrail();camera.aspect=w/h;camera.updateProjectionMatrix();reset();
  }
  hero.addEventListener('pointermove',event=>{
    if(!hero.classList.contains('neon') || hero.querySelector('canvas.hat-scene')?.hidden){previous=null;return;}
    const rect=hero.getBoundingClientRect();
    const point=new T.Vector2((event.clientX-rect.left)/rect.width,1-(event.clientY-rect.top)/rect.height);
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
    if(previous){const delta=point.clone().sub(previous.point).multiply(u.metric.value);
      const speed=delta.length()/Math.max(.008,(event.timeStamp-previous.time)/1000);
      if(delta.lengthSq()>0){queue.push([previous.point,point,delta.multiplyScalar(c.strength*(.45+Math.min(1.7,speed))) ]);idleSeconds=0;}
    }previous={point,time:event.timeStamp};
  });
  hero.addEventListener('pointerleave',()=>{previous=null;customTrail?.leave();ink?.leave();});
  function step(dt,elapsed){
    u.elapsed.value=elapsed/interaction.recovery;swapPass(ageTrail,trail);
    u.dt.value=dt;
    const idle=idleSeconds;
    u.drive.value=Math.exp(-idle*10);
    u.restore.value=c.displacementDecay + 4.6/interaction.recovery*smooth(idle,0,interaction.recovery*.4);
    swapPass(advect,velocity);
    for(const [a,b,f] of queue){u.from.value=a;u.to.value=b;u.force.value=f;u.radius.value=interaction.radius/100;swapPass(injection,velocity);swapPass(stampTrail,trail);}
    queue=[];
    pass(getCurl,curl,velocity.read);u.omega.value=curl.texture;swapPass(confine,velocity);
    pass(getDiv,divergence,velocity.read);u.rhs.value=divergence.texture;
    for(let i=0;i<c.pressureIterations;i++)swapPass(jacobi,pressure);
    u.source.value=velocity.read.texture;swapPass(project,velocity,pressure.read);
    u.source.value=displacement.read.texture;swapPass(transport,displacement,velocity.read);
  }
  function draw(t,delta,world,worldCamera,still=false,sculpture,sculptureCamera,changed,hatScene){
    if(w!==hero.clientWidth||h!==hero.clientHeight)resize();
    if(Number.isFinite(idleSeconds)&&!still&&delta>0){
      step(Math.min(delta,.065),delta);
      idleSeconds+=delta;
      if(idleSeconds>=interaction.recovery)reset();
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
      paper.set(1-19*warmth/255,1-22*warmth/255,1-29*warmth/255);
      if(interaction.vortex){
        const warp=fluid==='F01' ? .72 : 0;
        pass(vortex.update(interaction.vortex,t,w,h,u.offset.value,warp),composite);
        if(u.useTrail.value)pass(stampOverlay,composite);
      }else{
        pass(background,composite);
      }
      if(interaction.trail && !u.useTrail.value &&
         ink.update(interaction.trail,performance.now(),w,h,interaction.radius/100,interaction.recovery*1000)){
        pass(ink.material,composite);
      }
      const em=Math.min(w*.17,h*.33)*interaction.typeSize/100;
      const pixels=message.width*em/248;
      scroll=(scroll+delta*.063*w/pixels*interaction.marquee/100)%1;
      line.uniforms.span.value.set(w/pixels,h/(message.height*em/248));
      line.uniforms.positionX.value=.15+scroll;
      pass(line,composite);
    }else{
      renderer.setClearColor(0xffffff);renderer.clear();renderer.setClearColor(0);
    }
    renderer.clearDepth();renderer.render(world,worldCamera);
    if(worldCamera!==sculptureCamera)renderer.clearDepth();
    renderer.render(sculpture,sculptureCamera);renderer.render(hatScene,sculptureCamera);
    if(t>=c.cylinder){
      const slide=1-(1-Math.min(1,(t-c.cylinder)/(c.complete-c.cylinder)))**3;
      const span=sculptureCamera.aspect;
      ring.position.set((1-slide)*span*.57,0,-(1-slide)*1.5);
      ring.scale.setScalar(span*c.diameter*.5);
      // Start with only the mirrored back arc, then open the front arc.
      band.material.clippingPlanes=clipPlanes;
      clipPlanes[0].constant=ring.position.z+ring.scale.x*(slide*2.18-1.02);
      band.rotation.y=-t*Math.PI*2/c.revolution+(1-slide)*1.8;
      renderer.render(title,sculptureCamera);
    }
    u.frame.value=composite.texture;u.offset.value=displacement.read.texture;
    pass(present,null);renderer.autoClear=true;
  }
  const clipPlanes=[new T.Plane(new T.Vector3(0,0,-1),4)];
  renderer.localClippingEnabled=true;
  if(interaction.trail)changeMotion(interaction.trail);
  return {draw,reset,changeMotion,switchFluid,bindKanji:m=>deform(m,warpKanji)};
}
