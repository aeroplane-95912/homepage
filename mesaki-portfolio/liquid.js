import * as T from 'three';

// Each recipe controls the path, pigment distribution and how the fluid breaks up.
export const families = ['墨流し','寄生体','酸と油','深海','腐食','内臓','幻視','重力異常','粘菌','崩壊'];
const recipes = [
  ['千枚の墨','151522 f5ead8 272227 cb4724','m=13.*v+3.*sin(5.*q.x); edge+=.14*sin(m*2.);'],
  ['孔雀の櫛','072535 07ae98 f6e474 17255c','m=7.*length(vec2(sin(q.x*5.),q.y+cos(q.x*4.)))+age; edge+=.23*cos(10.*q.x);'],
  ['ねじれる絹','38054b ff58bc ffffd7 2724ac','m=5.*sin(v*6.+s*3.)+q.x; edge*=.74+.3*cos(6.*s+time);'],
  ['魚の骨','210f11 ff5728 ffead1 16070c','m=4.*(abs(v)+s)+.55*cos(q.y*8.); edge+=.18*sin(20.*s+age*8.);'],
  ['渦の重ね刷り','042274 f7f5bf 12c9fb 4315aa','m=9.*length(fract(q*.92)-.5)+sin(5.*v); edge+=.14*cos(13.*m);'],

  ['瞳孔','1c0917 e33e2b fdeab3 110012','m=2.*cell+sin(5.*cell-time)*.3; shine+=.5*smoothstep(.42,.5,cell); cut=smoothstep(.08,.12,cell);'],
  ['百足','261720 ffb636 da2900 041c1e','m=3.*s+sin(v*5.); edge+=.5*pow(abs(cos(11.*s-time)),6.);'],
  ['吸盤','170927 e182f9 ffe4c4 5a0934','m=7.*cell; edge+=.32*cos(12.*cell); cut=smoothstep(.2,.24,cell);'],
  ['双子の幼生','0c1116 bdea21 7a33e7 f5ff9b','m=3.*v+s; edge=abs(edge-.6)*1.8+.08*cos(19.*s);'],
  ['針の群れ','030d1c fce8d0 9cf273 7c0638','m=s*4.+v*2.; edge+=.53*sin(s*41.+4.*v); cut=smoothstep(.02,.16,abs(sin(15.*s+time)));'],

  ['油膜','201335 2be9ec ef37fe fdff9b','m=1.2*noiseField+1.7*edge+age; shine+=.5*pow(abs(sin(19.*m)),12.);'],
  ['酸の泡','081623 b7fc00 fcff70 305d1a','m=cell+v; cut=smoothstep(.14+age*.38,.2+age*.38,cell); shine+=.5*exp(-50.*abs(cell-.2-age*.38));'],
  ['水銀','11141d f5f5f3 354462 b7d2f4','m=1.4*sin(q.y*5.+2.*noiseField)-v; shine+=.65*pow(abs(cos(m*3.14)),15.);'],
  ['蛍光の分離','110739 ff37bc b8ff05 3006bd','m=step(.5,noiseField)*.42+.35*v; edge+=.24*sin(9.*q.y); cut=smoothstep(.1,.2,abs(noiseField-.5)*3.);'],
  ['沸点','510a05 ffff05 fc5905 feefca','m=noiseField*4.+cell*2.-time; edge+=.32*cos(cell*9.-time*5.); shine+=.4*step(.8,noiseField);'],

  ['クラゲの傘','00072f 6bf9ff c289ff 09177f','m=length(q)*2.-age; edge+=.25*cos(angle*7.); cut=smoothstep(.1,.36,edge);'],
  ['深海のヒダ','0a0a32 2b7df5 94ffdf 031534','m=8.*sin(v*2.+s)+age; edge+=.3*sin(q.x*14.); shine-=.4*edge;'],
  ['発光プランクトン','05081f 094064 57ffd3 1145a5','m=.4*noiseField+cell; shine+=step(.89,grain); cut=smoothstep(.18,.37,grain+1.-edge);'],
  ['潮の反転','1b043b 007fd5 eaffde fe816e','m=4.*abs(v-.4*sin(3.*s+time)); edge+=.36*cos(s*3.+time);'],
  ['海溝','02051d 0c155f 53d6ef 031121','m=2.*log(abs(v)+.04)+age; cut=smoothstep(.12,.28,abs(v)); edge+=.15*noiseField;'],

  ['錆の侵食','1c1412 b45224 6df6ba 15423d','m=2.*noiseField+.3*grain; cut=smoothstep(age*.95,age*.95+.12,noiseField);'],
  ['溶けるネガ','000000 ffffff 2c164f d8f263','m=step(.48,noiseField)*.3+edge*.55; cut=smoothstep(.1,.2,abs(v+noiseField-.5));'],
  ['穴だらけの膜','240229 f67b3b d6ed75 9a1c3a','m=cell*2.+v; cut=smoothstep(.2,.26,cell-age*.34); edge+=grain*.18;'],
  ['焦げ跡','0c040c 3f1515 ff6c05 ffe898','m=edge*.63+.22*grain; edge+=.24*(grain-.5); shine+=.55*exp(-14.*abs(edge-.87));'],
  ['表皮剥離','240826 ffc9aa e03e62 800745','m=3.*sqrt(abs(v))+2.*noiseField; cut=step(.22+age*.5,fract(m)); edge+=.14*cos(s*7.);'],

  ['脈打つ管','190010 e71a37 ffcab4 4d0017','m=1.5*edge+.5*cos(s*4.-time*5.); edge*=1.+.28*sin(s*5.-time*6.);'],
  ['赤い神経','300000 d60138 ff8ab7 f3ffe0','m=7.*noiseField+s; cut=1.-smoothstep(.05,.2,abs(sin(5.*v+noiseField*8.)));'],
  ['腸の迷路','590e36 e26789 ffc8bc 440231','m=sin(s*3.+q.y)*1.5+v; edge=abs(edge-.47)*1.7+.28*sin(9.*s);'],
  ['肉の花','1b062c ff4851 ffdeac 740455','m=angle*1.91+edge*2.; edge+=.3*cos(12.*angle+edge*5.);'],
  ['血球','2d0016 ae022b fc725b 850816','m=1.7*cell; edge+=.22*cell; shine+=.22*sin(cell*11.); cut=1.-smoothstep(.48,.54,cell);'],

  ['万華の融解','ff3600 3700ff ffff00 f701d4','m=cos(angle*8.+age)*1.5+length(q); edge+=.19*cos(8.*angle);'],
  ['虹の断層','ed008f 4400f9 23ff9f fffc14','m=floor((v+noiseField)*19.)/7.+age; edge+=.18*sin(8.*q.x+time);'],
  ['曲がった市松','0c0813 f9ffe3 cdff34 550066','m=mod(floor(q.x*5.)+floor(q.y*5.),2.)*.38+.17*edge; edge+=.2*noiseField;'],
  ['残像の波紋','0b0040 ff61ee 43f8ff ffff20','m=9.*edge-time*2.; cut=smoothstep(.08,.28,abs(sin(m*2.)));'],
  ['無限回廊','260152 fc5321 4100e2 f6ff18','m=2.*log(.08+length(q))+.47*angle-time; edge+=.29*sin(angle*3.);'],

  ['溶岩の雨','170819 ff3b00 ffcc11 8d1313','m=q.x*3.+noiseField; edge+=.43*sin(q.x*7.)*age;'],
  ['逆噴射','091e51 f2ffda 11ffc4 6707dc','m=s*2.-age*5.+noiseField; edge+=.25*sin(s*10.); cut=smoothstep(.04,.14,fract(s*2.-age));'],
  ['黒い太陽','030014 6911fb ff502b fffa66','m=edge+sin(angle*4.+age)*.22; edge+=.22*cos(14.*angle); shine-=.77*(1.-smoothstep(.3,.65,edge));'],
  ['振り子','20160f f7563b f8edbb 18888c','m=v*3.+cos(s+time)*2.; edge+=.28*sin(q.x*3.-age*7.);'],
  ['液体のレンズ','131c69 8bf1ff ffbbe0 38226a','m=1./(.22+abs(v))+.42*cell; shine+=.5*pow(abs(cos(angle)),18.);'],

  ['胞子の巣','132511 b3ff38 ffe3a0 444e09','m=4.*cell+noiseField; cut=smoothstep(.04,.12,abs(cell-.29)); edge+=.27*cos(17.*cell);'],
  ['根の分岐','061a08 deff79 119f64 faf9c6','m=noiseField*2.; cut=1.-smoothstep(.04,.18,abs(noiseField-.5)); edge+=.2*sin(v*13.);'],
  ['菌糸網','120524 93edff f6f8eb 57258d','m=cell+age; cut=1.-smoothstep(.03,.13,seam); shine+=.33;'],
  ['カビの島','163739 69a612 edef48 65064b','m=floor(noiseField*8.)*.24+grain*.08; cut=smoothstep(.25,.29,noiseField-age*.26);'],
  ['増殖と破裂','090e23 30ff96 ed36be 461b9e','m=cell*3.-age*2.; cut=1.-smoothstep(.04,.14,abs(cell-fract(age*2.)*.58)); edge+=.19*grain;'],

  ['液晶漏れ','1d0026 b30aff ff3717 4ffefe','m=floor(q.y*18.)*.036+s+.27*noiseField; edge+=.28*sin(floor(q.y*29.)*11.);'],
  ['裂ける帯','ff7228 14133a fc65fd edfa24','m=2.*v+noiseField; cut=smoothstep(age*.78,age*.78+.06,fract(v*3.+noiseField));'],
  ['糖蜜の糸','231000 ff9f00 f7fa9a 86144c','m=3.*q.x+noiseField; edge+=.37*cos(q.x*15.+time); cut=1.-smoothstep(.18,.45,abs(sin(m*3.)));'],
  ['粉砕する鏡','282448 fbfdff 7972c9 1fe185','m=fract(5.*seam+cell+angle); cut=smoothstep(age*.3,age*.3+.04,seam); shine+=.4*step(.8,grain);'],
  ['全色の濁流','180342 fa284e 16ffc6 faff18','m=4.*noiseField+2.*cell+3.*sin(q.x*4.-q.y*3.+time); edge+=.38*sin(6.*m);']
];
export const liquids=recipes.map(([name],index)=>['C'+(61+index),name,families[Math.floor(index/5)]]);

// Local motion in brush radii, along and across the stroke, as pigment ages.
const drift = [
  (t,s)=>[-.35*t,.24*t*Math.sin(3*s+5*t)],
  (t,s)=>[.2*t, .48*t*Math.cos(7*s-4*t)],
  (t,s)=>[t*Math.sin(4*t),.4*t*Math.sin(s+10*t)],
  (t,s)=>[-.2*t,.32*t*Math.abs(Math.sin(6*s))],
  (t,s)=>[.5*t*Math.cos(4*s+7*t),.5*t*Math.sin(4*s+7*t)],

  (t,s)=>[.3*t*Math.sin(4*s),.42*t*Math.cos(2*s)],
  (t,s)=>[.6*t,.3*Math.sin(t*9)*Math.sin(s*3)],
  (t,s)=>[-.6*t*t,.45*t*Math.sin(5*s)],
  (t,s)=>[.1*t,t*Math.sin(2*s+8*t)*.6],
  (t,s)=>[t*t,.55*t*Math.sin(17*s)],

  (t,s)=>[.5*t*Math.cos(s),.35*t*Math.sin(3*s+t)],
  (t,s)=>[-.22*t,t*t*(.5+.25*Math.sin(s*7))],
  (t,s)=>[.45*Math.sin(t*5),.38*t*Math.cos(s*2)],
  (t,s)=>[.65*t*(t-.4),.45*t*Math.tanh(5*Math.cos(3*s))],
  (t,s)=>[.22*t*Math.sin(12*s),t*.45*Math.sin(9*s+10*t)],

  (t,s)=>[-.5*t,.85*t*t+.24*t*Math.sin(5*s)],
  (t,s)=>[.4*t*Math.cos(5*t),.4*Math.sin(3*t)*Math.sin(s)],
  (t,s)=>[.6*t*t*Math.sin(s*4),.65*t*Math.cos(7*s)],
  (t,s)=>[.7*Math.sin(5*t),.55*t*Math.sin(2*s-6*t)],
  (t,s)=>[0,-.9*t*t*Math.abs(Math.sin(s))],

  (t,s)=>[.1*t,.12*t*Math.sin(5*s)],
  (t,s)=>[-t*.5,.44*t*Math.sin(s*2-t*8)],
  (t,s)=>[t*.32*Math.cos(4*s),t*.22*Math.sin(s*10)],
  (t,s)=>[.35*t,.58*t*t*Math.cos(8*s)],
  (t,s)=>[-.7*t*t,t*.5*Math.sin(s*2.5)],

  (t,s)=>[.3*t*Math.cos(3*s-7*t),.18*t*Math.sin(6*s)],
  (t,s)=>[t*.42,t*t*Math.sin(8*s+t*6)*.76],
  (t,s)=>[-.28*t,.52*t*Math.sin(4*s-9*t)],
  (t,s)=>[.55*t*Math.cos(5*s),.55*t*Math.sin(5*s)],
  (t,s)=>[.73*t,.38*t*t*Math.cos(6*s-8*t)],

  (t,s)=>[t*.4*Math.cos(2*s+8*t),t*.67*Math.sin(2*s+8*t)],
  (t,s)=>[t*.28,t*.27*Math.round(2*Math.sin(3*s))],
  (t,s)=>[-.35*t,t*.5*Math.cos(3*s+t*4)],
  (t,s)=>[.5*t*Math.sin(t*11),.6*t*Math.sin(3*s-10*t)],
  (t,s)=>[-.8*t,t*.7*Math.sin(2*s-3*t)],

  (t,s)=>[.18*t*Math.sin(s*4),0],
  (t,s)=>[-.36*t*Math.cos(s*6),0],
  (t,s)=>[.35*t*Math.cos(s+t*8),.35*t*Math.sin(s+t*8)],
  (t,s)=>[0,.2*t*Math.sin(4*s)],
  (t,s)=>[.44*t*t*Math.cos(s),.32*t*Math.sin(3*s)],

  (t,s)=>[.33*t*Math.cos(8*s),.49*t*Math.sin(8*s)],
  (t,s)=>[.52*t,t*.54*Math.tanh(Math.sin(6*s)*4)],
  (t,s)=>[.23*t*Math.cos(s*6),.4*t*Math.sin(5*s-t*4)],
  (t,s)=>[-.2*t,.58*t*Math.cos(2*s)],
  (t,s)=>[t*.48*Math.sin(4*s),t*.68*Math.cos(4*s-t*6)],

  (t,s)=>[t*.36*Math.round(2*Math.sin(4*s)),0],
  (t,s)=>[.35*t*Math.sin(7*s),.54*t*Math.cos(7*s)],
  (t,s)=>[.33*t,-.65*t*t],
  (t,s)=>[-.5*t,.42*t*Math.sin(13*s)],
  (t,s)=>[.47*t*Math.cos(4*s+12*t),.62*t*Math.sin(6*s-t*9)]
];

const limit=32;
const fragment=`
varying vec2 uvp;
uniform vec4 path[${limit}];
uniform int count,mode;
uniform vec2 aspect;
uniform float time,radius;
uniform vec3 dyes[4];
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float hash(vec2 p){
  vec3 q=fract(p.xyx*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
vec3 pigment(float x){
  float t=fract(x)*4.;
  int i=int(t);
  return mix(dyes[i],dyes[(i+1)%4],smoothstep(.06,.94,fract(t)));
}
void main(){
  vec2 pos=uvp*aspect/radius;
  float d=100.,age=1.;
  vec2 center=vec2(0.),axis=vec2(1.,0.);
  int group=mode/5;
  int variant=mode-group*5;
  float k=float(variant);
  // Find the most recent wet stroke, interpolating age along fast pointer segments.
  vec2 prev=vec2(0.);
  float prevAge=0.;
  for(int i=0;i<${limit};i++){
    if(i>=count)break;
    vec4 tip=path[i];
    vec2 p=tip.xy*aspect/radius;
    float a=tip.z;
    if(group==7){
      if(variant==0)p.y-=a*a*(1.3+.6*sin(p.x*4.));
      if(variant==1)p.y+=a*a*1.8;
      if(variant==2)p=mix(p,path[count-1].xy*aspect/radius,a*a);
      if(variant==3)p.x+=sin(a*7.)*a;
      if(variant==4)p.y+=.5*sin(a*9.+p.x);
    }else if(group==1||group==5){
      p+=.18*sin(a*9.+p.yx*3.+k)*a;
    }else if(group==9){
      p+=a*a*vec2(sin(12.*p.y+k),cos(7.*p.x-k));
    }
    if(i==0||tip.w>.5){prev=p;prevAge=a;}
    vec2 ab=p-prev;
    float len2=dot(ab,ab);
    float f=clamp(dot(pos-prev,ab)/max(len2,.00001),0.,1.);
    vec2 nearPoint=mix(prev,p,f);
    float localAge=mix(prevAge,a,f);
    float distanceToStroke=length(pos-nearPoint)+.48*localAge;
    if(distanceToStroke<d){
      d=distanceToStroke;age=localAge;center=nearPoint;
      if(len2>.00001)axis=ab*inversesqrt(len2);
    }
    prev=p;prevAge=a;
  }
  if(d>2.25)discard;
  vec2 delta=pos-center;
  float phase=time*(.42+.12*k)+age*2.;
  vec2 q=pos+vec2(1.3,2.7)*float(mode);
  float n=noise(q*.96+phase*.23);
  q+=.46*vec2(noise(q*1.7+phase*.25),noise(q*1.7-phase*.31+4.))-.23;
  float angle=atan(delta.y,delta.x+.00001);
  float edge=length(delta)+.44*(n-.5);
  float s=dot(q,axis),v=dot(delta,vec2(-axis.y,axis.x));
  if(group==0){
    q+=.5*sin(q.yx*2.+phase);
    v+=.24*sin(s*3.2+phase+sin(s*2.))+.36*(n-.5);
  }else if(group==3){
    q.y+=.36*sin(2.*q.x-phase);
    v+=.4*sin(3.*s+phase);
  }else if(group==6){
    q=turn(2.*sin(phase+edge*2.))*delta;
    v+=.22*sin(s*4.+phase);
  }else if(group==9){
    q+=.53*sin(q.yx*2.5+phase+noise(q)*3.);
  }
  // Fold adjacent colours around vortices at progressively finer scales.
  for(int j=0;j<3;j++){
    vec2 grid=q*(1.+.38*float(j));
    vec2 local=fract(grid)-.5;
    float spin=(hash(floor(grid))-.5)*(6.+k*2.);
    float falloff=max(0.,1.-2.*length(local));
    q+=(turn(spin*falloff*falloff*(.7+age))-mat2(1.))*local;
    q+=.085*sin(q.yx*(3.+float(j)*3.)+phase);
  }
  float noiseField=.6*noise(q*2.)+.27*noise(q*5.)+.13*noise(q*13.);
  float grain=hash(floor(q*86.));
  float cell=2.,second=2.;
  vec2 cells=q*(1.65+k*.35);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 offset=vec2(x,y);
    vec2 key=floor(cells)+offset;
    vec2 node=.5+.32*sin(phase+6.28*vec2(hash(key),hash(key+11.)));
    float r=length(offset+node-fract(cells));
    second=min(second,max(r,cell));cell=min(cell,r);
  }
  float seam=second-cell;
  float m=0.,shine=0.,cut=1.;
  edge+=.34*(noiseField-.5);
  ${recipes.map((recipe,i)=>'if(mode=='+i+'){'+recipe[2]+'}').join('\n  ')}
  float decay=age*age;
  if(group==0)edge+=decay*.9;
  if(group==1)edge+=pow(age,4.)*1.25;
  if(group==2)edge+=decay*(1.6-cell);
  if(group==3)edge+=age*.6+decay*.44;
  if(group==4)edge+=decay*(1.5-noiseField);
  if(group==5)edge+=decay+.15*sin(13.*age);
  if(group==6)edge+=decay*(1.+.35*cos(9.*angle));
  if(group==7)edge+=age*age*age;
  if(group==8)edge+=decay*cell*2.;
  if(group==9)edge+=decay*(grain+.4);
  float alpha=(1.-smoothstep(.91,1.,edge))*cut*(1.-smoothstep(.82,1.,age));
  vec3 rgb=pigment(m+.035*sin(phase)+.05*grain);
  rgb+=shine+.13*exp(-36.*abs(edge-.86));
  gl_FragColor=vec4(clamp(rgb,0.,1.),alpha);
}`;

export function createInk(){
  const path=Array.from({length:limit},()=>new T.Vector4());
  const dyes=Array.from({length:4},()=>new T.Vector3());
  const uniforms={
    path:{value:path}, count:{value:0}, mode:{value:0}, aspect:{value:new T.Vector2()},
    radius:{value:.15}, time:{value:0}, dyes:{value:dyes}
  };
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 uvp;void main(){uvp=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:fragment
  });
  let samples=[],lastId='',penUp=true;
  function reset(){samples=[];penUp=true}
  function add(x,y,now){
    const last=samples.at(-1);
    if(last && !penUp && now-last.time<12 && samples.length>1 && !last.breakBefore){
      last.x=x;last.y=y;return;
    }
    const direction=last && !penUp ? Math.atan2(y-last.y,x-last.x) : 0;
    samples.push({x,y,time:now,direction,breakBefore:penUp});
    penUp=false;
  }
  function update(id,now,width,height,radius,duration){
    samples=samples.filter(p=>now-p.time<duration);
    if(!samples.length)return false;
    if(id!==lastId){
      const mode=Number(id.slice(1))-61;
      uniforms.mode.value=mode;
      recipes[mode][1].split(' ').forEach((hex,i)=>{
        const color=parseInt(hex,16);
        dyes[i].set(color>>16,(color>>8)&255,color&255).multiplyScalar(1/255);
      });
      lastId=id;
    }
    const count=Math.min(limit,samples.length);
    let index=-1;
    for(let i=0;i<count;i++){
      const next=Math.round(i*(samples.length-1)/Math.max(1,count-1));
      let split=false;
      while(index<next)if(samples[++index].breakBefore)split=true;
      const point=samples[next];
      const age=(now-point.time)/duration;
      const unit=radius*Math.min(width,height);
      const phase=(point.x*width+.8*point.y*height)/unit;
      const [along,across]=drift[uniforms.mode.value](age,phase);
      const cos=Math.cos(point.direction),sin=Math.sin(point.direction);
      const x=point.x+(along*cos-across*sin)*unit/width;
      const y=point.y+(along*sin+across*cos)*unit/height;
      path[i].set(x,y,age,split?1:0);
    }
    uniforms.count.value=count;
    uniforms.aspect.value.set(width,height).multiplyScalar(1/Math.min(width,height));
    uniforms.radius.value=radius;
    uniforms.time.value=now/1000;
    return true;
  }
  return {material,reset,add,update,leave(){penUp=true}};
}
