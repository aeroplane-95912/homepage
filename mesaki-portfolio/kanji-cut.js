import * as T from 'three';

// Distances are fractions of the short edge. Speed is measured per second.
const count=12, fullSpeed=.78;
export const shapes=[
  // Name, lifetime in ms, pixel pitch, width multiplier
  ['液体ピクセル',320,.0056,1],['水滴レンズ',400,.003,1.13],
  ['渦巻き',450,.004,1.06],['角砂糖',340,.012,1.15],
  ['横裂き',265,.0045,.97],['気泡',480,.006,1.08],
  ['星芒',355,.003,1.08],['滴るインク',560,.004,1.03],
  ['六角結晶',370,.004,1.16],['紙の裂け目',390,.003,.96],
  ['同心波',520,.003,1],['砂の崩壊',450,.004,1.19]
];
export const palettes=[
  // Color at the outside of the trail and at its inner lip
  ['くすみ赤','b26868','f4bebb'],['琥珀','c85410','ffdc75'],
  ['レモン','a59e16','fffd83'],['若草','60a33d','ccff86'],
  ['翡翠','008d70','86ffd0'],['氷河','0089ac','a4f9ff'],
  ['群青','2637ae','7cafff'],['藤','7744be','dbb6ff'],
  ['桜','b35082','ffd1ec'],['真珠','838991','f7fbff'],
  ['夕暮れ','6233c0','ff8847'],['オーロラ','9e2dd1','60ffbf']
];
export const firstCut=101,lastCut=firstCut+shapes.length*palettes.length-1;
const vertexShader=`
varying vec2 uvp;
void main(){uvp=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const fragmentShader=`
varying vec2 uvp;
uniform sampler2D glyphs,depthMap,flow;
uniform vec2 metric;
uniform vec4 area,segments[${count}];
uniform vec2 stamps[${count}];
uniform float pixel,styleId,widthScale;
uniform vec3 outerTint,innerTint;
float hash(vec2 p){
  vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
void main(){
  vec2 p=uvp*metric,uvRead=uvp;
  float white=0.,inner=0.,outer=0.;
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
    float close=1.-smoothstep(.12,.7,age);
    float radius=(.012+.022*energy)*widthScale*close;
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
      vec2 q=radial-velocity*.11*fade;
      float angle=atan(q.y,q.x+1.e-7);
      float rim=length(q)-radius;
      float chips=0.,light=1.,band=.011;
      if(styleId==0.){
        rim=length(q+block*.78)-radius+pixel*(speck*1.18+line*.75);
        chips=fringe*(.45+speck);
      }else if(styleId==1.){
        bend=fringe*(normal*.022-velocity*.4);
        light=.46+.54*pow(.5+.5*dot(normal,vec2(-.6,.8)),4.);
        band=.005;
      }else if(styleId==2.){
        float spin=sin(3.*angle+108.*d-8.*age);
        rim+=radius*.23*spin;
        bend+=fringe*tangent*.039*close;
        light=.79+.32*spin;
      }else if(styleId==3.){
        vec2 b=abs(q+block);
        rim=max(b.x,b.y)-radius+pixel*.47*speck;
        chips=fringe;
        light=.5+step(.0,speck)*.6;
      }else if(styleId==4.){
        rim=length(q*vec2(.61,1.5))-radius*(1.+.82*line);
        bend.x+=line*.067*fringe;
        light=.7+.6*line;
        band=.006;
      }else if(styleId==5.){
        vec2 grid=p/.024;
        vec2 center=(floor(grid)+.5)*.024;
        float dotSize=.005+.005*hash(floor(grid));
        float bubbles=length(p-center)-dotSize;
        if(length(center-p+q)<radius*1.67)rim=min(rim,bubbles);
        bend+=(p-center)*fringe;
        band=.005;
      }else if(styleId==6.){
        float ray=pow(abs(cos(5.*angle+2.*age)),12.);
        rim-=radius*.65*ray;
        bend-=normal*ray*fringe*.031;
        light=.5+.75*ray;
        band=.005;
      }else if(styleId==7.){
        float run=.5+.5*sin(301.*p.x+sin(105.*p.x)*3.);
        float drip=run*run*age*.093;
        rim=min(rim,length(q+vec2(0.,drip))-radius*.91);
        bend.y-=drip*fringe;
      }else if(styleId==8.){
        float facet=mod(angle+age*.75+.523599,1.047198)-.523599;
        rim=length(q)*cos(facet)-radius;
        bend+=vec2(cos(angle-facet),sin(angle-facet))*.02*fringe;
        light=.55+.5*step(0.,sin(3.*(angle-facet)+.8));
        band=.004;
      }else if(styleId==9.){
        vec2 slash=vec2(q.x+q.y,q.x-q.y);
        rim=length(slash*vec2(.51,1.47))-radius+pixel*(1.6*speck+2.*line);
        bend+=fringe*vec2(.017,-.017)*sign(slash.y);
        band=.006;
      }else if(styleId==10.){
        float ring=cos(420.*rim-14.*age);
        bend+=normal*fringe*.012*ring;
        light=.62+.4*ring;
        band=.005;
      }else{
        rim=length(q+block)-radius*(1.+speck*.94);
        chips=fringe*(.7+speck);
        bend+=normal*.042*fringe*speck;
        light=.65+speck;
      }
      if(rim<0. && close>.03)discard;
      uvRead=uvp+(block*chips+vec2(line*.012*chips,0.)-bend)/metric;
      float edge=max(0.,rim);
      float glow=fade*light;
      white=glow*(1.-smoothstep(.0,band,edge))*(.86+.42*speck);
      inner=glow*exp(-edge*79.)*(.95+.38*speck);
      outer=glow*exp(-edge*39.)*(.93+.2*speck);
    }
  }
  vec4 ink=texture2D(glyphs,uvRead);
  if(ink.a<.005)discard;
  vec3 rgb=ink.rgb/ink.a;
  vec3 tint=mix(outerTint,innerTint,clamp(inner*1.34,0.,1.));
  rgb=mix(rgb,tint,clamp(outer*1.32,0.,1.))+vec3(white*.52);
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
  let lifetime,pitch;
  const uniforms={styleId:{value:0},widthScale:{value:1},
    outerTint:{value:new T.Color()},innerTint:{value:new T.Color()},
    glyphs:{value:layer.texture},depthMap:{value:layer.depthTexture},
    flow:{value:null},metric:{value:metric},area:{value:area},pixel:{value:0},
    segments:{value:segments},stamps:{value:stamps}};
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true});
  let previous=null,speed=0;
  const strokes=[];
  function leave(){previous=null;speed=0;}
  function reset(){leave();strokes.length=0;}
  function select(id){
    const index=id-firstCut,style=Math.floor(index/palettes.length);
    const [,outer,inner]=palettes[index%palettes.length];
    uniforms.styleId.value=style;
    [,lifetime,pitch,uniforms.widthScale.value]=shapes[style];
    uniforms.outerTint.value.set('#'+outer).convertLinearToSRGB();
    uniforms.innerTint.value.set('#'+inner).convertLinearToSRGB();
  }
  function move(point,now){
    const end={x:point.x*metric.x,y:point.y*metric.y,now};
    const start=previous;previous=end;
    if(!start||now<start.now){speed=0;return;}
    if(start.x===end.x&&start.y===end.y)return;
    // After idle, open at the new tip without cutting across the entire gap.
    const resumed=now-start.now>120;
    if(resumed)speed=0;
    const dt=Math.max(2,now-start.now);
    const v=Math.hypot(end.x-start.x,end.y-start.y)*1000/dt;
    speed+=(Math.min(3,v)-speed)*(1-Math.exp(-dt/23));
    // Any real motion opens the stroke. Speed controls its diameter.
    const power=.74+.26*T.MathUtils.smoothstep(speed,0,fullSpeed);
    const head=strokes[0];
    if(head&&now-head.start.now<16&&start===head.end){
      head.end=end;head.power=Math.max(head.power,power);
    }else strokes.unshift({start:resumed?end:start,end,power});
    if(strokes.length>count)strokes.pop();
  }
  function prepare(now,w,h,flow){
    const short=Math.min(w,h);
    metric.set(w/short,h/short);
    if(!strokes.length||now-strokes[0].end.now>=lifetime)return false;
    layer.setSize(w,h);
    uniforms.flow.value=flow;
    uniforms.pixel.value=Math.max(2/short,pitch);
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
  return {select,move,reset,leave,prepare,layer,material};
}
