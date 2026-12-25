import outlines from './name-outlines.js';

// All distances use viewport heights. These same points become the 3D row.
export function row(aspect){
  return {em:Math.min(.133*aspect,.195),step:Math.min(.17*aspect,.29)};
}
const smooth=t=>t*t*(3-2*t);
const clamp=t=>Math.min(1,Math.max(0,t));
const rollStart=165, hop=470, air=640, stagger=88, sparkle=170;
export const landings=outlines.map((_,i)=>hop+air+i*stagger);
export const flightAt=landings.at(-1)+sparkle;

export function createWheel(loader){
  const svg=loader.querySelector('svg'),percent=loader.querySelector('text');
  const cmd={moveTo:'M',lineTo:'L',quadraticCurveTo:'Q',bezierCurveTo:'C'};
  const rim=loader.querySelector('path');
  rim.remove();
  const letters=outlines.map(outline=>{
    const group=document.createElementNS(svg.namespaceURI,'g');
    group.innerHTML=`
      <circle fill="currentColor"/>
      <path d="M0 -94 A94 94 0 0 0 0 94 A94 94 0 0 0 0 -94Z" pathLength="1" stroke-width="12"/>
      <path stroke-width="12"/>
      <path fill="currentColor" stroke="none" fill-rule="evenodd"/>
      <g fill="currentColor" stroke="none"><path d="M0 0L-14 9L-46 -8Z"/><path d="M0 0L14 9L46 -8Z"/></g>`;
    svg.insertBefore(group,percent);
    const [dot,arc,bars,glyph,impact]=group.children;
    glyph.setAttribute('d',outline.map(([op,...points])=>cmd[op]+points.join(' ')).join(' '));
    const box=glyph.getBBox();
    glyph.setAttribute('transform',`scale(${200/889} ${-200/889}) translate(${-box.x-box.width/2} ${-box.y-box.height/2})`);
    return {group,dot,arc,bars,glyph,impact};
  });
  let w,h;
  function draw(fraction,growth,t=-1){
    if(w!==loader.clientWidth || h!==loader.clientHeight){
      w=loader.clientWidth;h=loader.clientHeight;
      svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
    }
    const {em,step}=row(w/h),r=em*h*.4445;
    const pct=fraction===1?100:Math.min(99,Math.floor(fraction*100));
    loader.setAttribute('aria-valuenow',pct);
    percent.textContent=pct+'%';
    const pctSize=Math.max(14,Math.min(26,r*.40));
    percent.style.fontSize=pctSize+'px';
    percent.setAttribute('transform',`translate(${w/2} ${h/2}) scale(${(.65+.35*fraction)*(1-clamp(t/115))})`);
    percent.style.visibility=growth<1?'hidden':'visible';
    letters.forEach(({group,dot,arc,bars,glyph,impact},i)=>{
      const local=t-i*stagger;
      group.style.display=i && local<hop?'none':'';
      const rotation=i?0:smooth(clamp((local-rollStart)/(hop+air/2-rollStart)));
      const leap=clamp((local-hop)/air);
      const age=t-landings[i];
      const x=w/2+step*h*(i-1.5)*(i?1:rotation);
      const y=h/2-4*leap*(1-leap)*Math.min(h*.35,r*4.5);
      const radius=r*(i?.3+.7*smooth(clamp((local-hop)/105)):1);
      group.setAttribute('transform',`translate(${x} ${y}) rotate(${-360*rotation}) scale(${radius*.01})`);
      dot.style.display=growth<1?'':'none';
      dot.setAttribute('r',5+95*smooth(growth));
      arc.style.display=growth===1&&age<0?'':'none';
      arc.setAttribute('stroke-dasharray',fraction===1?'none':'1');
      arc.setAttribute('stroke-dashoffset',1-fraction);
      bars.style.display=local>=0&&age<0?'':'none';
      bars.setAttribute('d',[-30,30].map(y=>'M-89 '+y+'H'+(-89+178*smooth(clamp(local/rollStart)))).join(''));
      glyph.style.display=age>=0?'':'none';
      impact.style.display=age>=0&&age<sparkle?'':'none';
      if(age>=0&&age<sparkle){
        const p=age/sparkle;
        Array.from(impact.children).forEach((part,j)=>part.setAttribute('transform',
          `translate(${(j?1:-1)*(13+71*(1-(1-p)**2))} ${106+12*p}) scale(${1-p*p})`));
      }
    });
  }
  return draw;
}
