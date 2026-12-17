import * as T from 'three';

// Rasterize each short section of the stroke with distance as depth. At
// joints the nearest section wins, so the two rims stay hollow and smooth.
export function createMistPath(renderer){
  const capacity=256,points=[];
  const field=new T.WebGLRenderTarget(1,1);
  const quad=new T.PlaneGeometry(2,2);
  const geometry=new T.InstancedBufferGeometry();
  geometry.setIndex(quad.index);
  geometry.setAttribute('position',quad.attributes.position);
  geometry.setAttribute('uv',quad.attributes.uv);
  const segment=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
  const ages=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2);
  geometry.setAttribute('ends',segment);geometry.setAttribute('ages',ages);
  const metric={value:new T.Vector2()},radius={value:0};
  const material=new T.ShaderMaterial({
    uniforms:{metric,radius},
    vertexShader:`
      attribute vec4 ends;
      attribute vec2 ages;
      uniform vec2 metric;
      uniform float radius;
      varying vec2 pos,ab,life;
      void main(){
        vec2 a=ends.xy*metric,b=ends.zw*metric;
        vec2 p=mix(min(a,b)-radius,max(a,b)+radius,uv);
        pos=p-a;ab=b-a;life=ages;
        gl_Position=vec4(p/metric*2.-1.,0.,1.);
      }`,
    fragmentShader:`
      uniform float radius;
      varying vec2 pos,ab,life;
      void main(){
        float t=clamp(dot(pos,ab)/max(1.e-10,dot(ab,ab)),0.,1.);
        float age=mix(life.x,life.y,t);
        float d=length(pos-t*ab)/radius;
        if(age>=1.||d>=1.)discard;
        gl_FragDepth=d;
        gl_FragColor=vec4(1.-d,age,0.,1.);
      }`
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.frustumCulled=false;
  const scene=new T.Scene(),camera=new T.Camera();
  scene.add(mesh);
  function add(a,b,time,dt){
    if(points.length>=capacity)points.shift();
    points.push({a,b,time,dt});
  }
  function draw(w,h,time,r,lifetime){
    while(points.length&&time-points[0].time>=lifetime)points.shift();
    if(!points.length)return null;
    const short=Math.min(w,h),scale=Math.min(1,1500/Math.max(w,h));
    field.setSize(Math.ceil(w*scale),Math.ceil(h*scale));
    metric.value.set(w/short,h/short);
    radius.value=r;
    points.forEach(({a,b,time:stamp,dt},i)=>{
      segment.setXYZW(i,a.x,a.y,b.x,b.y);
      ages.setXY(i,(time-stamp+dt)/lifetime,(time-stamp)/lifetime);
    });
    segment.needsUpdate=ages.needsUpdate=true;
    geometry.instanceCount=points.length;
    renderer.setRenderTarget(field);renderer.clear();renderer.render(scene,camera);
    return field.texture;
  }
  return {draw,add,reset(){points.length=0;}};
}
