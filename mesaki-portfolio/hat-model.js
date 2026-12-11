import * as T from 'three';

// Set url to the replacement GLB. Pivot is an offset in normalized hat widths;
// rotation uses radians around X, Y and Z, applied before the flight rotation.
export const modelSettings = {url: "assets/recorded-cap.glb", pivot: [0, 0, 0], scale: 1, rotation: [0, 0, 0]};

function cap() {
  const group = new T.Group();
  const fabric = new T.MeshStandardMaterial({color: 0x287950, roughness: .92, side: T.DoubleSide});
  const trim = new T.MeshStandardMaterial({color: 0x185537, roughness: .84, side: T.DoubleSide});
  const dome = new T.Mesh(new T.SphereGeometry(1, 48, 24, 0, Math.PI*2, 0, Math.PI/2), fabric);
  dome.scale.set(.83,.88,.98);
  group.add(dome);
  const band = new T.Mesh(new T.CylinderGeometry(.99,1,.11,64,1,true),trim);
  band.scale.set(.83,1,.98);
  group.add(band);
  const vertices=[], indices=[];
  for(let i=0;i<=40;i++) {
    const a=(i/40-.5)*Math.PI, c=Math.cos(a), s=Math.sin(a);
    vertices.push(.83*s,-.045,.97*c, (.83+.16*c)*s,-.045-.12*c*c,1.78*c);
    if(i) {const k=i*2;indices.push(k-2,k-1,k,k,k-1,k+1);}
  }
  const brim=new T.BufferGeometry();
  brim.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  brim.setIndex(indices); brim.computeVertexNormals();
  group.add(new T.Mesh(brim,fabric));
  const button=new T.Mesh(new T.SphereGeometry(.08,16,8),trim);
  button.position.y=.88; button.scale.y=.45; group.add(button);
  return group;
}
function fit(model) {
  const bounds=new T.Box3().setFromObject(model);
  const size=bounds.getSize(new T.Vector3());
  const centered=new T.Group();
  centered.add(model);
  centered.position.copy(bounds.getCenter(new T.Vector3())).negate();
  const normalized=new T.Group();
  normalized.add(centered);
  normalized.scale.setScalar(modelSettings.scale/Math.max(size.x,size.y,size.z,1e-6));
  normalized.rotation.fromArray(modelSettings.rotation);
  normalized.position.fromArray(modelSettings.pivot);
  return normalized;
}
export async function createHat() {
  if(modelSettings.url) {
    try {
      const {GLTFLoader}=await import('./vendor/three/loaders/GLTFLoader.js');
      const glb=await new GLTFLoader().loadAsync(modelSettings.url);
      return fit(glb.scene);
    } catch(error) { console.warn('Could not load the hat GLB.',error); }
  }
  return fit(cap());
}
