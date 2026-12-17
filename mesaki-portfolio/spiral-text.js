import * as T from 'three';

export const phrase='LIVE IN THE WORLD.LOVE THE WORLD.';
export const typeControls=[
  ['typeSize','英文の大きさ',20,250,100],
  ['marquee','吸い込み速度',0,600,100],
  ['typeSpin','回転速度',-600,600,100],
  ['typePitch','螺旋の間隔',40,300,51],
  ['typeFloat','浮遊の幅',0,400,100],
  ['typeDrift','浮遊の速さ',0,600,100],
  ['typeWarp','歪みの強さ',0,400,100],
  ['typeWave','歪みの速さ',0,600,100],
  ['typeOpacity','英文の不透明度',0,100,100]
];
export const typeColor='121214';

// A single repeating text strip. Bend the mesh, including the interior of
// each glyph, rather than rotating individual flat letters.
function printStrip(){
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d');
  const font='800 192px "LINE Seed JP", Arial, sans-serif';
  function typeset(){
    ctx.font=font;
    ctx.letterSpacing='-7px';
  }
  typeset();
  const bounds=ctx.measureText(phrase);
  canvas.width=Math.ceil(bounds.width+80);
  canvas.height=220;
  typeset();
  ctx.fillStyle='white';
  ctx.fillText(phrase,40,(canvas.height+bounds.actualBoundingBoxAscent-bounds.actualBoundingBoxDescent)/2);
  const texture=new T.CanvasTexture(canvas);
  texture.wrapS=T.RepeatWrapping;
  texture.anisotropy=4;
  return texture;
}

export function createSpiralText(){
  const strip=printStrip();
  const uniforms={
    words:{value:strip},ink:{value:new T.Vector3()},opacity:{value:1},
    viewport:{value:new T.Vector2()},phase:{value:new T.Vector4()},
    pitch:{value:0},height:{value:0},frequency:{value:0},
    bob:{value:0},bend:{value:0}
  };
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,forceSinglePass:true,
    depthWrite:false,depthTest:false,
    vertexShader:`
      uniform vec2 viewport;
      uniform vec4 phase;
      uniform float pitch,height,frequency,bob,bend;
      varying vec2 st;
      varying float strength,farMix;
      void main(){
        // s is angular distance along a logarithmic spiral. An equal step
        // in s makes the same *relative* change in radius at every depth.
        float edge=log(.5*length(viewport))+1.3;
        float depth=mix(-4.4,edge,uv.x);
        float s=depth/pitch;
        float y=(uv.y-.5)*height;
        float drift=phase.z;
        float wave=phase.w;
        float lift=.071*sin(1.67*s+drift)+.043*cos(.82*s-1.34*drift);
        float swell=.15*sin(3.1*s+wave)+.075*cos(6.3*s-1.4*wave);
        float ripple=.024*sin(5.8*s+wave+1.9*y)+.013*cos(9.3*s-.72*wave-2.3*y);
        float across=y*(1.+bend*swell);
        float radius=exp(depth+across+bob*lift+bend*ripple);
        float a=1.85-s+phase.y+pitch*across
             +bob*.042*sin(.96*s+drift)+bend*.035*sin(3.4*s-wave+4.*y);
        vec2 p=radius*vec2(cos(a),sin(a));
        gl_Position=vec4(2.*p/viewport,0.,1.);
        st=vec2(s*frequency+phase.x+.08,uv.y);
        farMix=1.-smoothstep(-1.95,-.43,depth);
        strength=smoothstep(-4.4,-2.55,depth)*(1.-smoothstep(edge-.24,edge,depth));
      }`,
    fragmentShader:`
      uniform sampler2D words;
      uniform vec3 ink;
      uniform float opacity;
      varying vec2 st;
      varying float strength,farMix;
      void main(){
        float mask=texture2D(words,st).a;
        vec3 haze=mix(vec3(1.),vec3(.80,.95,1.),farMix*.53);
        gl_FragColor=vec4(mix(ink,haze,.03*farMix),opacity*mask*strength);
      }`
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1,2048,8),material);
  mesh.frustumCulled=false;
  const scene=new T.Scene();
  scene.add(mesh);
  const phase=uniforms.phase.value;
  function update(w,h,dt,settings){
    const short=Math.max(1,Math.min(w,h));
    uniforms.viewport.value.set(w/short,h/short);
    const pitch=uniforms.pitch.value=.118*settings.typePitch/100;
    const height=uniforms.height.value=.396*settings.typeSize/100;
    const frequency=uniforms.frequency.value=Math.hypot(1,pitch)*strip.image.height/(height*strip.image.width);
    // Keep spin and travel independent. At a fixed glyph, ds/dt = -pull.
    // Integrating phases avoids a jump when editing rates during playback.
    const pull=.138*settings.marquee/100/pitch;
    phase.x=(phase.x+dt*pull*frequency)%1;
    phase.y=(phase.y+dt*(.57*settings.typeSpin/100-pull))%(2*Math.PI);
    phase.z+=dt*1.21*settings.typeDrift/100;
    phase.w+=dt*1.6*settings.typeWave/100;
    uniforms.bob.value=settings.typeFloat/100;
    uniforms.bend.value=settings.typeWarp/100;
    uniforms.opacity.value=settings.typeOpacity/100;
    const rgb=parseInt(settings.typeColor,16);
    uniforms.ink.value.set(rgb>>16,(rgb>>8)&255,rgb&255).multiplyScalar(1/255);
  }
  return {scene,update,reset:()=>phase.set(0,0,0,0)};
}
