import * as T from 'three';
import outlines from './name-outlines.js';

export function extrudedGlyph(index, weight, sharpness){
  const path=new T.ShapePath();
  for(const [command,...points] of outlines[index]) path[command](...points);
  const radius=2+20*(1-sharpness);
  const shape=new T.ExtrudeGeometry(path.toShapes(false),{
    depth:124,curveSegments:12,bevelEnabled:true,bevelSegments:5,
    bevelOffset:(weight-1)*48,bevelSize:radius,bevelThickness:radius
  });
  shape.center();
  shape.computeBoundingBox();
  return shape;
}
