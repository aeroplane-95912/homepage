// Build the four deformable silhouettes from the actual web face in this browser.
// A connected outline lets a foot bend without cutting it loose from its stroke.
const EM = 384;
const ISO = 128;

export function smooth(value) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

function ramp(from, to, value) {
  return smooth((value - from) / (to - from));
}

export function pathData(rings, move) {
  const commands = [];
  for (const ring of rings) {
    for (let i = 0; i < ring.length; i++) {
      const p = move ? move(ring[i]) : ring[i];
      commands.push(`${i ? 'L' : 'M'}${p.x.toFixed(5)},${p.y.toFixed(5)}`);
    }
    commands.push('Z');
  }
  return commands.join('');
}

// March the half-opacity contour. Keys identify a shared horizontal or vertical
// pixel edge, so adjacent cells meet at the same subpixel point, including holes.
function trace(alpha, stride, height) {
  const crossings = new Map();
  function edge(key) {
    if (!crossings.has(key)) {
      const index = Math.floor(key / 2);
      const vertical = key % 2;
      const a = alpha[index];
      const b = alpha[index + (vertical ? stride : 1)];
      const t = (ISO - a) / (b - a);
      crossings.set(key, {
        x: index % stride + 0.5 + (vertical ? 0 : t),
        y: Math.floor(index / stride) + 0.5 + (vertical ? t : 0),
        neighbors: []
      });
    }
    return crossings.get(key);
  }
  function connect(a, b) {
    edge(a).neighbors.push(b);
    edge(b).neighbors.push(a);
  }
  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < stride - 1; x++) {
      const i = y * stride + x;
      const a = alpha[i], b = alpha[i + 1], c = alpha[i + stride + 1], d = alpha[i + stride];
      const top = a >= ISO, right = b >= ISO, bottom = c >= ISO, left = d >= ISO;
      if (top === right && top === bottom && top === left) continue;
      const cuts = [];
      if (top !== right) cuts.push(i * 2);
      if (right !== bottom) cuts.push((i + 1) * 2 + 1);
      if (bottom !== left) cuts.push((i + stride) * 2);
      if (left !== top) cuts.push(i * 2 + 1);
      if (cuts.length === 2) connect(cuts[0], cuts[1]);
      else if (top === (a + b + c + d >= 4 * ISO)) {
        connect(cuts[0], cuts[1]); connect(cuts[2], cuts[3]);
      } else {
        connect(cuts[0], cuts[3]); connect(cuts[1], cuts[2]);
      }
    }
  }
  const visited = new Set();
  const rings = [];
  for (const first of crossings.keys()) {
    if (visited.has(first)) continue;
    const ring = [];
    let previous = -1, current = first;
    while (!visited.has(current)) {
      visited.add(current);
      const point = crossings.get(current);
      ring.push({x: point.x, y: point.y});
      const next = point.neighbors.find(key => key !== previous);
      previous = current;
      current = next;
    }
    if (ring.length > 3) rings.push(ring);
  }
  return rings;
}

// Remove only subpixel deviations, then put points back on long straight
// strokes so even a square terminal can flex when the character takes a step.
function simplify(points) {
  const chain = [...points, points[0]];
  const anchors = new Set([0, points.length]);
  const spans = [[0, points.length]];
  while (spans.length) {
    const [first, last] = spans.pop();
    const a = chain[first], b = chain[last];
    const dx = b.x - a.x, dy = b.y - a.y;
    const length2 = dx * dx + dy * dy;
    let error = 0.30 * 0.30, split = -1;
    for (let i = first + 1; i < last; i++) {
      const x = chain[i].x - a.x, y = chain[i].y - a.y;
      const t = length2 ? Math.max(0, Math.min(1, (x * dx + y * dy) / length2)) : 0;
      const distance2 = (x - t * dx) ** 2 + (y - t * dy) ** 2;
      if (distance2 > error) { error = distance2; split = i; }
    }
    if (split !== -1) {
      anchors.add(split);
      spans.push([first, split], [split, last]);
    }
  }
  const indices = [...anchors].sort((a, b) => a - b);
  const sampled = [];
  for (let i = 1; i < indices.length; i++) {
    const a = chain[indices[i - 1]], b = chain[indices[i]];
    const count = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 7));
    for (let j = 0; j < count; j++) {
      sampled.push({x: a.x + (b.x - a.x) * j / count, y: a.y + (b.y - a.y) * j / count});
    }
  }
  return sampled;
}

export function readGlyph(character, family, weight = 900) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.ceil(EM * 1.3);
  const ink = canvas.getContext('2d', {willReadFrequently: true});
  ink.font = `${weight} ${EM}px ${family}`;
  const x = EM * .12, baseline = EM * .98;
  ink.fillText(character, x, baseline);
  const rgba = ink.getImageData(0, 0, canvas.width, canvas.height).data;
  const alpha = new Uint8Array(canvas.width * canvas.height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[i * 4 + 3];
  const contours = trace(alpha, canvas.width, canvas.height);
  if (!contours.length) throw new Error('No ink for ' + character);
  let xmin = Infinity, ymin = Infinity, xmax = -Infinity, ymax = -Infinity;
  for (const ring of contours) for (const p of ring) {
    xmin = Math.min(xmin, p.x); xmax = Math.max(xmax, p.x);
    ymin = Math.min(ymin, p.y); ymax = Math.max(ymax, p.y);
  }
  const w = xmax - xmin, h = ymax - ymin;
  const rings = contours.map(ring => simplify(ring).map(p => ({x: (p.x - xmin) / w, y: (p.y - ymin) / h})));
  return {
    rings, emWidth: w / EM, emHeight: h / EM,
    // Lay the native 1-em SVG text exactly over the sampled silhouette.
    textTransform: `translate(${(x - xmin) / w} ${(baseline - ymin) / h}) scale(${EM / w} ${EM / h})`
  };
}

export function prepareFeet(character, shape) {
  const start = {'目': .62, '崎': .62, '奏': .77}[character];
  for (const ring of shape.rings) for (const p of ring) {
    const bend = ramp(start, 1, p.y);
    if (character === '崎') {
      p.left = bend * (1 - ramp(.27, .40, p.x));
      p.right = bend * ramp(.66, .83, p.x);
    } else {
      p.left = bend * (1 - ramp(.27, .55, p.x));
      p.right = bend * ramp(.46, .73, p.x);
    }
    p.arch = character === '目' ? bend * Math.exp(-(((p.x - .5) / .22) ** 2)) : 0;
  }
}

export function walkingInk(shape, beat, amplitude, direction) {
  const swing = Math.sin(beat);
  const leftLift = Math.max(0, Math.cos(beat));
  const rightLift = Math.max(0, -Math.cos(beat));
  return pathData(shape.rings, p => ({
    x: p.x + amplitude * direction * .073 * swing * (p.left - p.right),
    y: p.y + amplitude * ((.056 - .14 * leftLift) * p.left + (.056 - .14 * rightLift) * p.right - .10 * p.arch)
  }));
}

export function openKai(point, amount) {
  const left = ramp(.54, .87, point.y) * (1 - ramp(.49, .56, point.x));
  const right = ramp(.56, .79, point.y) * ramp(.53, .63, point.x);
  return {x: point.x + amount * (.047 * right - .145 * left), y: point.y + .040 * amount * left};
}

export function horizontalCuts(rings, y) {
  const cuts = [];
  for (const ring of rings) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      if ((a.y > y) === (b.y > y)) continue;
      cuts.push(a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y));
    }
  }
  return cuts.sort((a, b) => a - b);
}

export function belowRightCut(ring, divider, y) {
  // Clip the actual terminal to two half-planes; retain its rounded face as it starts moving.
  function clip(points, axis, boundary) {
    const result = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i + 1) % points.length];
      if (a[axis] >= boundary) result.push(a);
      if ((a[axis] >= boundary) !== (b[axis] >= boundary)) {
        const t = (boundary - a[axis]) / (b[axis] - a[axis]);
        result.push({x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y)});
      }
    }
    return result;
  }
  return clip(clip(ring, 'x', divider), 'y', y);
}
