import {sugars,sugarShader} from './sugar.js?v=67';
import * as T from 'three';

// Distances are fractions of the short edge. Speed is measured per second.
const count=26, fullSpeed=.78;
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
  ['夕暮れ','6233c0','ff8847'],['オーロラ','9e2dd1','60ffbf'],
  ['青竹','005639','73ff8c'],['抹茶','49631b','e5fda1'],
  ['蛍光ライム','30d900','eaff52'],['深海ミント','002e48','19ffb4'],
  ['菖蒲','331456','995aff'],['薄紫','70639e','f5deff'],
  ['青紫','2602aa','ab94ff'],['赤紫','570663','ff78db'],
  ['紫と若葉','7615cd','baff44'],['緑と藤','00683a','e395ff'],
  ['夜光','2b0552','36ff6c'],['孔雀','00cc83','782aff'],
  ['紅と桃','fa2643','ff49cd'],['藍と翡翠','3213a0','36ffc5'],
  ['菫と青磁','973dca','85fbc9'],['緑と紫電','05ae67','b168ff'],
  ['深緑と青氷','006a59','74eaff'],['茄子と黄緑','51208b','bdf762'],
  ['紺と藤','211e69','dbabff'],['青竹と薄紅','149977','ffadcc'],
  ['葡萄とミント','9506d2','29ffc9'],['松葉と紫','458814','875cff'],
  ['菖蒲とレモン','8e29df','ecff72'],['黒緑と真珠','00563b','d8fff1']
];
export const firstCut=101,lastCut=firstCut+shapes.length*palettes.length-1;
// IDs are grouped in banks of twelve colors to keep K101–K244 stable.
const bank=12, span=shapes.length*bank;
export function cutId(shape,color){
  return firstCut+Math.floor(color/bank)*span+shape*bank+color%bank;
}
export function cutParts(id){
  const index=id-firstCut;
  return {shape:Math.floor(index%span/bank),color:Math.floor(index/span)*bank+index%bank};
}
export const responses=['従来','糸を引く','ばねの反動','広がる波紋','ゼリーの揺れ','双子の渦','細かな震え','とろけ落ちる','膨張と収縮','流線の分離','マーブリング'];
const wakeMs=720;
const vertexShader=`
varying vec2 uvp;
void main(){uvp=uv;gl_Position=vec4(position.xy,0.,1.);}`;
// Screen-space fragments continue past the cut, over every 3D layer.
const afterglow=`
varying vec2 uvp;
uniform sampler2D glyphs;
uniform vec2 metric,stamps[${count}];
uniform vec4 area,segments[${count}];
uniform vec3 outerTint,innerTint;
uniform float pixel;
float randCell(vec2 p){
  vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
void main(){
  vec2 p=uvp*metric;
  if(any(lessThan(p,area.xy))||any(greaterThan(p,area.zw)))discard;
  float stepSize=pixel*.79;
  vec2 cell=floor(p/stepSize),c=(cell+.5)*stepSize;
  float seed=randCell(cell),age=1.,best=1.,contact=0.;
  for(int i=0;i<${count};i++){
    if(stamps[i].y<=0.)break;
    vec2 a=segments[i].xy,d=segments[i].zw-a;
    float t=clamp(dot(c-a,d)/max(dot(d,d),1e-8),0.,1.);
    vec2 q=a+t*d;
    float dist=length(c-q);
    if(dist>.17)continue;
    float score=dist+.024*stamps[i].x;
    if(score<best){best=score;age=stamps[i].x+.045*(1.-t);}
    // Probe along the stroke so fast sweeps crossing narrow strokes still register.
    vec2 back=d/max(length(d),1e-5);
    for(int k=0;k<4;k++){
      vec2 hit=q-back*min(.033*float(k),length(q-a));
      float weight=1.-smoothstep(.055,.17,length(hit-c));
      contact=max(contact,texture2D(glyphs,hit/metric).a*weight);
      if(all(equal(hit,a)))break;
    }
  }
  if(contact<.01||age>=1.)discard;
  float life=1.-smoothstep(.12,1.,age);
  float r=max(0.,best-.024*age)/(.016+.027*life);
  float glow=exp(-2.8*r*r);
  float crystal=step(seed,glow*.58*life)*(.55+.45*randCell(cell+9.));
  vec3 tint=mix(outerTint,innerTint,glow*(1.-age)*.76);
  gl_FragColor=vec4(mix(tint,vec3(1.),crystal*.38),contact*life*(.30*glow+.66*crystal));
}`;

const fragmentShader=`
varying vec2 uvp;
uniform sampler2D glyphs,depthMap,flow;
uniform vec2 metric;
uniform vec4 area,segments[${count}];
uniform vec2 stamps[${count}];
uniform float pixel,styleId,widthScale,response,lifeSeconds;
uniform vec2 motionAxis;
uniform vec3 outerTint,innerTint;
float hash(vec2 p){
  vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
${sugarShader}
// x follows the stroke. y is the signed distance across it. The damped
// response continues after the shorter cut mask has closed.
vec2 liquid(vec2 r,vec2 axis,vec2 flowUV,float seconds,float power){
  vec2 across=vec2(-axis.y,axis.x);
  float x=dot(r,axis),y=dot(r,across),d=length(r);
  vec2 n=r/max(.001,d);
  float t=seconds;
  float weight=power*(1.-smoothstep(.022,.157,d))*(1.-smoothstep(.23,.72,t));
  vec2 pull=vec2(0.);
  if(response==1.){
    float strand=exp(-abs(y)*28.);
    pull=(axis*(.018+.073*strand)-across*y*.32)*exp(-5.*t);
  }else if(response==2.){
    pull=axis*.079*cos(29.*t-8.*d)*exp(-5.6*t);
  }else if(response==3.){
    float wave=(d-.51*t);
    pull=n*.029*cos(112.*wave)*exp(-abs(wave)*13.)+axis*.02*exp(-11.*t);
  }else if(response==4.){
    vec2 jelly=axis*cos(19.*t-d*14.)+across*.73*sin(25.*t-19.*d);
    pull=(jelly*.044+n*.018*sin(34.*t))*exp(-3.9*t);
  }else if(response==5.){
    vec2 a=r-across*.044,b=r+across*.044;
    vec2 swirl=a*exp(-dot(a,a)*330.)-b*exp(-dot(b,b)*330.);
    pull=vec2(-swirl.y,swirl.x)*1.66*exp(-3.8*t);
  }else if(response==6.){
    float tremor=sin(74.*t+72.*x+sin(y*78.));
    pull=(axis*(.025+.013*cos(t*57.-y*104.))+across*.021*tremor)*exp(-4.5*t);
  }else if(response==7.){
    float thread=.5+.5*sin(191.*r.x+1.7*cos(83.*r.x));
    pull=axis*.038*exp(-12.*t)-vec2(0.,1.)*(.22+.78*thread)*t*.68*exp(-4.*t);
  }else if(response==8.){
    pull=(n*.047*cos(22.*t)+axis*.014)*exp(-3.2*t);
  }else if(response==9.){
    float strip=sin(146.*y+23.*t+sin(63.*x-16.*t));
    pull=(axis*(.024+.027*strip)+across*.009*cos(x*121.+t*26.))*exp(-4.2*t);
  }else{
    vec2 marble=r*57.+flowUV*24.;
    marble+=sin(marble.yx+vec2(7.,-9.)*t);
    pull=(axis*.022+flowUV*.65+.021*sin(marble+sin(marble.yx*1.7)))*exp(-3.6*t);
  }
  return weight*pull;
}
void main(){
  vec2 p=uvp*metric,uvRead=uvp;
  vec4 ember=vec4(0.);
  float fleck=0.;
  float white=0.,inner=0.,outer=0.;
  if(all(greaterThanEqual(p,area.xy))&&all(lessThanEqual(p,area.zw))){
    // Swept segments keep fast strokes continuous between pointer events.
    vec2 radial=vec2(0.),drag=vec2(0.);
    float age=1.,energy=0.,best=10.;
    vec2 axisSum=vec2(0.),origin=vec2(0.);
    float total=0.,elapsed=0.;
    for(int i=0;i<${count};i++){
      if(stamps[i].y<=0.)break;
      vec2 ab=segments[i].zw-segments[i].xy;
      vec2 ap=p-segments[i].xy;
      float along=clamp(dot(ap,ab)/max(dot(ab,ab),1.e-9),0.,1.);
      vec2 q=ap-along*ab;
      float a=stamps[i].x+.055*(1.-along);
      if(response>0.){
        // Smooth neighbouring impulses, including opposing directions on a turn.
        float w=exp(-dot(q,q)*415.-a*lifeSeconds*12.);
        axisSum+=ab*(w/max(.001,length(ab)));
        origin+=q*w;elapsed+=a*w;total+=w;
      }
      float score=length(q)+.041*a-.012*stamps[i].y;
      if(score<best){
        best=score;radial=q;age=a;energy=stamps[i].y;
        drag=ab/max(.008,length(ab));
      }
    }
    float cutAge=cutPhase(age);
    float fade=(1.-smoothstep(.07,1.,cutAge))*energy;
    float close=1.-smoothstep(.12,.7,cutAge);
    float radius=(.012+.022*energy)*widthScale*close;
    float d=length(radial);
    if(d<.16 && (response>0.||fade>.001||(sugar==2.&&age<1.))){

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
      if(response>0. && total>.000000001){
        vec2 dir=axisSum/total;
        dir=length(dir)>.08?normalize(dir):motionAxis;
        vec2 tug=liquid(origin/total,dir,velocity,lifeSeconds*elapsed/total,energy);
        bend+=tug;
        // Let the lip follow the pull without moving the hole off the cursor.
        rim-=dot(normal,tug)*.16*close;
      }
      if(sugar>0.){
        sugarCut(p,q,drag,age,(.012+.022*energy)*widthScale,fade,bend,rim,chips,ember);
      }else if(rim<0. && close>.03){
        if(styleId!=3. && styleId!=11.)discard;
        // Smaller, separated pieces of the stroke survive inside the cut.
        bool cube=styleId==3.;
        float pitch=pixel*(cube?.64:.9);
        vec2 grid=(p-velocity*.055*fade-bend*.09)/pitch;
        vec2 piece=floor(grid);
        float seed=hash(piece+17.);
        float depth=clamp(-rim/max(.001,radius),0.,1.);
        float density=mix(cube?.43:.51,.105,depth);
        vec2 local=abs(fract(grid)-.5);
        float side=mix(.21,.46,hash(piece+29.));
        if(seed>density || max(local.x,local.y)>side)discard;
        fleck=.36+.64*hash(piece+44.);
      }
      uvRead=uvp+(block*chips+vec2(line*.012*chips,0.)-bend)/metric;
      if(fleck>0.)uvRead=uvp-bend*.18/metric;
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
  if(sugar>0.)rgb=sugarLight(rgb,ember);
  else{
    vec3 tint=mix(outerTint,innerTint,clamp(inner*1.34,0.,1.));
    rgb=mix(rgb,tint,clamp(outer*1.32,0.,1.))+vec3(white*.52);
    if(fleck>0.)rgb=mix(outerTint,innerTint,fleck)+.13*white;
  }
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
  const uniforms={sugar:{value:0},response:{value:0},lifeSeconds:{value:0},motionAxis:{value:new T.Vector2(1,0)},
    styleId:{value:0},widthScale:{value:1},
    outerTint:{value:new T.Color()},innerTint:{value:new T.Color()},
    glyphs:{value:layer.texture},depthMap:{value:layer.depthTexture},
    flow:{value:null},metric:{value:metric},area:{value:area},pixel:{value:0},
    segments:{value:segments},stamps:{value:stamps}};
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true});
  const foreground=new T.ShaderMaterial({vertexShader,fragmentShader:afterglow,uniforms,
    transparent:true,depthTest:false,depthWrite:false});
  let previous=null,speed=0;
  const strokes=[];
  function leave(){previous=null;speed=0;}
  function reset(){leave();strokes.length=0;}
  function select(id,sugar=0){
    const {shape:style,color}=cutParts(id);
    const [,outer,inner]=palettes[color];
    uniforms.styleId.value=style;
    uniforms.sugar.value=style===3?sugar:0;
    const preset=uniforms.sugar.value?sugars[sugar]:shapes[style];
    [lifetime,pitch,uniforms.widthScale.value]=preset.slice(-3);
    uniforms.lifeSeconds.value=lifetime/1000;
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
    else uniforms.motionAxis.value.set(end.x-start.x,end.y-start.y).normalize();
    const dt=Math.max(2,now-start.now);
    const v=Math.hypot(end.x-start.x,end.y-start.y)*1000/dt;
    speed+=(Math.min(3,v)-speed)*(1-Math.exp(-dt/23));
    // Any real motion opens the stroke. Speed controls its diameter.
    const power=.74+.26*T.MathUtils.smoothstep(speed,0,fullSpeed);
    const head=strokes[0];
    if(head&&now-head.start.now<(uniforms.sugar.value?26:16)&&start===head.end){
      head.end=end;head.power=Math.max(head.power,power);
    }else strokes.unshift({start:resumed?end:start,end,power});
    if(strokes.length>(uniforms.sugar.value?count:12))strokes.pop();
  }
  function prepare(now,w,h,flow){
    const short=Math.min(w,h);
    metric.set(w/short,h/short);
    const duration=uniforms.response.value?wakeMs:lifetime;
    if(!strokes.length||now-strokes[0].end.now>=duration)return false;
    layer.setSize(w,h);
    uniforms.flow.value=flow;
    uniforms.pixel.value=Math.max(2/short,pitch);
    area.set(10,10,-10,-10);
    for(let i=0;i<count;i++){
      const stroke=strokes[i];
      if(!stroke||now-stroke.end.now>=duration){stamps[i].y=0;break;}
      const {start:a,end:b,power}=stroke;
      segments[i].set(a.x,a.y,b.x,b.y);
      stamps[i].set((now-b.now)/lifetime,power);
      area.x=Math.min(area.x,a.x-.17,b.x-.17);
      area.y=Math.min(area.y,a.y-.17,b.y-.17);
      area.z=Math.max(area.z,a.x+.17,b.x+.17);
      area.w=Math.max(area.w,a.y+.17,b.y+.17);
    }
    return true;
  }
  function setResponse(index){uniforms.response.value=index;}
  return {select,setResponse,move,reset,leave,prepare,layer,material,foreground};
}
