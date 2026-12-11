import {horizontalCuts} from './glyphs.js?v=4';

const readings = [
  [...'めさきそうすけ'],
  [...'メサキソウスケ'],
  ['ME', 'SA', 'KI', 'SO', 'U', 'SU', 'KE'],
  ['me', 'sa', 'ki', 'so', 'u', 'su', 'ke']
];
const limit = 112;
const interval = .125;
const svgNS = 'http://www.w3.org/2000/svg';

function inkWalls(rings, pose) {
  return rings.flatMap(ring => ring.map((point, index) => {
    const next = ring[(index + 1) % ring.length];
    const x = pose.x + (point.x - .5) * pose.w;
    const y = pose.y + (point.y - .5) * pose.h;
    const dx = (next.x - point.x) * pose.w;
    const dy = (next.y - point.y) * pose.h;
    return {x, y, dx, dy, length2: dx * dx + dy * dy};
  })).filter(edge => edge.length2 > .01);
}

function rebound(p, radius, walls) {
  let contact;
  let nearest = radius * radius;
  for (const wall of walls) {
    const x = p.x - wall.x, y = p.y - wall.y;
    if (Math.abs(x) > radius + Math.abs(wall.dx) || Math.abs(y) > radius + Math.abs(wall.dy)) continue;
    const t = Math.max(0, Math.min(1, (x * wall.dx + y * wall.dy) / wall.length2));
    const dx = x - t * wall.dx, dy = y - t * wall.dy;
    const distance = dx * dx + dy * dy;
    if (distance > 0 && distance < nearest) {
      nearest = distance;
      contact = {dx, dy};
    }
  }
  if (!contact) return;
  const distance = Math.sqrt(nearest);
  const nx = contact.dx / distance, ny = contact.dy / distance;
  p.x += nx * (radius - distance);
  p.y += ny * (radius - distance);
  const approach = p.vx * nx + p.vy * ny;
  if (approach >= 0) return;
  p.vx -= approach * 1.85 * nx;
  p.vy -= approach * 1.85 * ny;
  p.spin = (p.vx * ny - p.vy * nx) * 1.9;
  p.bounces++;
}

export class ReadingStream {
  constructor(layer) {
    this.layer = layer;
    this.particles = [];
    this.request = 0;
    this.active = false;
    this.tick = now => {
      const dt = this.previous ? Math.min(.033, (now - this.previous) / 1000) : 0;
      this.previous = now;
      this.update(dt);
      this.request = requestAnimationFrame(this.tick);
    };
  }

  configure(width, height, [eye, saki, so, kai], actors, stroke) {
    this.width = width;
    this.height = height;
    this.rim = stroke.rim;
    const rings = actors[3].openShape.rings;
    const slice = y => horizontalCuts(rings, y);
    const gap = slice(.68);
    const split = gap.at(-2);
    const gapWidth = (split - gap.at(-3)) * kai.w;
    this.size = Math.max(9, Math.min(25, width * .045, gapWidth * .75));
    const inset = this.size * .78;
    const releaseY = Math.max(kai.y + kai.h * .28, so.y + so.h * .12);
    this.releaseY = releaseY;
    const exitY = (releaseY - kai.y) / kai.h + .5;
    this.guide = [.68, .74, .8, .88, .96, exitY].filter(y => y <= exitY).map(y => {
      const inner = slice(Math.min(y, .8)).at(-2);
      return {x: kai.x + (inner - .5) * kai.w - inset, y: kai.y + (y - .5) * kai.h};
    });
    const exit = this.guide.at(-1);
    const soRight = so.x + so.w * .5;
    const releaseX = Math.min(exit.x, soRight + this.size * 1.6);
    this.guide.push({x: releaseX, y: releaseY});
    const floorLane = height - this.rim - this.size;
    const leftExit = Math.max(this.rim + this.size * 2, so.x - so.w * .30);
    this.floorGuide = [...this.guide, {x: releaseX - this.size * .5, y: floorLane},
      {x: leftExit, y: floorLane}];
    this.walls = [eye, saki, so, kai].flatMap((pose, i) =>
      inkWalls(i === 3 ? actors[i].openShape.rings : actors[i].shape.rings, pose));
    // Include the inward side of the descending stroke before it joins the frame.
    const inside = stroke.points.filter(p => p.s <= stroke.firstLength)
      .map(p => ({x: p.x - p.nx * this.rim / 2, y: p.y - p.ny * this.rim / 2}));
    for (let i = 1; i < inside.length; i++) {
      const {x, y} = inside[i - 1];
      const dx = inside[i].x - x, dy = inside[i].y - y;
      this.walls.push({x, y, dx, dy, length2: dx * dx + dy * dy});
    }
    this.reset();
  }

  reset() {
    this.layer.replaceChildren();
    this.particles = [];
    this.index = 0;
    this.countdown = 0;
    this.previous = 0;
  }

  setActive(active) {
    if (this.active === active) return;
    this.active = active;
    cancelAnimationFrame(this.request);
    this.previous = 0;
    if (active) this.request = requestAnimationFrame(this.tick);
  }

  spawn() {
    const index = this.index++;
    const letter = readings[Math.floor(index / 7) % readings.length][index % 7];
    const node = document.createElementNS(svgNS, 'text');
    node.textContent = letter;
    node.setAttribute('font-size', this.size);
    this.layer.append(node);
    const guide = index % 4 === 0 ? this.floorGuide : this.guide;
    const p = {node, guide, index, age: 0, segment: 1, angle: 0, spin: 0, bounces: 0, ...guide[0]};
    this.particles.push(p);
    if (this.particles.length > limit) this.particles.shift().node.remove();
  }

  update(dt) {
    this.countdown -= dt;
    if (this.countdown <= 0) {
      this.spawn();
      this.countdown += interval;
    }
    for (const p of this.particles) {
      p.age += dt;
      const scale = Math.max(.55, Math.min(1.4, Math.min(this.width, this.height) / 640));
      if (p.segment < p.guide.length) {
        let travel = dt * Math.max(142, Math.min(this.width, this.height) * .54);
        while (travel > 0 && p.segment < p.guide.length) {
          const next = p.guide[p.segment];
          const dx = next.x - p.x, dy = next.y - p.y;
          const distance = Math.hypot(dx, dy);
          if (distance > travel) {
            p.x += dx * travel / distance;
            p.y += dy * travel / distance;
            travel = 0;
          } else {
            p.x = next.x;
            p.y = next.y;
            travel -= distance;
            p.segment++;
          }
        }
        p.angle = p.segment >= this.guide.length ? -p.age * 410 : Math.sin(p.age * 8) * 12;
        if (p.segment === p.guide.length) {
          p.vx = -(180 + p.index % 7 * 27) * scale;
          p.vy = p.guide === this.floorGuide ? -350 * scale : (-310 + p.index % 9 * 69) * scale;
          p.spin = p.vx * 1.5;
        }
      } else {
        const radius = this.size * (p.node.textContent.length === 1 ? .58 : .73);
        const step = dt / 2;
        for (let i = 0; i < 2; i++) {
          p.vy += 280 * scale * step;
          p.x += p.vx * step;
          p.y += p.vy * step;
          rebound(p, radius, this.walls);
          const min = this.rim + radius, maxX = this.width - min, floor = this.height - min;
          if (p.x < min || p.x > maxX) {
            p.x = Math.max(min, Math.min(maxX, p.x));
            p.vx = p.x === min ? Math.abs(p.vx) : -Math.abs(p.vx);
            p.spin = p.vx * 2;
          }
          if (p.y > floor) {
            p.y = floor;
            const direction = p.x > this.width * .65 ? -1 : p.x < this.width * .27 ? 1 : p.index % 2 ? 1 : -1;
            const lift = (floor - this.releaseY) * (.28 + p.index % 7 * .20);
            p.vy = -Math.max(p.vy * .81, Math.sqrt(2 * 280 * scale * Math.max(95, lift)));
            p.vx = direction * (140 + p.index % 9 * 40) * scale;
            p.spin = p.vx * 2.2;
          } else if (p.y < min) {
            p.y = min;
            p.vy = Math.abs(p.vy);
          }
        }
        p.angle += p.spin * dt;
      }
      p.node.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${p.angle.toFixed(1)})`);
      p.node.setAttribute('opacity', Math.min(1, p.age * 12).toFixed(2));
      p.node.dataset.bounces = p.bounces;
    }
  }
}
