// [label, recommended palette index, lifetime (ms), cell pitch, radius scale]
export const sugars=[
  ['標準',23,340,.012,1.15],
  ['動画色・白から紅',24,405,.0068,1.02],
  ['白から青紫・残光',18,560,.0068,1.02],
  ['粗い角砂糖',25,510,.019,1.25],
  ['菱形の結晶',26,470,.012,1.07],
  ['横にほどける煉瓦',27,380,.009,1.00],
  ['縦に垂れる氷柱',28,640,.0085,1.08],
  ['砕ける微粒子',29,525,.005,1.18],
  ['中空のタイル',30,600,.014,1.12],
  ['弾む角丸',31,480,.015,1.16],
  ['渦に巻き込まれる粒',32,610,.008,1.13],
  ['段階的な縮小',33,570,.0115,1.12],
  ['二度光る結晶',34,665,.009,1.05]
];

// Keep the leading cut, delayed lit cells and dim afterglow on distinct clocks.
export const sugarShader=`
uniform float sugar;
// G02 retains the 405 ms cut clock. Only its cooling pixels last longer.
float cutPhase(float age){return sugar==2.?age*lifeSeconds/.405:age;}
vec2 sugarGrid(vec2 p,float age,vec2 drag){
  vec2 uv=p/pixel;
  if(sugar==4.)uv=vec2(uv.x+uv.y,uv.y-uv.x)*.707107;
  if(sugar==5.){uv*=vec2(.53,1.58);uv.x+=.5*mod(floor(uv.y),2.);}
  if(sugar==6.)uv*=vec2(1.,.58);
  if(sugar==7.)uv-=drag*age*3.;
  if(sugar==11.)uv*=1.+step(.27,age)+2.*step(.52,age);
  return uv;
}
float boxDistance(vec2 q,float rounding){
  vec2 b=abs(q)-rounding;
  return length(max(b,0.))+min(max(b.x,b.y),0.)+rounding;
}
void sugarCut(vec2 p,vec2 q,vec2 drag,float age,float radius,float fade,
              inout vec2 bend,inout float rim,inout float chips,out vec4 ember){
  fade*=1.-smoothstep(radius,.107,length(q));
  vec2 grid=sugarGrid(p,age,drag);
  vec2 cell=floor(grid),tile=fract(grid)-.5;
  float seed=hash(cell+13.);
  float row=hash(vec2(cell.y,17.))-.5;
  float column=hash(vec2(cell.x,51.));
  float phase=cutPhase(age);
  float rounding=.0;
  float ragged=.56;
  vec2 pitch=vec2(pixel);
  if(sugar<=2.){
    rounding=.82;
    phase+=row*.055;
    bend.x+=row*.016*fade;
  }else if(sugar==3.){
    phase+=.18*(seed-.5);
    ragged=.79;
  }else if(sugar==4.){
    q=vec2(q.x+q.y,q.y-q.x)*.707107;
    phase+=.07*sin(cell.x+cell.y);
  }else if(sugar==5.){
    pitch/=vec2(.53,1.58);
    q.x-=row*.054*age;
    bend.x+=row*.059*fade;
    phase+=.23*row;
  }else if(sugar==6.){
    pitch.y/=.58;
    q.y+=column*age*age*.073;
    bend.y-=column*fade*age*.1;
    phase+=.21*(column-.5);
  }else if(sugar==7.){
    ragged=2.8;
    rounding=.69;
    phase+=.28*(seed-.5);
    bend+=fade*(seed-.5)*.042*drag;
  }else if(sugar==8.){
    phase=floor(age*8.+seed)/8.;
  }else if(sugar==9.){
    rounding=.68;
    q*=1.+.26*sin(age*16.);
    bend+=q*fade*.4*cos(18.*age);
  }else if(sugar==10.){
    float a=age*4.+length(q)*20.;
    q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
    bend+=vec2(-q.y,q.x)*fade*.56;
    phase+=.08*sin(a*3.);
  }else if(sugar==11.){
    pitch/=1.+step(.27,age)+2.*step(.52,age);
    phase=floor(age*6.)/6.;
  }else if(sugar==12.){
    phase+=.055*sin(cell.y*1.4);
    rounding=.18;
  }
  phase=max(0.,phase);
  vec2 snapped=q-tile*pitch;
  float dist=boxDistance(snapped,radius*(1.-rounding));
  float edge=dist+pitch.x*(seed-.5)*ragged;
  float spread=radius*(1.-smoothstep(.035,.52,phase));
  rim=edge-spread;
  chips=fade*(1.-smoothstep(radius,radius+.035,dist));
  // Bright edges border a real opening. Some blocks return earlier than others.
  float inside=1.-smoothstep(.0,sugar<=2.?.016:.012,max(0.,rim));
  float hot=(1.-smoothstep(.08,.46,phase))*inside;
  float keep=mix(.12,.67,phase*2.)+.14*row;
  if(sugar<=2.)keep+=.26;
  float side=max(abs(tile.x),abs(tile.y));
  float fragment=step(seed,keep)*step(side,(sugar<=2.?.33:.22)+.21*column);
  if(sugar==8.)fragment=step(.32,side);
  if(sugar==7.)fragment*=step(.33,column);
  if(rim<0. && phase<.48 && fragment<.5)discard;
  float scorch=exp(-max(0.,edge-radius*.7)*(sugar<=2.?55.:64.));
  float tail=1.-smoothstep(.18,.96,phase);
  float alive=1.-smoothstep(.36+.38*seed,.58+.38*seed,phase);
  float spark=hot*((sugar<=2.?.84:.66)+.44*seed);
  float second=sugar==12.?exp(-pow(abs(age-.58)*13.,2.)):0.;
  float light=max(spark,second*scorch);
  float after=scorch*tail*(.46+.54*alive);
  float specks=alive*step(.64,seed)*scorch;
  if(sugar==2.){
    // Refill the opening first, then cool the illuminated cells individually.
    float cooling=smoothstep(.16,.40,age);
    float halo=1.-smoothstep(.27,.86,age);
    float linger=hash(cell+71.);
    float stop=.50+.49*linger;
    float block=(1.-smoothstep(stop-.19,stop,age))*smoothstep(.32,.85,seed);
    float heat=exp(-max(0.,edge-.47*radius)*83.);
    after=max(after,.51*heat*cooling*halo);
    specks=max(specks,heat*cooling*block);
  }
  ember=vec4(light,after,specks,phase);
}
vec3 sugarLight(vec3 rgb,vec4 e){
  // First white, then the inside hue, then the outside hue in the cooling trail.
  float core=e.x,trail=e.y,spots=e.z,t=e.w;
  vec3 hue=mix(innerTint,outerTint,smoothstep(.09,.56,t));
  if(sugar<=2.){
    vec3 hot=mix(hue,vec3(1.),smoothstep(.24,.84,core));
    vec3 halo=mix(outerTint,hue,.65*trail);
    vec3 under=rgb+halo*(1.4*trail+.62*spots);
    if(sugar==2.){
      vec3 cool=mix(innerTint,outerTint,smoothstep(.62,1.26,t));
      vec3 remnant=rgb+cool*(1.18*trail+.78*spots);
      under=mix(under,remnant,smoothstep(.40,.70,t));
    }
    return mix(under,hot,clamp(core*1.35,0.,1.));
  }
  vec3 lit=mix(rgb,outerTint,clamp(trail*.83,0.,1.));
  lit+=hue*(.64*trail+.38*spots+.45*core);
  lit=mix(lit,hue,clamp(core*.6,0.,1.));
  return lit+vec3(.93)*smoothstep(.18,.93,core)+.14*spots;
}
`;
