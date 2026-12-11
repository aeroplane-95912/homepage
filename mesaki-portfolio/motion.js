import {openKai, pathData, prepareFeet, readGlyph, smooth, walkingInk} from './glyphs.js?v=4';
import {measureStem, PerimeterStroke} from './perimeter.js?v=3';
import {ReadingStream} from './reading.js?v=4';

const NS = 'http://www.w3.org/2000/svg';
const stage = document.querySelector('#stage');
const hero = document.querySelector('.hero');
const letters = document.querySelector('#letters');
const trail = document.querySelector('#extensions');
const ribbon = document.querySelector('#ribbon');
const terminal = document.querySelector('#terminal');
const arrow = document.querySelector('#tip');
const cut = document.querySelector('#stem-cut path');
const cue = document.querySelector('.scroll-cue');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stream = new ReadingStream(document.querySelector('#readings'));
let heroVisible = true;
const timing = {entry: 2.18, turn: 2.35, impact: 3.35, land: 4.13, zoom: 4.34, extend: 4.91, end: 7.65};
const playbackRate = 2;
const duration = timing.end / playbackRate;
const clamp = t => Math.max(0, Math.min(1, t));
const mix = (from, to, t) => from + (to - from) * t;
const out = t => 1 - (1 - clamp(t)) ** 3;
function svg(tag, attrs) {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
}

const actors = ['目', '崎', '奏', '介'].map((character, i) => {
  const group = svg('g', {'data-character': character});
  const native = svg('text', {class: 'glyph-text', x: 0, y: 0});
  native.textContent = character;
  const ink = svg('path', {'fill-rule': 'evenodd', display: 'none'});
  group.append(native, ink);
  letters.append(group);
  return {character, group, native, ink, phase: [0, 1.7, 3.2, 0][i], direction: [1, -1, 1, 0][i]};
});

let width, height, layout, stroke;
let elapsed = 0, request = 0, origin = null, running = false;
let loadedFace = '', fontRevision = 0, started = false;
const still = new URLSearchParams(location.search).get('frame');

function pose(actor, x, y, emWidth, emHeight = emWidth, angle = 0, opticalWidth = 1) {
  return {
    x, y, w: emWidth * actor.shape.emWidth * opticalWidth,
    h: emHeight * actor.shape.emHeight, angle
  };
}

function interpolate(a, b, t) {
  return {x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t), angle: mix(a.angle, b.angle, t)};
}

function resize() {
  if (!actors[0].shape) return;
  width = hero.clientWidth;
  height = hero.clientHeight;
  if (!width || !height) return;
  stage.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const unit = Math.min(width / 1440, height / 900);
  const portrait = width < height * .90;
  const phone = Math.min(width, height * .60);
  const small = Math.min(height * .128, Math.max(36, width * (portrait ? .125 : .080)));
  const center = {x: width * .50, y: height * .49};
  const initial = [[.13, .36, -8], [.83, .39, 6], [.27, .78, -7], [1.10, -.13, 28]];
  const cluster = [[-.61, -.13, -3], [.54, -.38, 4], [-.08, .54, -1], [0, 0, -317]];
  const landed = [[.18, .48, -8], [.44, .30, 7], [.43, .68, -7], [.74, .52, -353]];
  const final = portrait ? [
    [.228, .49, phone * .36, Math.min(phone * .91, height * .52)],
    [.59, .255, phone * .35, phone * .35],
    [.515, .758, phone * .30, phone * .30],
    [.693, .495, phone * .41, phone * .48]
  ] : [
    [.187, .49, unit * 350, unit * 594], [.438, .294, unit * 294, unit * 294],
    [.438, .690, unit * 294, unit * 294], [.745, .506, unit * 478, unit * 478]
  ];
  layout = actors.map((actor, i) => {
    const opticalWidth = i === 0 ? 1.16 : 1;
    const at = (spec, size) => pose(actor, width * spec[0], height * spec[1], size, size, spec[2], opticalWidth);
    return {
      start: at(initial[i], small),
      gather: pose(actor, center.x + small * cluster[i][0], center.y + small * cluster[i][1], small, small, cluster[i][2], opticalWidth),
      landing: at(landed[i], small * 1.06),
      poster: pose(actor, width * final[i][0], height * final[i][1], final[i][2], final[i][3], i === 3 ? -360 : 0, opticalWidth)
    };
  });
  if (portrait) {
    const [eye, saki, so, kai] = layout.map(item => item.poster);
    const gap = Math.max(8, phone * .027);
    saki.x = Math.max(saki.x, eye.x + eye.w / 2 + gap + saki.w / 2);
    saki.y = Math.min(saki.y, kai.y - kai.h / 2 - gap - saki.h / 2);
    so.y = Math.max(so.y, eye.y + eye.h / 2 + gap + so.h / 2);
  }
  // Keep the four ink silhouettes inside the opening of their own frame.
  // The visible frame width is proportional to the scaled right-hand stem.
  const posters = layout.map(item => item.poster);
  const stem = actors[3].stem;
  const unscaledRim = stem.width * posters[3].w;
  const gap = Math.max(6, Math.min(width, height) * .014);
  let fit = 1;
  for (const p of posters) {
    const left = width / 2 - p.x + p.w / 2;
    const right = p.x - width / 2 + p.w / 2;
    const top = height / 2 - p.y + p.h / 2;
    const bottom = p.y - height / 2 + p.h / 2;
    fit = Math.min(fit, (width / 2 - gap) / (Math.max(left, right) + unscaledRim),
      (height / 2 - gap) / (Math.max(top, bottom) + unscaledRim));
  }
  for (const p of posters) {
    p.x = width / 2 + (p.x - width / 2) * fit;
    p.y = height / 2 + (p.y - height / 2) * fit;
    p.w *= fit;
    p.h *= fit;
  }
  const [eye, , so, kai] = posters;
  const stemInside = kai.x + (stem.center - stem.width / 2 - .5) * kai.w;
  const corridor = Math.max(25, gap * 3.1);
  const roomToShift = so.y - so.h / 2 > eye.y + eye.h / 2
    ? so.w / 2 + unscaledRim * fit + gap
    : eye.x + (eye.w + so.w) / 2 + gap;
  so.x = Math.max(Math.min(so.x, roomToShift), Math.min(so.x, stemInside - so.w / 2 - corridor));
  // Leave a passage under 奏, so a rebound can reach the left side of the frame.
  const availableHeight = 2 * (height - unscaledRim * fit - corridor * 1.65 - so.y);
  so.h = Math.max(so.h * .7, Math.min(so.h, availableHeight));
  stroke = new PerimeterStroke(actors[3].openShape, stem, posters[3], width, height);
  cut.setAttribute('d', stroke.cutPath);
  document.body.style.setProperty('--stem-width', `${stroke.rim}px`);
  hero.style.setProperty('--arrow-base', `${stroke.arrowBase}px`);
  hero.style.setProperty('--arrow-height', `${stroke.arrowHeight}px`);
  hero.style.setProperty('--cue-size', `${stroke.labelSize}px`);
  stream.configure(width, height, posters, actors, stroke);
  render(elapsed);
  refreshStream();
}

function flight(index, t) {
  const {start, gather, landing, poster} = layout[index];
  const actor = actors[index];
  const beat = t * 15.5 + actor.phase;
  const motion = {opacity: 1, walk: 0, beat, strain: 0, axis: 0};
  let p;
  if (t < timing.impact && index !== 3) {
    const advance = smooth((t - .22) / (timing.impact - .22));
    p = interpolate(start, gather, advance);
    motion.opacity = smooth(t / .64);
    motion.walk = smooth((t - .12) / .37) * (1 - smooth((t - 3.03) / .32));
    const step = Math.sin(beat), lift = step * step * motion.walk;
    p.y -= p.h * .051 * lift;
    p.angle += (step * 3.5 + actor.direction * 1.4) * motion.walk;
    const stretch = 1 + .047 * lift - .021 * motion.walk;
    p.h *= stretch;
    p.w /= stretch;
  } else if (t < timing.impact) {
    const advance = clamp((t - timing.entry) / (timing.impact - timing.entry));
    const turn = clamp((t - timing.turn) / (timing.impact - timing.turn));
    p = interpolate(start, gather, advance ** 1.66);
    p.angle = mix(start.angle, gather.angle, turn * turn);
    motion.opacity = smooth((t - timing.entry) / .12);
    motion.strain = .17 * smooth(advance) + .028 * Math.sin(turn * Math.PI);
    motion.axis = Math.atan2(gather.y - start.y, gather.x - start.x);
  } else if (t < timing.land) {
    const f = clamp((t - timing.impact) / (timing.land - timing.impact));
    const travel = 1 - (1 - f) ** 2.45;
    p = interpolate(gather, landing, travel);
    const arc = height * [ .17, .12, .075, .145 ][index];
    p.y -= 4 * f * (1 - f) * arc;
    p.angle += [-24, 27, -29, -25][index] * Math.sin(Math.PI * f);
    const velocity = 2.45 * (1 - f) ** 1.45;
    motion.axis = Math.atan2((landing.y - gather.y) * velocity - 4 * (1 - 2 * f) * arc, (landing.x - gather.x) * velocity);
    motion.strain = .155 * Math.sin(Math.PI * Math.min(1, f * 1.15)) * (1 - f * .55);
    const squash = .12 * (1 - smooth(f / .14));
    p.h *= 1 - squash;
    p.w /= 1 - squash;
  } else if (t < timing.zoom) {
    p = {...landing};
    const f = clamp((t - timing.land) / (timing.zoom - timing.land));
    const spring = Math.sin(f * Math.PI);
    const squash = 1 - .14 * (1 - smooth(f / .25)) + .038 * spring;
    p.h *= squash;
    p.w /= squash;
    p.y += (landing.h - p.h) / 2 - spring * height * .024;
  } else {
    const f = clamp((t - timing.zoom) / (timing.extend - timing.zoom));
    p = interpolate(landing, poster, out(f));
    p.y -= Math.sin(f * Math.PI) * height * .012;
  }
  return {...motion, pose: p};
}

function drawActor(actor, index, t, reach) {
  const motion = flight(index, t);
  const p = motion.pose;
  const axis = motion.axis * 180 / Math.PI;
  const stretch = 1 + motion.strain;
  // Stretch along the direction of travel while the glyph rotates independently.
  // Reciprocal scaling preserves the amount of ink through a stride or tumble.
  actor.group.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${axis}) scale(${stretch} ${1 / stretch}) rotate(${p.angle - axis}) scale(${p.w} ${p.h}) translate(-.5 -.5)`);
  actor.group.setAttribute('opacity', motion.opacity);
  const walking = motion.walk > .0001;
  const extending = index === 3 && reach > 0;
  actor.native.setAttribute('display', walking || extending ? 'none' : 'inline');
  actor.ink.setAttribute('display', walking || extending ? 'inline' : 'none');
  if (walking) actor.ink.setAttribute('d', walkingInk(actor.shape, motion.beat, motion.walk, actor.direction));
  if (extending) {
    actor.ink.setAttribute('d', pathData(actor.shape.rings, point => openKai(point, reach)));
    actor.ink.setAttribute('clip-path', 'url(#stem-cut)');
  }
}

function render(seconds) {
  elapsed = seconds;
  if (!layout) return;
  const t = seconds * playbackRate;
  const run = clamp((t - timing.extend) / (timing.end - timing.extend));
  const reach = out((t - timing.extend) / .86);
  if (run > 0 && reach < 1) {
    const kai = actors[3];
    const opening = {rings: kai.shape.rings.map(ring => ring.map(point => openKai(point, reach)))};
    const movingStroke = new PerimeterStroke(opening, measureStem(opening), layout[3].poster, width, height);
    cut.setAttribute('d', movingStroke.cutPath);
    movingStroke.paint(movingStroke.length * (1 - (1 - run) ** 1.85), ribbon, terminal, arrow);
  } else if (run > 0) {
    cut.setAttribute('d', stroke.cutPath);
    stroke.paint(stroke.length * (1 - (1 - run) ** 1.85), ribbon, terminal, arrow);
  }
  actors.forEach((actor, i) => drawActor(actor, i, t, reach));
  trail.setAttribute('display', run > 0 ? 'inline' : 'none');
  hero.classList.toggle('is-complete', t >= timing.end);
  refreshStream();
  document.body.dataset.motionPhase = t < .64 ? 'fade-in' : t < timing.entry ? 'walking' : t < timing.impact ? 'falling' : t < timing.land ? 'scatter' : t < timing.zoom ? 'bounce' : t < timing.extend ? 'enlarge' : t < timing.end ? 'drawing' : 'complete';
}

function refreshStream() {
  stream.setActive(Boolean(layout && elapsed >= duration && still === null &&
    !reduced.matches && heroVisible && !document.hidden));
}

function tick(now) {
  if (!running) return;
  if (origin === null) origin = now - elapsed * 1000;
  render(Math.min(duration, (now - origin) / 1000));
  if (elapsed < duration) request = requestAnimationFrame(tick);
  else running = false;
}
function seek(seconds) {
  running = false;
  cancelAnimationFrame(request);
  render(Math.min(duration, Math.max(0, Number(seconds) || 0)));
  if (elapsed < duration) stream.reset();
}
function replay() {
  seek(0);
  origin = null;
  running = true;
  window.scrollTo({top: 0, behavior: 'instant'});
  request = requestAnimationFrame(tick);
}

async function prepareFont() {
  const revision = ++fontRevision;
  const adobe = document.documentElement.classList.contains('wf-neokuro-vf-n9-active');
  const family = adobe ? 'neokuro-vf' : '"Neokuro Local", "Portfolio Sans", sans-serif';
  if (family === loadedFace) return;
  // The kit and the fallback both have a real, measurable ink surface.
  await document.fonts.load(`900 32px ${family}`, '目崎奏介').catch(() => {});
  if (revision !== fontRevision) return;
  const shapes = actors.map(actor => readGlyph(actor.character, family));
  actors.forEach((actor, i) => {
    actor.shape = shapes[i];
    if (i < 3) prepareFeet(actor.character, actor.shape);
    else {
      actor.openShape = {rings: actor.shape.rings.map(ring => ring.map(point => openKai(point, 1)))};
      actor.stem = measureStem(actor.openShape);
    }
    actor.native.style.fontFamily = family;
    actor.native.setAttribute('transform', actor.shape.textTransform);
  });
  loadedFace = family;
  hero.classList.remove('static-title');
  stage.dataset.face = adobe ? 'neokuro-vf' : 'fallback';
  resize();
  if (!started) {
    started = true;
    if (still !== null) seek(still);
    else if (reduced.matches || location.hash === '#about') seek(duration);
    else replay();
  }
}

function startArtwork() {
  prepareFont().catch(() => {
    // Keep the title and navigation usable in browsers that block canvas readback.
    hero.classList.add('static-title', 'is-complete');
  });
}

document.querySelectorAll('.replay, .text-replay').forEach(button => button.addEventListener('click', replay));
document.querySelector('.skip-intro').addEventListener('click', () => {
  seek(duration);
  cue.focus({preventScroll: true});
});
document.addEventListener('visibilitychange', () => {
  refreshStream();
  cancelAnimationFrame(request);
  if (!document.hidden && running) {
    origin = null;
    request = requestAnimationFrame(tick);
  }
});
reduced.addEventListener('change', event => {
  if (event.matches) seek(duration);
  refreshStream();
});
new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  refreshStream();
}).observe(hero);
new ResizeObserver(resize).observe(hero);
document.querySelector('#year').textContent = new Date().getFullYear();
window.portfolioMotion = {seek, replay, duration};
window.addEventListener('portfolio-font-active', startArtwork);
Promise.resolve(window.portfolioFontReady).then(startArtwork);
