import {belowRightCut, horizontalCuts, smooth} from './glyphs.js?v=3';

const mix = (a, b, t) => a + (b - a) * t;
const pointString = p => `${p.x.toFixed(3)},${p.y.toFixed(3)}`;

export function measureStem(shape) {
  const y = .8;
  const cuts = horizontalCuts(shape.rings, y);
  const left = cuts.at(-2), right = cuts.at(-1);
  const center = (left + right) / 2;
  const above = horizontalCuts(shape.rings, y - .06).slice(-2);
  return {
    y, center, width: right - left,
    divider: ((cuts.at(-3) ?? 0) + left) / 2,
    slope: (center - (above[0] + above[1]) / 2) / .06
  };
}

// The only stroke that travels around the screen is the lower-right stem of 介.
// Work in screen pixels here, so the contact with all four edges and the angle
// of the arrow do not change when the letter or viewport changes proportions.
export class PerimeterStroke {
  constructor(shape, stem, pose, width, height) {
    this.pose = pose;
    this.cutY = stem.y;
    this.center = stem.center;
    this.cutPath = `M-3,-3 H4 V${stem.y + .0015} H${stem.divider} V4 H-3 Z`;
    this.cap = shape.rings.map(ring => belowRightCut(ring, stem.divider, stem.y)).filter(ring => ring.length > 2);
    this.rim = stem.width * pose.w;
    const half = this.rim / 2;
    const previousBase = Math.min(width * .26, height * .24, Math.max(88, Math.min(width, height) * .145));
    this.labelSize = 3 * Math.max(9, Math.min(14, Math.sqrt(3) * previousBase * .072));
    this.arrowBase = Math.max(previousBase, this.rim * 1.32);
    this.arrowHeight = this.arrowBase * Math.sqrt(3);
    this.points = [];
    const x = pose.x + (this.center - .5) * pose.w;
    const y = pose.y + (this.cutY - .5) * pose.h;
    const baseline = height - half;
    const room = baseline - y;
    const radius = half * 1.45;
    const turn = Math.min(Math.max(room * .49, this.rim), width * .26);
    const slope = stem.slope * pose.w / pose.h;

    this.cubic(
      {x, y}, {x: x + slope * room * .40, y: y + room * .40},
      {x: x - turn * .07, y: baseline}, {x: x - turn, y: baseline}
    );
    this.firstLength = this.points.at(-1).s;
    // The outside of the ink touches the viewport. Insetting its centreline
    // by half the measured stem keeps every straight and curved span full width.
    this.add(half + radius, baseline, -1, 0);
    this.arc(half + radius, baseline - radius, radius, Math.PI / 2, Math.PI);
    this.add(half, half + radius, 0, -1);
    this.arc(half + radius, half + radius, radius, Math.PI, Math.PI * 1.5);
    this.add(width - half - radius, half, 1, 0);
    this.arc(width - half - radius, half + radius, radius, -Math.PI / 2, 0);
    this.lastCorner = this.points.at(-1).s;
    this.add(width - half, height, 0, 1);
    this.length = this.points.at(-1).s;

    for (const p of this.points) {
      // Start on the horizontal section through the glyph, then turn the
      // cross-section perpendicular to the motion without changing its length.
      const angle = Math.atan2(-p.dx, p.dy) * smooth(p.s / Math.max(8, half));
      p.nx = Math.cos(angle);
      p.ny = Math.sin(angle);
    }
  }

  add(x, y, dx, dy) {
    const prev = this.points.at(-1);
    const length = prev ? Math.hypot(x - prev.x, y - prev.y) : 0;
    if (prev && length < .0001) return;
    const magnitude = Math.hypot(dx, dy);
    this.points.push({x, y, dx: dx / magnitude, dy: dy / magnitude, s: (prev?.s ?? 0) + length});
  }

  cubic(a, b, c, d) {
    const steps = Math.max(32, Math.ceil((d.y - a.y) / 4));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      const ab = {x: mix(a.x, b.x, t), y: mix(a.y, b.y, t)};
      const bc = {x: mix(b.x, c.x, t), y: mix(b.y, c.y, t)};
      const cd = {x: mix(c.x, d.x, t), y: mix(c.y, d.y, t)};
      const e = {x: mix(ab.x, bc.x, t), y: mix(ab.y, bc.y, t)};
      const f = {x: mix(bc.x, cd.x, t), y: mix(bc.y, cd.y, t)};
      this.add(u * e.x + t * f.x, u * e.y + t * f.y, f.x - e.x, f.y - e.y);
    }
  }

  arc(x, y, radius, start, end) {
    const steps = Math.max(12, Math.ceil(radius / 2));
    for (let i = 1; i <= steps; i++) {
      const angle = mix(start, end, i / steps);
      this.add(x + radius * Math.cos(angle), y + radius * Math.sin(angle), -Math.sin(angle), Math.cos(angle));
    }
  }

  at(distance) {
    let low = 0, high = this.points.length - 1;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (this.points[mid].s <= distance) low = mid;
      else high = mid;
    }
    const a = this.points[low], b = this.points[high];
    const t = Math.max(0, Math.min(1, (distance - a.s) / (b.s - a.s)));
    const normalAngle = Math.atan2(mix(a.ny, b.ny, t), mix(a.nx, b.nx, t));
    return {
      x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), s: distance, index: low,
      dx: mix(a.dx, b.dx, t), dy: mix(a.dy, b.dy, t),
      nx: Math.cos(normalAngle), ny: Math.sin(normalAngle)
    };
  }

  paint(distance, ribbon, terminal, arrow) {
    const front = this.at(distance);
    // The shoulder unfolds on the last straight, while the stroke decelerates.
    const down = (distance - this.lastCorner) / (this.length - this.lastCorner);
    const opened = smooth((down - .17) / .47);
    const base = this.arrowBase * opened, altitude = this.arrowHeight * opened;
    // Keep the stem full width while the arrow first opens within it.
    // Once the head is wider, join the full-width stem to its broad shoulder.
    const inset = altitude * smooth(base / this.rim);
    const shaft = this.at(distance - inset + Math.min(.65, inset));
    const visible = this.points.slice(0, shaft.index + 1);
    visible.push(shaft);
    const half = this.rim / 2;
    const side = (p, sign) => pointString({x: p.x + sign * p.nx * half, y: p.y + sign * p.ny * half});
    ribbon.setAttribute('d', 'M' + visible.map(p => side(p, 1)).join('L') + 'L' + visible.reverse().map(p => side(p, -1)).join('L') + 'Z');

    const remainingCap = 1 - smooth(distance / (this.firstLength * .90));
    if (remainingCap > 0) {
      const capData = this.cap.map(ring => 'M' + ring.map(p => {
        const across = (p.x - this.center) * this.pose.w;
        const along = (p.y - this.cutY) * this.pose.h * remainingCap;
        return pointString({x: front.x + front.nx * across + front.dx * along, y: front.y + front.ny * across + front.dy * along});
      }).join('L') + 'Z').join('');
      terminal.setAttribute('d', capData);
    } else terminal.removeAttribute('d');

    if (opened > 0) {
      // Bottom point = 30°, upper right = 90°, upper left = 60°.
      const tipX = front.x + half;
      arrow.setAttribute('points', [{x: tipX, y: front.y}, {x: tipX, y: front.y - altitude}, {x: tipX - base, y: front.y - altitude}].map(pointString).join(' '));
    } else arrow.removeAttribute('points');
  }
}
