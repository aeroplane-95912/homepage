import * as T from '../vendor/three/three.module.min.js';
const vertex=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const paper=`
varying vec2 v;
uniform float clock;
uniform vec2 res,mouse;
float rand(vec2 p){vec3 b=fract(p.xyy*.1071);b+=dot(b,b.yzx+31.9);return fract((b.x+b.y)*b.z);}
float sky(vec2 p,float scale,float speed){
 vec2 coord=p*scale+mouse*speed+clock*vec2(.036,.05)*speed;
 vec2 box=floor(coord);
 float r=rand(box);
 vec2 delta=fract(coord)-.18-.64*vec2(rand(box+4.),rand(box-4.));
 float ray=length(delta);
 float k=scale/res.y;
 float star=1.-smoothstep(k*.24,k*1.24,ray);
 return step(.76,r)*(.42+.34*sin(r*135.+clock*.86))*(star+.11*exp(-ray*15.));
}
void main(){
 vec2 p=(v-.5)*res/res.y;
 float dust=sky(p,19.,.78)+sky(p,34.,.24)*.44;
 float fog=exp(-4.*dot(p,p))*(.07+.02*sin(clock*.37+p.y*3.));
 float grain=.023*(rand(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(vec3(.034,.037,.046)+vec3(.65,.81,1.)*fog+grain+dust,1.);
}`;
const type=`
varying vec2 v;
uniform sampler2D letters;
uniform float fade,bend,aspect;
uniform vec2 mouse;
void main(){
 vec2 p=v-.5;
 p.y+=bend*.068*(1.-p.x*p.x*4.)+mouse.y*.009;
 vec2 q=vec2(p.x*(.97-.16*p.x*p.x)+mouse.x*.012,p.y*aspect)+.5;
 if(abs(q.y-.5)>.49)discard;
 float edge=smoothstep(.23,.55,abs(p.x-.07*mouse.x));
 float blur=.0001+edge*edge*.006+abs(bend)*.003;
 vec3 col=vec3(0.);
 for(int i=-3;i<=3;i++){
   vec2 at=q+float(i)*blur*vec2(.49,.35);
   col+=vec3(texture2D(letters,at+vec2(blur*.85,0.)).a,texture2D(letters,at).a,texture2D(letters,at-vec2(blur,0.)).a);
 }
 gl_FragColor=vec4(col/7.*vec3(.92,.94,.98)*(.84-.44*edge)*fade,1.);
}`;
const sheet=`
varying vec2 v;
uniform float dist,pull,curve;
void main(){
 v=uv;vec3 p=position;
 p.z-=p.x*p.x*curve;
 p.y+=pull*curve*(.21-p.x*p.x);
 p.z+=sin(p.y*3.14159)*curve*.045*dist;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const film=`
uniform sampler2D image;
uniform float dist,focus;
varying vec2 v;
void main(){
 vec3 rgb=texture2D(image,v).rgb;
 float grey=dot(rgb,vec3(.2126,.7152,.0722));
 float light=1.-.6*smoothstep(.15,1.6,dist)-.14*dist*abs(v.y-.5);
 gl_FragColor=vec4(mix(vec3(grey),rgb,focus)*light,1.);
}`;
function title(text){
 const c=document.createElement('canvas');c.width=3072;c.height=512;
 const g=c.getContext('2d');g.font='500 400px "Helvetica Neue",Arial,sans-serif';g.letterSpacing='-19px';g.fillStyle='white';
 const b=g.measureText(text);
 g.scale(2940/b.width,366/(b.actualBoundingBoxAscent+b.actualBoundingBoxDescent));g.fillText(text,66*b.width/2940,b.actualBoundingBoxAscent+66);
 return new T.CanvasTexture(c);
}
export function createScreen(root,works){
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
 renderer.autoClear=false;root.append(renderer.domElement);
 const bg=new T.Scene(),objects=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,10);
 cam.position.z=.5/Math.tan(19*Math.PI/180);
 const plane=new T.PlaneGeometry(2,2),surface=new T.PlaneGeometry(1,1,40,26);
 const uniforms={clock:{value:0},mouse:{value:new T.Vector2()},res:{value:new T.Vector2()},aspect:{value:1},bend:{value:0},letters:{value:null},fade:{value:1}};
 const layer=(fragmentShader,order)=>{
   const m=new T.Mesh(plane,new T.ShaderMaterial({vertexShader:vertex,fragmentShader,uniforms,depthTest:false,depthWrite:false,transparent:!!order,blending:order?T.AdditiveBlending:T.NormalBlending}));
   m.frustumCulled=false;m.renderOrder=order;bg.add(m)
 }
 layer(paper,0);layer(type,1);
 const cards=works.map(({img,label})=>{
   const image=new T.Texture(img);image.needsUpdate=true;image.anisotropy=4;
   const mat=new T.ShaderMaterial({vertexShader:sheet,fragmentShader:film,side:T.DoubleSide,uniforms:{dist:{value:0},focus:{value:0},pull:{value:0},curve:{value:0},image:{value:image}}})
   const mesh=new T.Mesh(surface,mat);objects.add(mesh);
   return {mesh,words:title(label),ratio:img.naturalWidth/img.naturalHeight};
 });
 let w,h,portrait
 function resize(){
   w=root.clientWidth;h=root.clientHeight;portrait=w/h<=1.1||w<790
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.7,Math.max(1,Math.sqrt(3000000/(w*h)))))
   renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
   uniforms.res.value.set(w,h);uniforms.aspect.value=portrait?Math.min(10,2.35*h/w):3.15*h/w*1.5
 }
 function render(pos,clock,mx,my,velocity,hover,reduce){
   const size=cards.length,index=(Math.round(pos)%size+size)%size;
   uniforms.letters.value=cards[index].words;
   uniforms.clock.value=clock;uniforms.mouse.value.set(mx,my);
   uniforms.bend.value=velocity;uniforms.fade.value=1-Math.pow(Math.abs(pos-Math.round(pos))*2,3);
   const height=portrait?.42:.51,range=portrait?.56:.47;
   let bounds;
   cards.forEach(({mesh,ratio},i)=>{
     let d=i-pos;d-=size*Math.round(d/size);
     const a=Math.abs(d);
     mesh.visible=a<1.9;
     if(!mesh.visible)return;
     const focus=1-T.MathUtils.smoothstep(a,0,.91),u=mesh.material.uniforms;
     const ySize=Math.min(height,(portrait?.64:.40)*w/h/ratio);
     const ar=ySize*ratio;
     const scale=1+hover*.047*focus;
     mesh.scale.set(ar*scale,ySize*scale,.65);
     mesh.position.set(mx*.011*focus,-d*(range+.18*a)+my*.009*focus,-.56*a*a);
     mesh.rotation.set(-d*.43+my*.06*focus,mx*.11*focus+.04*Math.sin(clock*.6)*focus*(reduce?0:1),velocity*-.038);
     u.dist.value=a;u.focus.value=focus;u.pull.value=velocity;u.curve.value=.035+.52*a+.1*hover;
     if(i===index)bounds=[ar*h,ySize*h]
   })
   renderer.clear();renderer.render(bg,cam);renderer.render(objects,cam)
   return bounds;
 }
 resize();
 return {resize,render}
}
