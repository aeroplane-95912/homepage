import * as T from 'three';

// Distances are fractions of the short edge. Speed is measured per second.
const count=12, lifetime=290, threshold=.13, fullSpeed=.82;
const vertexShader=`
varying vec2 uvp;
void main(){uvp=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const fragmentShader=`
varying vec2 uvp;
uniform sampler2D glyphs,depthMap,flow;
uniform vec2 metric;
uniform vec4 area,segments[${count}];
uniform vec2 stamps[${count}];
uniform float pixel;
float hash(vec2 p){
  vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
void main(){
  vec2 p=uvp*metric,uvRead=uvp;
  float white=0.,pink=0.,red=0.;
  if(all(greaterThanEqual(p,area.xy))&&all(lessThanEqual(p,area.zw))){
    // Swept segments keep fast strokes continuous between pointer events.
    vec2 radial=vec2(0.),drag=vec2(0.);
    float age=1.,energy=0.,best=10.;
    for(int i=0;i<${count};i++){
      if(stamps[i].x>=1.)break;
      vec2 ab=segments[i].zw-segments[i].xy;
      vec2 ap=p-segments[i].xy;
      float along=clamp(dot(ap,ab)/max(dot(ab,ab),1.e-9),0.,1.);
      vec2 q=ap-along*ab;
      float a=stamps[i].x+.055*(1.-along);
      float score=length(q)+.041*a-.012*stamps[i].y;
      if(score<best){
        best=score;radial=q;age=a;energy=stamps[i].y;
        drag=ab/max(.008,length(ab));
      }
    }
    float fade=(1.-smoothstep(.07,1.,age))*energy;
    float radius=(.011+.022*energy)*(1.-smoothstep(.055,.58,age));
    float d=length(radial);
    if(d<.115 && fade>.001){
      vec2 cell=floor(p/pixel);
      float speck=hash(cell)-.5;
      float line=hash(vec2(cell.y,3.7))-.5;
      vec2 block=(cell+.5)*pixel-p;
      vec2 velocity=texture2D(flow,uvp).xy;
      velocity/=1.+length(velocity)*17.;
      vec2 normal=radial/max(.0001,d);
      vec2 tangent=vec2(-normal.y,normal.x);
      float fringe=fade*(1.-smoothstep(radius,radius+.058,d));
      // The near side stretches along the flick; the two flanks curl back.
      vec2 curl=tangent*dot(tangent,drag)*.014;
      vec2 bend=(normal*.014+drag*.008+velocity*.36-curl)*fringe;
      float rim=length(radial+block*.78-velocity*.13*fade)-radius;
      rim+=pixel*(speck*1.18+line*.75);
      float hole=smoothstep(.16,.65,energy)*(1.-smoothstep(.24,.56,age));
      if(rim+radius*(1.-hole)<0. && hole>.01)discard;
      float chips=fringe*(.45+speck);
      uvRead=uvp+(block*chips+vec2(line*.012*chips,0.)-bend)/metric;
      float edge=max(0.,rim);
      white=fade*(1.-smoothstep(.0,.010,edge))*(.86+.48*speck);
      pink=fade*exp(-edge*76.)*(.92+.52*speck);
      red=fade*exp(-edge*37.)*(.86+.3*speck);
    }
  }
  vec4 ink=texture2D(glyphs,uvRead);
  if(ink.a<.005)discard;
  vec3 rgb=ink.rgb/ink.a;
  rgb+=vec3(1.18,.045,.045)*red+vec3(.93,.12,.94)*pink+vec3(.6,1.,1.)*white;
  gl_FragColor=vec4(rgb,ink.a);
  #if __VERSION__ >= 300
    gl_FragDepth=texture2D(depthMap,uvRead).r;
  #endif
}`;

export function createCut(){
  const layer=new T.WebGLRenderTarget(1,1);
  layer.depthTexture=new T.DepthTexture(1,1);
  const segments=Array.from({length:count},()=>new T.Vector4());
  const stamps=Array.from({length:count},()=>new T.Vector2(1,0));
  const area=new T.Vector4(),metric=new T.Vector2();
  const uniforms={glyphs:{value:layer.texture},depthMap:{value:layer.depthTexture},
    flow:{value:null},metric:{value:metric},area:{value:area},pixel:{value:0},
    segments:{value:segments},stamps:{value:stamps}};
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true});
  let previous=null,speed=0;
  const strokes=[];
  function leave(){previous=null;speed=0;}
  function reset(){leave();strokes.length=0;}
  function move(point,now){
    const end={x:point.x*metric.x,y:point.y*metric.y,now};
    const start=previous;previous=end;
    if(!start||now-start.now>120||now<start.now){speed=0;return;}
    const dt=Math.max(2,now-start.now);
    const v=Math.hypot(end.x-start.x,end.y-start.y)*1000/dt;
    speed+=(Math.min(3,v)-speed)*(1-Math.exp(-dt/23));
    if(v<threshold*.55||speed<threshold)return;
    const power=T.MathUtils.smoothstep(speed,threshold,fullSpeed);
    if(power<.01)return;
    const head=strokes[0];
    if(head&&now-head.start.now<16&&start===head.end){
      head.end=end;head.power=Math.max(head.power,power);
    }else strokes.unshift({start,end,power});
    if(strokes.length>count)strokes.pop();
  }
  function prepare(now,w,h,flow){
    const short=Math.min(w,h);
    metric.set(w/short,h/short);
    if(!strokes.length||now-strokes[0].end.now>=lifetime)return false;
    layer.setSize(w,h);
    uniforms.flow.value=flow;
    uniforms.pixel.value=Math.max(3/short,.0056);
    area.set(10,10,-10,-10);
    for(let i=0;i<count;i++){
      const stroke=strokes[i];
      if(!stroke||now-stroke.end.now>=lifetime){stamps[i].x=1;break;}
      const {start:a,end:b,power}=stroke;
      segments[i].set(a.x,a.y,b.x,b.y);
      stamps[i].set((now-b.now)/lifetime,power);
      area.x=Math.min(area.x,a.x-.12,b.x-.12);
      area.y=Math.min(area.y,a.y-.12,b.y-.12);
      area.z=Math.max(area.z,a.x+.12,b.x+.12);
      area.w=Math.max(area.w,a.y+.12,b.y+.12);
    }
    return true;
  }
  return {move,reset,leave,prepare,layer,material};
}
