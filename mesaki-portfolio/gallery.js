import * as T from 'three';

const exhibition = [
  ['flea', -.62, .13, -2.3, .12],
  ['antarctica', .73, -.16, -4.1, -.16],
  ['drawing', -.68, -.03, -6.15, .18],
  ['poster', .84, .22, -8.4, -.14],
  ['onsen', -.15, .04, -10.7, .04]
];

export async function createGallery(scene) {
  const loader=new T.TextureLoader();
  const panels=await Promise.all(exhibition.map(async ([file,x,y,z,angle])=>{
    const texture=await loader.loadAsync('assets/gallery/'+file+'.jpg');
    texture.colorSpace=T.SRGBColorSpace;
    const ratio=texture.image.width/texture.image.height;
    const material=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,transparent:true,opacity:0});
    const panel=new T.Mesh(new T.PlaneGeometry(1.1*ratio,1.1),material);
    panel.position.set(x,y,z);
    panel.rotation.set(.025,angle,angle*.16);
    panel.visible=false;scene.add(panel);
    return panel;
  }));
  const camera=new T.PerspectiveCamera(40,1,.04,45);
  const rail=new T.CatmullRomCurve3([
    new T.Vector3(0,0,3),
    ...panels.map(p=>p.position.clone().add(new T.Vector3(-p.position.x*.45,.065,2.05)))
  ]);
  const gaze=new T.CatmullRomCurve3([new T.Vector3(0,0,0),...panels.map(p=>p.position.clone())]);
  return function view(seconds,aspect) {
    const visibility=T.MathUtils.smoothstep(seconds,0,1.2)*(1-T.MathUtils.smoothstep(seconds,10.8,12));
    panels.forEach(panel=>{panel.visible=visibility>0;panel.material.opacity=visibility;});
    const t=T.MathUtils.clamp(seconds/12,0,1);
    const u=t*t*(3-2*t);
    camera.position.copy(rail.getPoint(u));
    camera.position.z+=(1/Math.min(1,aspect)-1)*u*.85;
    camera.lookAt(gaze.getPoint(u));
    camera.rotateZ(.035*Math.sin(u*5*Math.PI)*Math.sin(u*Math.PI));
    camera.fov=T.MathUtils.lerp(2*Math.atan(1/6)*180/Math.PI,40,T.MathUtils.smoothstep(t,0,.25));
    camera.aspect=aspect;
    camera.updateProjectionMatrix();
    return camera;
  };
}

// Rasterize just the glow. The sharp face and sidewalls remain real geometry.
export function addGlow(mesh,commands) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=384;
  const ctx=canvas.getContext('2d');
  const path=new Path2D();
  for(const [op,...args] of commands) path[op](...args);
  const xs=[],ys=[];
  // Recover the center used by ExtrudeGeometry.center() from the front path.
  const outline=new T.ShapePath();
  for(const [op,...args] of commands) outline[op](...args);
  for(const sub of outline.subPaths) for(const p of sub.getPoints(12)){xs.push(p.x);ys.push(p.y);}
  const cx=(Math.min(...xs)+Math.max(...xs))/2, cy=(Math.min(...ys)+Math.max(...ys))/2;
  ctx.translate(192,192);ctx.scale(.25,-.25);ctx.translate(-cx,-cy);
  ctx.fillStyle='#23ff83';ctx.shadowColor='#16ff72';ctx.shadowBlur=16;
  ctx.fill(path,'evenodd');
  ctx.shadowBlur=0;ctx.globalCompositeOperation='destination-out';ctx.fill(path,'evenodd');
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const glow=new T.Mesh(new T.PlaneGeometry(1536,1536),new T.MeshBasicMaterial({
    map:tex,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending
  }));
  mesh.add(glow);
  // Glow has no physical surface for the hat to strike.
  glow.raycast=()=>{};
}
