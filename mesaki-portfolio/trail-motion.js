export const motions = [
  ['C51','重力落下','絵が短冊に割れ、回転しながら落ちる'],
  ['C52','巻き戻し','軌跡を逆走して、描き始めへ吸い込まれる'],
  ['C53','折り紙','交互に折れ曲がって細い線になる'],
  ['C54','種子','小片が両側に弾けて風に流される'],
  ['C55','ファスナー','左右に開いた絵が歯を合わせて閉じる'],
  ['C56','気泡','大小の泡が浮かび、輪になって弾ける'],
  ['C57','渦潮','絵が軌跡の先端に向かって渦を巻く'],
  ['C58','ゴムの反動','後から追いついて、行き過ぎた分だけ跳ね返る'],
  ['C59','走査線','帯ごとに横へずれて信号が途切れる'],
  ['C60','砂時計','画素が粒にほどけて下へこぼれる']
];
const tau = Math.PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
const noise = i => (Math.sin(i * 13.79 + 3) + 1) / 2;

export function createTrail(canvas, photo) {
  const ctx = canvas.getContext('2d');
  const source = document.createElement('canvas');
  const paint = source.getContext('2d');
  let points = [], last, sequence = 0;
  function resize(width, height) {
    source.width = canvas.width = width;
    source.height = canvas.height = height;
    const scale = Math.max(width/photo.width, height/photo.height);
    const w = photo.width*scale, h = photo.height*scale;
    paint.drawImage(photo, (width-w)/2, (height-h)/2, w, h);
    reset();
  }
  function reset() {
    points = [];
    last = null;
    ctx.clearRect(0,0,canvas.width,canvas.height);
  }
  function add(x, y, time, radius) {
    if (!last || time-last.time>160) last = {x,y,time};
    const dx=x-last.x, dy=y-last.y;
    const distance=Math.hypot(dx,dy);
    if (distance < radius*.13 && last.time!==time) return;
    const count=Math.max(1, Math.ceil(distance/Math.max(3,radius*.27)));
    for (let i=1;i<=count;i++) {
      const t=i/count;
      points.push({x:last.x+dx*t,y:last.y+dy*t,time:last.time+(time-last.time)*t,
        angle:Math.atan2(dy,dx),seed:sequence++});
    }
    last={x,y,time};
    if (points.length>360) points.splice(0,points.length-360);
  }
  function draw(id, now, radius, duration) {
    if (!points.length) return false;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const head=points[points.length-1];
    for (let i=0;i<points.length;i++) {
      const p=points[i], age=(now-p.time)/duration;
      if (age<0 || age>=1) continue;
      const u=clamp((age-.12)/.88), v=u*u, n=noise(p.seed);
      const shrink=1-v*v;
      // Each piece carries the pixels it picked up at the original pointer position.
      function piece(x,y,w,h,rotation=0,round=false,sx=0,sy=0,scaleX=1,scaleY=1) {
        ctx.save();
        ctx.translate(p.x+x*radius,p.y+y*radius);
        ctx.rotate(rotation);
        ctx.scale(scaleX,scaleY);
        const rw=w*radius, rh=h*radius;
        if(round) {
          ctx.beginPath();
          ctx.ellipse(0,0,rw/2,rh/2,0,0,tau);
          if(round>1) ctx.ellipse(0,0,rw*.5*(round-1),rh*.5*(round-1),0,0,tau,true);
          ctx.clip('evenodd');
        }
        ctx.drawImage(source,p.x+sx*radius-rw/2,p.y+sy*radius-rh/2,rw,rh,-rw/2,-rh/2,rw,rh);
        ctx.restore();
      }
      const side=p.seed%2 ? 1 : -1;
      switch(id) {
        case 'C51':
          piece((n-.5)*v, v*(2+3*n), .43*shrink,1.7*shrink,p.angle+side*v*2);
          break;
        case 'C52': {
          const back=points[Math.floor(i*(1-v))];
          piece((back.x-p.x)/radius,(back.y-p.y)/radius,1.6*shrink,1.6*shrink,0,true);
          break;
        }
        case 'C53':
          piece(0,0,.56,1.9,p.angle+side*u*.65,false,0,0,1,Math.cos(u*Math.PI/2));
          break;
        case 'C54':
          for(let j=0;j<3;j++){
            const a=p.angle+side*(j+.6), r=(1.4+n)*Math.sqrt(u);
            piece(Math.cos(a)*r+v,Math.sin(a)*r-v,.6*shrink,.4*shrink,a+side*tau*u);
          }
          break;
        case 'C55': {
          const gap=Math.sin(Math.PI*age)**.65;
          for(const sign of [-1,1]){
            const offset=sign*gap*.52;
            piece(-Math.sin(p.angle)*offset,Math.cos(p.angle)*offset,.46,gap*.87,p.angle,false,0,offset);
          }
          piece(0,0,.16,gap*.55,p.angle);
          break;
        }
        case 'C56': {
          const d=(.45+n)*(.5+age);
          piece(Math.sin(6*u+p.seed)*u*.38,-v*(1+n*2),d,d,0,1+clamp((age-.67)/.33));
          break;
        }
        case 'C57': {
          const a=tau*u, r=Math.sin(Math.PI*u);
          piece(v*(head.x-p.x)/radius+r*Math.cos(a),v*(head.y-p.y)/radius+r*Math.sin(a),1.4*shrink,1.4*shrink,a,true);
          break;
        }
        case 'C58': {
          const d=-1.6*Math.cos(age*13)*Math.exp(-age*3);
          piece(d*Math.cos(p.angle),d*Math.sin(p.angle),1.65*shrink,shrink,p.angle,true);
          break;
        }
        case 'C59':
          for(let j=-3;j<=3;j++){
            const shift=noise(p.seed+j*17);
            if(u<.5+shift*.5) piece(Math.floor(u*6)*.5*(shift-.5),j*.22,.75,.18,0,false,0,j*.22);
          }
          break;
        case 'C60':
          for(let j=0;j<10;j++){
            const q=noise(p.seed*11+j), y=(j-4.5)*.16;
            const fall=clamp((age-.38*q)/.62);
            piece((q-.5)*fall,y+fall*fall*(1+q*3),.34*(1-fall),.17*(1-fall),0,false,0,y);
          }
          break;
      }
    }
    // Keep the start of a stroke while its tail is rewinding.
    if (now >= head.time+duration) points=[];
    else if (id!=='C52') points=points.filter(p=>p.time+duration>now);
    return true;
  }
  resize(canvas.width,canvas.height);
  return {draw,add,resize,reset,leave(){last=null}};
}
