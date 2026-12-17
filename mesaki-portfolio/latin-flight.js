import * as T from 'three';
import {mergeGeometries} from './vendor/three/utils/BufferGeometryUtils.js';

// Single wire per glyph. Where the pen must return, fold the wire in depth.
const strokes={
  M:[[-.4,-.5],[-.4,.4],[-.38,.5],[-.31,.41],[0,-.1],[.31,.41],[.38,.5],[.4,.4],[.4,-.5]],
  E:[[.34,.5],[-.25,.5],[-.32,.44],[-.32,.08],[-.25,.02],[.18,.02],[.27,0,-.06],[.18,-.02,-.12],[-.25,-.02,-.12],[-.32,-.08,-.1],[-.32,-.44],[-.25,-.5],[.34,-.5]],
  S:[[.29,.37],[.12,.49],[-.14,.48],[-.31,.32],[-.27,.14],[-.06,.035],[.21,-.06],[.32,-.22],[.27,-.4],[.06,-.5],[-.17,-.47],[-.33,-.35]],
  A:[[-.39,-.5],[-.06,.43],[0,.5],[.06,.43],[.37,-.43],[.39,-.5,-.065],[.35,-.43,-.13],[.24,-.17,-.13],[.16,-.12,-.11],[-.22,-.12]],
  K:[[-.31,.5],[-.31,-.4],[-.31,-.5,-.065],[-.31,-.4,-.13],[-.31,-.12,-.13],[-.24,-.04,-.12],[.24,.43,-.12],[.32,.5,-.06],[.24,.43],[.01,.16],[-.045,.07],[.34,-.5]],
  I:[[0,-.5],[0,.5]],
  O:Array.from({length:32},(_,i)=>[.39*Math.cos(i*Math.PI/16),.5*Math.sin(i*Math.PI/16)]),
  U:[[-.35,.5],[-.35,-.15],[-.3,-.35],[-.16,-.47],[0,-.5],[.16,-.47],[.3,-.35],[.35,-.15],[.35,.5]]
};

function sculpt(letter){
  const points=strokes[letter].map(([x,y,z=0])=>new T.Vector3(x,y,z));
  const closed=letter==='O',radius=.051;
  const path=new T.CatmullRomCurve3(points,closed,'catmullrom',.21);
  const parts=[new T.TubeGeometry(path,160,radius,12,closed)];
  if(!closed)for(const p of [points[0],points.at(-1)]){
    parts.push(new T.SphereGeometry(radius,12,10).translate(p.x,p.y,p.z));
  }
  const geo=mergeGeometries(parts);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const turn=.48*y+.095*Math.sin(5.*y);
    pos.setXYZ(i,x*Math.cos(turn)-z*Math.sin(turn),y,
      x*Math.sin(turn)+z*Math.cos(turn)+.055*Math.sin(y*5));
  }
  geo.computeVertexNormals();
  return geo.center().scale(.91,.91,.91);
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
      void main(){
        vec3 normal=normalize(n);
        float diffuse=dot(normal,normalize(vec3(-.5,.8,.55)));
        float grey=.39+.27*diffuse+.07*max(0.,normal.z);
        float speck=grain(floor(local*105.))-.5;
        grey+=.21*speck+.085*(grain(vec3(gl_FragCoord.xy,1.))-.5);
        grey=mix(grey,.86,smoothstep(2.,11.,distanceZ));
        gl_FragColor=vec4(vec3(grey),opacity);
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
