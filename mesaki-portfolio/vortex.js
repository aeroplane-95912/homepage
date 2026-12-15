import * as T from 'three';

const fragmentShader=`
varying vec2 uvp;
uniform sampler2D flow;
uniform vec2 aspect;
uniform float clock,spin,inward,twist,turbulence,scale,folds,saturation,brightness,warp;
uniform int shape,finish;
uniform vec3 dyes[5];

mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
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
vec3 dye(float t){
  float f=fract(t)*4.;
  int i=int(f);
  return mix(dyes[i],dyes[(i+1)%4],smoothstep(.04,.96,fract(f)));
}
void main(){
  vec2 p=(uvp-.5)*aspect;
  if(warp>0.)p-=texture2D(flow,uvp).xy*warp;
  float r=length(p);
  float angle=atan(p.y,p.x+1.e-7);
  // Logarithmic radius keeps the flow continuous from the corners to the pupil.
  float depth=log(max(.0002,r));
  float z=depth+clock*inward;
  float a=angle+z*twist-clock*spin;
  float phase=clock*(.32+.45*turbulence);
  float b=a*folds;
  float wave=sin(b+z*1.7);
  float bands=z*4.+.75*sin(b+phase*.35);
  float throat=1.;
  if(shape==1){
    bands=5.*z+2.3*cos(b+.3*sin(z*4.));
    a+=.18*sin(b+z*2.); wave=cos(b)*.8+sin(bands)*.55;
  }else if(shape==2){
    bands=6.*z+1.6*sin(b)+.65*sin(a*3.+z);
    wave=sin(bands)+.25*cos(b);throat=1.+.34*cos(bands);
  }else if(shape==3){
    wave=sin(b+.9*cos(3.*z))*cos(1.6*z)+.4*sin(2.*b);
    bands=wave*6.+z*2.; a+=.5*sin(z*2.);
  }else if(shape==4){
    bands=9.*z+sin(2.*a+z)*2.2+.45*cos(b);
    wave=sin(bands)+.36*cos(bands*.52+2.*a);throat=1.+.2*wave;
  }else if(shape==5){
    float tooth=pow(abs(sin(b*.5)),.38);
    bands=5.*z+9.*tooth;wave=sin(bands)*.6+1.-tooth*1.6;
    throat=1.+.45*wave;
  }else if(shape==6){
    bands=7.*z+sin(b)*.48;
    wave=cos(bands)+.5*sin(3.*b+z*2.);
    throat=.75+.48*sin(b+z);
  }else if(shape==7){
    float mirror=acos(clamp(cos(b),-1.,1.));
    a=mirror*.68+z*.6;
    bands=4.*z+mirror;wave=sin(bands)+.6*cos(3.*mirror);
  }else if(shape==8){
    a+=.75*sin(z*2.4+phase*.4);
    bands=z*3.+sin(a*2.+z)*1.4;
    wave=.65*sin(a*folds)+.47*sin(bands);
  }else if(shape==9){
    float fan=abs(fract(b/6.2831853)-.5)*2.;
    bands=5.*z+fan*5.;wave=fan*2.-1.+.45*cos(bands);
    throat=.65+.65*fan;
  }

  // Curl pigments in successively smaller eddies. Angular coordinates are periodic.
  vec2 q=vec2(cos(a),sin(a))*scale*throat;
  q+=.35*vec2(sin(z*2.),cos(z*2.7))+.13*vec2(sin(bands),wave);
  // Planar fields use moving Cartesian coordinates, with no singularity at center.
  if(shape>=10){
    float t=clock*inward;
    vec2 v=rot(.23*twist+.11*sin(clock*spin))*p*scale;
    v+=vec2(.19*t,.12*sin(t*.64));
    float x=v.x,y=v.y;
    float n=noise(v*2.7+vec2(0.,t*.15))-.5;
    float m=noise(v*5.1+vec2(n,t*.32))-.5;
    q=v+vec2(n,m)*.25;
    if(shape==10){
      q+=.18*sin(v.yx*3.+t)+.17*vec2(m,n);
      bands=3.*x+2.*y+n*4.+.6*sin(t+y*folds);
      wave=sin(bands)*.6+.5*m;
    }else if(shape==11){
      float curtain=x+sin(3.*y+t)*.085+.19*n;
      bands=curtain*folds*3.+.5*sin(y*7.+t);
      wave=sin(bands)*.63+.31*cos(curtain*28.+t)+.35*y;
      q=vec2(curtain*2.7,y*.34-t*.24);
    }else if(shape==12){
      vec2 cell=(v-vec2(.15*t,.18*t))*(1.3+.44*folds);
      float nearest=2.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 id=vec2(float(i),float(j));
        float seed=hash(floor(cell)+id);
        vec2 center=.5+.39*sin(vec2(5.,11.)*seed+t+vec2(0.,2.));
        nearest=min(nearest,length(fract(cell)-id-center));
      }
      bands=8.*nearest;wave=cos(bands*.82)+.3*n;
      q+=vec2(nearest*.5,.12*sin(bands));
    }else if(shape==13){
      float layer=y+.19*n+.047*m+.08*sin(4.*x+t);
      bands=layer*folds*3.4;
      wave=sin(bands)+.26*cos(bands*2.);
      q=vec2(x*.34,layer*2.);
    }else if(shape==14){
      bands=folds*(x+2.*y)+n*3.+t;
      wave=.55*sin(bands)+.52*cos(folds*(y-1.5*x)-t+m*3.);
      q+=.14*vec2(wave,sin(bands));
    }else{
      float ribbon=y+.21*sin(3.6*x+t)+.08*cos(x*6.-t)+n*.1;
      bands=folds*2.*ribbon;
      wave=.84*cos(bands)+.25*sin(bands*2.8+x);
      q=vec2(x*.4,ribbon*2.)+.07*wave;
    }
  }
  vec2 base=q;
  float strength=turbulence*(shape==9?.25:shape==7?.42:1.);
  for(int i=0;i<3;i++){
    float layer=float(i);
    vec2 grid=q*(1.4+layer*1.45)+vec2(3.1,7.2)+.23*vec2(sin(phase),cos(phase));
    vec2 local=fract(grid)-.5;
    float falloff=max(0.,1.-2.*length(local));
    float turn=(hash(floor(grid))-.5)*19.*falloff*falloff*(1.+.35*sin(phase+layer));
    q+=strength*((rot(turn)-mat2(1.))*local/(1.2+layer)+
        .092*sin(q.yx*(3.8+2.6*layer)+phase+layer));
  }
  float field=.6*noise(q*2.)+.27*noise(q*5.)+.13*noise(q*13.);
  float f=wave*.31+.16*sin(bands)+.38*(q.x-base.x)+.24*(field-.5);
  float separation=field+.19*wave+.06*sin(bands);
  float grad=max(.002,fwidth(separation));
  float cut=smoothstep(.5-grad,.5+grad,separation);
  float border=abs(separation-.5);
  float grain=hash(gl_FragCoord.xy);
  float contour=f*6.+field*2.;
  float ridge=sin(contour*6.2831853);
  float gleam=pow(max(0.,cos(f*12.+q.y*2.)),12.);
  vec3 color=dye(.42*cut+f+.075*sin(phase*.7)+.12);
  vec3 ground=dyes[4];
  if(finish==0){
    float inkBand=.38+.86*f+.07*cut+.085*sin(phase+q.y*2.);
    color=dye(inkBand);
    color=mix(ground,color,smoothstep(.055,.071+grad,border));
    color+=.036*(grain-.5)+.04*sin(contour*18.);
  }else if(finish==1){
    color=mix(dye(f+.2),ground,.36+.24*sin(7.*f+q.y));
    color+=.26*gleam+.075*cos(vec3(0.,2.,4.)+f*24.);
  }else if(finish==2){
    color=mix(dye(f+.26*field),ground,.24*grain);
    color+=.27*(grain-.5)+.07*(hash(floor(gl_FragCoord.xy*.43))-.5);
  }else if(finish==3){
    float ink=smoothstep(.73,.93,ridge);
    color=mix(dye(f+.13),ground,ink*.92);
    color=mix(color,dyes[0],.65*smoothstep(.88,.98,-ridge));
  }else if(finish==4){
    float metal=.5+.5*sin(10.*f+2.*sin(q.x*3.));
    color=mix(dyes[0],dye(metal*.46),smoothstep(.15,.68,metal));
    color+=ground*(.76*gleam+.46*pow(abs(ridge),16.));
  }else if(finish==5){
    color=mix(dye(.21+f*.73),dye(.47+.26*wave),.36);
    color=mix(color,ground,.19+.22*field)+.11*gleam;
  }else if(finish==6){
    color=dyes[int(clamp(floor(fract(f+cut*.28)*4.),0.,3.))];
    color=mix(color,ground,1.-smoothstep(.01,.026,border));
  }else if(finish==7){
    color=mix(color,dye(.36*ridge+field+.12*sin(bands)),.43);
    color+=.13*cos(23.*f+vec3(0.,2.,4.))+.28*gleam;
  }else if(finish==8){
    float filament=exp(-border*22.);
    color=mix(dyes[0],color,.35+.28*wave)+dyes[2]*filament*1.5+ground*gleam*.8;
  }else if(finish==10){
    float haze=.46*noise(q*1.7)+.29*noise(q*3.)+.25*field;
    float glow=pow(max(0.,1.-abs(haze-.67)*4.3),2.);
    color=mix(dyes[0],dyes[1],smoothstep(.22,.59,haze));
    color=mix(color,dyes[2],.86*smoothstep(.48,.75,haze));
    color+=glow*(dyes[3]*.42+dyes[4]*.38)*smoothstep(.1,.9,.5+.5*wave);
    color+=.035*(grain-.5)+.3*step(.999,grain);
  }else{
    float fibre=noise(vec2(f*230.,q.y*4.));
    color=mix(dye(f+.08*fibre),ground,.15*fibre);
    color+=.21*(fibre-.5)+.09*(grain-.5);
  }
  float light=dot(color,vec3(.2126,.7152,.0722));
  color=mix(vec3(light),color,saturation)*brightness;
  float pupil=smoothstep(.003,.14,r);
  float rim=1.-.23*smoothstep(.38,1.25,r);
  if(shape<10)color=mix(dyes[0]*.22,color*rim,pupil);
  gl_FragColor=vec4(clamp(color,0.,1.),1.);
}`;

export function createVortex(){
  const colors=Array.from({length:5},()=>new T.Vector3());
  const uniforms={aspect:{value:new T.Vector2()},flow:{value:null},dyes:{value:colors}};
  for(const key of ['clock','spin','inward','twist','turbulence','scale','folds','saturation','brightness','warp','shape','finish']){
    uniforms[key]={value:0};
  }
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 uvp;void main(){uvp=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader
  });
  function update(p,time,width,height,flow=null,warp=0){
    uniforms.aspect.value.set(width,height).multiplyScalar(1/Math.min(width,height));
    uniforms.clock.value=time;
    uniforms.flow.value=flow;
    uniforms.warp.value=warp;
    uniforms.spin.value=p.rotation;
    uniforms.inward.value=p.speed;
    uniforms.finish.value=p.texture;
    uniforms.saturation.value=p.saturation/100;
    uniforms.brightness.value=p.brightness/100;
    for(const key of ['twist','turbulence','scale','folds','shape'])uniforms[key].value=p[key];
    p.colors.forEach((hex,i)=>{
      const n=parseInt(hex,16);
      colors[i].set(n>>16,(n>>8)&255,n&255).multiplyScalar(1/255);
    });
    // A single shared material can be drawn repeatedly with different presets.
    material.uniformsNeedUpdate=true;
    return material;
  }
  return {material,update};
}
