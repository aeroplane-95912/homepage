import * as T from 'three';
import {mergeGeometries} from './vendor/three/utils/BufferGeometryUtils.js';

// One uninterrupted centreline for each letter, with depth at crossings.
const strokes={
  M:[[-.49,-.46,.04],[-.48,.18,-.04],[-.37,.49,-.10],[-.21,.38,-.09],[0,-.14,.09],[.21,.38,.08],[.37,.49,.03],[.48,.18,-.05],[.49,-.46,-.09]],
  E:[[.34,.35,-.05],[.12,.50,-.09],[-.21,.44,-.13],[-.34,.22,-.12],[-.17,.02,-.11],[.17,-.075,0],[.29,.03,.07],[.14,.12,.13],[-.17,.02,.14],[-.36,-.20,.08],[-.22,-.44,0],[.12,-.49,-.04],[.36,-.33,.02]],
  S:[[.31,.34,.05],[.09,.50,.02],[-.22,.44,-.05],[-.33,.22,-.11],[-.14,.055,-.08],[.16,-.04,.05],[.34,-.23,.12],[.19,-.46,.09],[-.12,-.49,0],[-.35,-.31,-.07]],
  A:[[-.43,-.41,.01],[-.31,.01,-.10],[-.13,.41,-.08],[0,.50,0],[.14,.40,.06],[.35,-.05,.12],[.42,-.43,.05],[.21,-.47,-.045],[-.17,-.19,-.15],[-.14,-.085,-.13],[.15,-.08,.01],[.18,-.19,.10],[-.23,-.49,.16]],
  K:[[-.36,.48,-.03],[-.38,-.24,-.085],[-.31,-.48,.005],[-.22,-.29,.11],[-.14,.015,.14],[.22,.46,.10],[.36,.46,-.02],[.24,.25,-.13],[-.095,.015,-.14],[.08,-.19,-.08],[.36,-.47,.075]],
  I:[[-.10,.38,-.06],[.01,.50,0],[.12,.36,.08],[.09,-.34,.08],[-.02,-.50,.01],[-.13,-.35,-.08]],
  O:Array.from({length:24},(_,i)=>[.39*Math.cos(i*Math.PI/12),.50*Math.sin(i*Math.PI/12),.095*Math.sin(i*Math.PI/6)]),
  U:[[-.37,.46,-.07],[-.38,-.08,-.04],[-.31,-.36,.035],[-.065,-.50,.10],[.20,-.43,.11],[.36,-.15,.055],[.38,.46,-.04]]
};

function sculpt(letter){
  const points=strokes[letter].map(p=>new T.Vector3(...p));
  const closed='AIO'.includes(letter);
  const path=new T.CatmullRomCurve3(points,closed,'centripetal');
  const radius=.089,steps=176,sides=32;
  const tube=new T.TubeGeometry(path,steps,radius,sides,closed);
  const pos=tube.attributes.position;
  // Round the four edges of the section and twist it along the stroke.
  for(let i=0;i<=steps;i++){
    const u=i/steps,center=path.getPointAt(u);
    const twist=.52*Math.sin(u*2*Math.PI);
    for(let j=0;j<=sides;j++){
      const a=j/sides*2*Math.PI;
      const c=Math.cos(a),s=Math.sin(a);
      const r=radius/(c**8+s**8)**.125; 
      const x=r*c,y=r*s*.92;
      const point=center.clone().addScaledVector(tube.normals[i],y*Math.sin(twist)-x*Math.cos(twist))
        .addScaledVector(tube.binormals[i],x*Math.sin(twist)+y*Math.cos(twist));
      pos.setXYZ(i*(sides+1)+j,point.x,point.y,point.z);
    }
  }
  const parts=[tube];
  tube.computeVertexNormals();
  for(let i=0;i<=steps;i++){
    const j=i*(sides+1),n=tube.attributes.normal;
    const v=new T.Vector3().fromBufferAttribute(n,j).add(new T.Vector3().fromBufferAttribute(n,j+sides)).normalize();
    for(const k of [j,j+sides])n.setXYZ(k,v.x,v.y,v.z);
  }
  if(!closed)for(const i of [0,steps]){
    const cap=new T.CircleGeometry(radius,sides);
    const center=path.getPointAt(i/steps);
    cap.attributes.position.setXYZ(0,center.x,center.y,center.z);
    for(let j=0;j<=sides;j++)cap.attributes.position.copyAt(j+1,pos,i*(sides+1)+(i?sides-j:j));
    cap.computeVertexNormals();parts.push(cap);
  }
  const geo=mergeGeometries(parts);
  return geo.center().scale(.86,.86,.86);
}

function graphite(){
  return new T.ShaderMaterial({
    transparent:true,uniforms:{opacity:{value:1}},
    vertexShader:`
      varying vec3 n,local;
      varying float distanceZ;
      void main(){
        local=position;
        n=normalMatrix*normal;
        vec4 p=modelViewMatrix*vec4(position,1.);
        distanceZ=-p.z;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 n,local;
      varying float distanceZ;
      uniform float opacity;
      float grain(vec3 p){
        p=fract(p*.1031);
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float grit(vec3 p){
        vec3 v=floor(p), f=smoothstep(vec3(.12),vec3(.88),fract(p));
        vec3 x=vec3(1,0,0),y=x.zxy,z=x.yzx;
        return mix(mix(mix(grain(v),grain(v+x),f.x),mix(grain(v+y),grain(v+y+x),f.x),f.y),
                   mix(mix(grain(v+z),grain(v+z+x),f.x),mix(grain(v+z+y),grain(v+z+y+x),f.x),f.y),f.z)-.5;
      }
      void main(){
        vec3 normal=normalize(n);
        float diffuse=dot(normal,normalize(vec3(-.5,.8,.55)));
        float softbox=pow(max(0.,dot(normal,normalize(vec3(-.32,.45,1.)))),9.);
        float grey=.325+.192*diffuse+.06*normal.z+.26*softbox;
        grey+=.11*pow(1.-abs(normal.z),3.);
        float speck=grit(local*69.)+.68*grit(local*135.);
        grey+=.22*speck+.095*(grain(floor(local*151.))-.5);
        grey=mix(grey,.63,smoothstep(3.,13.,distanceZ));
        gl_FragColor=vec4(vec3(grey)*vec3(1.,.991,.975),opacity);
      }`
  });
}

export function createLatinFlight(){
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(2*Math.atan(.5)*180/Math.PI,1,.04,44);
  const meshes=new Map();
  const random=T.MathUtils.seededRandom;
  random(1759);
  const letters=Array.from('MESAKISOSUKE',(ch,i)=>{
    if(!meshes.has(ch))meshes.set(ch,sculpt(ch));
    const mesh=new T.Mesh(meshes.get(ch),graphite());
    scene.add(mesh);
    const theta=i*2.4+.5*random();
    const axis=new T.Vector3(random()-.5,random()-.5,random()-.5).normalize();
    const offset=new T.Quaternion().setFromEuler(new T.Euler(random()-.5,random()-.5,random()*2-1));
    return {mesh,axis,offset,theta,turn:(random()-.5)*2.4,spin:(random()-.5)*12,
      speed:4.7+random()*3.6,phase:(i+random()*.8)/12,size:.17+random()*.105};
  });
  function draw(renderer,time,aspect){
    camera.aspect=aspect;camera.updateProjectionMatrix();
    const short=Math.min(1,aspect);
    for(const {mesh,axis,offset,theta,turn,spin,speed,phase,size} of letters){
      const cycle=time/speed+phase;
      const u=cycle%1;
      const depth=.64+2.6*u+10*u*u;
      const a=theta+2.4*Math.floor(cycle)+turn*u+.14*Math.sin(u*6+theta);
      const r=.57+.52*u+.12*Math.sin(theta*3+u*5);
      mesh.position.set(aspect*r*Math.cos(a),r*Math.sin(a),-depth);
      mesh.scale.setScalar(size*short);
      mesh.quaternion.setFromAxisAngle(axis,u*spin).multiply(offset);
      mesh.material.uniforms.opacity.value=T.MathUtils.smoothstep(u,0,.075)*(1-T.MathUtils.smoothstep(u,.74,1));
    }
    renderer.render(scene,camera);
  }
  return {draw};
}
