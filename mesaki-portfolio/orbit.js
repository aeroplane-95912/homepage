import * as T from 'three';
import {row} from './intro-wheel.js';
// The source outlines and Blender mesh use different cap heights.
// 889 font units / 524 model units keeps the projected row at landing size.
function layout(aspect){
  const {em,step}=row(aspect)
  return {em:em*889/524,step}
}
const tau=2*Math.PI,axis=new T.Vector3(.5,.72,.4).normalize();
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const startRotation=new T.Quaternion().setFromEuler(new T.Euler(.4,-.6,-.13));
export function orbit({camera,letters,hat,renderer,sculpture,hatScene,ink,arrange,draw}){
  const shape=letters.map(l=>l.geometry);
  const point=new T.Vector3(),transform=new T.Matrix4();
  function pose(t,a){
    const angle=4.65*t+.19*(1-Math.cos(4.65*t));
    const x=Math.sin(angle),z=Math.cos(angle);
    hat.position.set(a*(-.10+.52*x+.10*z),(.057-.295*x-.21*z)*Math.min(1,a/.88),.38*z);
    hat.quaternion.setFromAxisAngle(axis,4.6*t).multiply(startRotation);
    hat.scale.setScalar(Math.min(.212*a,.225)*smooth(t/.16));
  }
  // Test the leading surface of the cap against the left upright of 目.
  function contact(a){
    const {em,step}=layout(a);
    const left=-1.5*step+shape[0].boundingBox.min.x*em/1000;
    const half=em*shape[0].boundingBox.max.y/1000;
    hat.updateMatrixWorld(true);
    let hit=false;
    hat.traverse(m=>{
      if(!m.isMesh||hit)return;
      const vertices=m.geometry.attributes.position;
      transform.copy(m.matrixWorld);
      for(let i=0;i<vertices.count;i++){
        point.fromBufferAttribute(vertices,i).applyMatrix4(transform);
        const projection=1-point.z/camera.position.z;
        if(point.x>=left*projection&&Math.abs(point.y)<half*projection){hit=true;break}
      }
    })
    return hit
  }
  let aspect=0,impact,origin,spin;
  function configure(a){
    aspect=a;impact=.94;
    while(impact<1.36){
      pose(impact,a);
      if(contact(a))break;
      impact+=1/300;
    }
    if(location.search.includes('audit=1'))console.info('contact',a,impact,contact(a));
    origin=hat.position.clone();spin=hat.quaternion.clone();
  }

  function display(t,a){
    if(aspect!==a)configure(a);
    const age=t-impact,{em,step}=layout(a),p=clamp(age/1.92);
    const size=Math.min(.212*a,.225);
    if(age<0){
      pose(t,a);
      letters.forEach((m,i)=>{
        m.geometry=shape[i];m.material=ink;m.position.set((i-1.5)*step,0,0);
        m.scale.set(em/1000,em/1000,.000001);m.rotation.set(0,0,0)
      });
    }else{
      hat.scale.setScalar(2*Math.min(.109*a,.14));arrange();
      const settle=smooth((p-.55)/.45),inflate=smooth(p*4);
      const turns=.7*(1-(1-clamp(p/.4))**2)+1.5*clamp((p-.4)/.6)**2;
      const spread=Math.sin(Math.PI*p*(1.64-.64*p))*(1-settle);
      letters.forEach((m,i)=>{
        const phi=turns*tau+i*1.64;
        m.position.lerp(new T.Vector3((i-1.5)*step,0,0),1-smooth(p*1.38));
        m.position.x+=spread*a*.23*Math.cos(phi);
        m.position.y+=spread*.27*Math.sin(phi);
        m.position.z+=spread*.59*Math.cos(phi+.9);
        m.scale.lerp(new T.Vector3(em/1000,em/1000,.000001),1-inflate);
        m.rotation.set(m.rotation.x*inflate,m.rotation.y*inflate,m.rotation.z*inflate);
        m.rotation.x+=tau*smooth(p)*(i%2?1:-1);m.rotation.y+=tau*smooth(p)*2;
      });
      hat.position.lerp(origin,1-smooth(p));
      hat.position.add(new T.Vector3(-.16*a*Math.cos(turns*tau),.21*Math.sin(turns*tau),.32).multiplyScalar(spread));
      hat.quaternion.slerp(spin,1-smooth(p));hat.rotateZ(tau*smooth(p));
      hat.scale.lerp(new T.Vector3(size,size,size),1-smooth(p));
    }
    if(age>=0){draw(age);return p===1}
    renderer.setRenderTarget(null);
    renderer.setClearColor(0);
    renderer.autoClear=false;renderer.clear();
    renderer.render(sculpture,camera);renderer.render(hatScene,camera);
    renderer.autoClear=true;
    return p===1
  }
  return display;
}
