import {edition as ed} from './edition.js';
import * as T from 'three';

// The floating-point trail stores the maximum remaining lifetime at each
// point. Eroding it in time makes the tail narrower than the leading tip.
export function createVeil(uniforms,vertexShader){
  uniforms.finish={value:new T.Vector4(ed.grain,Math.max(.1,ed.grainScale),ed.noise,ed.frequency)};
  uniforms.falloff={value:new T.Vector2(ed.contrast,ed.softness)};
  return new T.ShaderMaterial({
    uniforms,vertexShader,transparent:true,depthWrite:false,depthTest:false,
    fragmentShader:`
      varying vec2 uvp;
      uniform sampler2D trailMap;
      uniform vec2 metric;
      uniform vec3 paper;uniform vec4 finish;uniform vec2 falloff;
      uniform float clock,radius,halo,mist,paperOpacity;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        float grain=hash(floor(gl_FragCoord.xy/finish.y));
        vec2 v=2.*uvp-1.;
        float tide=noise(v*finish.w*2.1+vec2(.057,-.041)*clock);
        float fiber=noise(v*finish.w*26.+tide+vec2(-.19,.13)*clock);
        float shading=.12*falloff.x*pow(.5*dot(v,v),max(.3,1.3*falloff.y));
        vec3 surface=paper*(1.-shading+finish.z*(tide-.5+.20*(fiber-.5)))+finish.x*(grain-.5);
        vec2 p=uvp*metric/max(.015,radius);
        vec2 drift=vec2(clock*.53,-clock*.37);
        vec2 trail=texture2D(trailMap,uvp).rg;
        if(mist>.5){
          float a=trail.g;
          float d=1.-trail.r;
          float bloom=smoothstep(.03,.81,a);
          float fuzz=noise(p*4.+drift)-.5;
          float fleck=noise(p*15.-drift)-.5;
          d+=bloom*(.29*fuzz+.15*fleck+.10*(grain-.5));
          float width=.027+.53*pow(a,.74);
          float sigma=.023+.12*a+.19*bloom;
          float rim=exp(-pow(abs(d-width)/sigma,2.));
          float wash=1.-smoothstep(0.,width+sigma,d);
          float ink=mix(.36,.12,bloom)*wash+rim*(.56+.13*halo);
          ink*=1.-smoothstep(.28,1.,a);
          ink*=smoothstep(.02,.20,trail.r);
          ink*=1.+a*(.85*(grain-.5)+.52*fleck);
          gl_FragColor=vec4(surface,paperOpacity*(1.-clamp(ink,0.,1.)));
          return;
        }
        float age=trail.r;
        if(age<.001){gl_FragColor=vec4(surface,paperOpacity);return;}
        float rough=.15*(noise(p*2.8+drift)-.5)+.072*(noise(7.*p-drift)-.5)
                   +.041*(noise(17.*p+drift)-.5)+.019*(grain-.5);
        float d=age-.20+rough;
        float light=exp(-abs(d)*26.)*smoothstep(.002,.12,age);
        float dust=step(.979,grain)*smoothstep(.01,.07,age);
        vec3 edge=mix(surface,vec3(.86,.81,1.),light);
        edge+=halo*(.45*light+.22*dust);
        gl_FragColor=vec4(edge,paperOpacity*(1.-smoothstep(-.016,.046,d)));
      }`
  });
}
