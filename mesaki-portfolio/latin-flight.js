import * as T from 'three';
import outlines from './latin-outlines.js';

function sculpt(letter){
  const path=new T.ShapePath();
  for(const [op,...xy] of outlines[letter]){
    path[{M:'moveTo',L:'lineTo',Q:'quadraticCurveTo'}[op]](...xy);
  }
  const geo=new T.ExtrudeGeometry(path.toShapes(),{
    depth:175,steps:12,bevelThickness:13,bevelSize:12,bevelSegments:4,curveSegments:8
  }).center();
  const pos=geo.attributes.position;
  // Turn successive cross sections, keeping each cap and counter intact.
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const a=.00059*z,c=Math.cos(a),s=Math.sin(a);
    pos.setXYZ(i,x*c-y*s,x*s+y*c,z);
  }
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  const scale=.5/geo.boundingBox.max.y;
  return geo.scale(scale,scale,scale);
}

export function createLatinFlight(){
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(2*Math.atan(.5)*180/Math.PI,1,.04,44);
  scene.fog=new T.FogExp2(0xdff7ff,.107);
  scene.add(new T.HemisphereLight(0xe3fcff,0x526880,1.1));
  for(const [x,y,z,color,power] of [[-3,5,3,0xedfcff,2.6],[3,1,-1,0x74fbd8,2.8],[2,-3,2,0xa7caff,1.4]]){
    const light=new T.DirectionalLight(color,power);
    light.position.set(x,y,z);scene.add(light);
  }
  const meshes=new Map();
  const random=T.MathUtils.seededRandom;
  random(1759);
  const letters=Array.from('MESAKISOSUKE',(ch,i)=>{
    if(!meshes.has(ch))meshes.set(ch,sculpt(ch));
    const metal=new T.MeshPhongMaterial({color:0x53636e,specular:0xe3ffff,shininess:24,transparent:true});
    const mesh=new T.Mesh(meshes.get(ch),metal);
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
      mesh.material.opacity=T.MathUtils.smoothstep(u,0,.075)*(1-T.MathUtils.smoothstep(u,.74,1));
    }
    renderer.render(scene,camera);
  }
  return {draw};
}
