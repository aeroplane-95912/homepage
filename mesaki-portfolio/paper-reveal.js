import * as T from 'three';

// The floating-point trail stores the maximum remaining lifetime at each
// point. Eroding it in time makes the tail narrower than the leading tip.
export function createVeil(uniforms,vertexShader){
  return new T.ShaderMaterial({
    uniforms,vertexShader,transparent:true,depthWrite:false,depthTest:false,
    fragmentShader:`
      varying vec2 uvp;
      uniform sampler2D trailMap;
      uniform vec2 metric;
      uniform vec3 paper;
      uniform float clock,radius,halo;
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
        float grain=hash(gl_FragCoord.xy);
        vec3 surface=paper+.014*(grain-.5);
        vec2 p=uvp*metric/max(.015,radius);
        vec2 drift=vec2(clock*.53,-clock*.37);
        float age=texture2D(trailMap,uvp).r;
        if(age<.001){gl_FragColor=vec4(surface,1.);return;}
        float rough=.15*(noise(p*2.8+drift)-.5)+.072*(noise(7.*p-drift)-.5)
                   +.041*(noise(17.*p+drift)-.5)+.019*(grain-.5);
        float d=age-.20+rough;
        float light=exp(-abs(d)*26.)*smoothstep(.002,.12,age);
        float dust=step(.979,grain)*smoothstep(.01,.07,age);
        vec3 edge=mix(surface,vec3(.86,.81,1.),light);
        edge+=halo*(.45*light+.22*dust);
        gl_FragColor=vec4(edge,1.-smoothstep(-.016,.046,d));
      }`
  });
}
