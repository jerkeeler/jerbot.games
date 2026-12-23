import {
  advanceJet,
  flight,
  radius,
  randomSequence,
  type Scene,
  type Ejection,
  type Particle
} from './scene';

type Context = CanvasRenderingContext2D;

function glow(ctx: Context, radius: number, color: string, aspect = 1) {
  ctx.save();
  ctx.scale(1, aspect);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'transparent');
  ctx.fillStyle = gradient;
  ctx.fillRect(-radius, -radius, 2 * radius, 2 * radius);
  ctx.restore();
}

function star(ctx: Context, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, Math.PI * 2);
  ctx.fill();

  if (size > 0.9) {
    ctx.globalAlpha *= 0.18;
    glow(ctx, size * 5, color);
  }
  ctx.restore();
}

// Bake the thin spikes into the drifting background so they never blink between pixels.
function flares(ctx: Context, width: number, height: number, scale: number, seed: number) {
  const random = randomSequence(seed);
  const colors = ['#ffa476', '#93ccff', '#b5d8ff'];
  for (const [i, color] of colors.entries()) {
    const x = width * (0.5 + (i === 0 ? -1 : 1) * (0.22 + random() * 0.18));
    const y = height * (0.5 + (i === 1 ? -1 : 1) * (0.24 + random() * 0.16));
    ctx.save();
    ctx.translate((Math.floor(x * scale) + 0.5) / scale, (Math.floor(y * scale) + 0.5) / scale);
    ctx.globalAlpha = 1;
    star(ctx, 0, 0, 1.5 + random() * 0.2, color);
    ctx.globalAlpha = 0.18;
    glow(ctx, 24, color);
    ctx.globalAlpha = 0.65;
    glow(ctx, 36, color, 0.021);
    ctx.rotate(Math.PI / 2);
    glow(ctx, 29, color, 0.025);
    glow(ctx, 2, 'white');
    ctx.restore();
  }
}

export function drawSky(canvas: HTMLCanvasElement, scene: Scene) {
  const ctx = canvas.getContext('2d');
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!ctx || !width || !height) return;

  const area = width * height;
  const scale = Math.min(window.devicePixelRatio, 2, Math.sqrt(5_000_000 / area));
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.scale(scale, scale);
  dustLane(ctx, width, height, scene.dustSeed);
  flares(ctx, width, height, scale, scene.flareSeed);

  const random = randomSequence(scene.skySeed);
  const colors = ['#accfff', '#eeeaff', '#86beff', '#f8fbff', '#ffa46b'];
  for (let i = 0; i < Math.min(area / 2000, 2500); i++) {
    ctx.globalAlpha = 0.3 + random() * 0.56;
    const size = 0.32 + random() ** 3 * 0.63;
    star(
      ctx,
      random() * width,
      random() * height,
      size,
      colors[Math.floor(random() * colors.length)]
    );
  }
}

function dustLane(ctx: Context, width: number, height: number, seed: number) {
  const random = randomSequence(seed);
  ctx.fillStyle = '#86bafe';
  for (let i = 0; i < Math.min((width * height) / 80, 24000); i++) {
    const x = random();
    const spread = random() + random() + random() - 1.5;
    const y = 0.93 - x * 0.86 + spread * 0.18 + Math.sin(x * 14) * 0.035;
    ctx.globalAlpha = 0.035 + random() * 0.17;
    ctx.fillRect(x * width, y * height, 0.65, 0.65);
  }
}

function corona(ctx: Context) {
  // Draw in local coordinates with the sun on the right limb.
  const rim = ctx.createLinearGradient(-radius, 0, radius, 0);
  rim.addColorStop(0, '#53488422');
  rim.addColorStop(0.55, '#aa88f570');
  rim.addColorStop(0.86, '#deb1ff');
  rim.addColorStop(0.98, '#ffdbca');
  rim.addColorStop(1, '#fff8de');

  // Fade the halo radially while preserving the variation along the limb.
  ctx.fillStyle = rim;
  ctx.fillRect(-360, -360, 720, 720);
  const falloff = ctx.createRadialGradient(0, 0, radius, 0, 0, radius + 100);
  falloff.addColorStop(0, '#ffffff88');
  falloff.addColorStop(0.06, '#ffffff45');
  falloff.addColorStop(0.2, '#ffffff20');
  falloff.addColorStop(0.5, '#ffffff09');
  falloff.addColorStop(1, 'transparent');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = falloff;
  ctx.fillRect(-360, -360, 720, 720);

  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rim;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, 2 * Math.PI);
  ctx.lineWidth = 2.6;
  ctx.stroke();
}

function streamers(ctx: Context, random: () => number) {
  // Short, open wisps soften the edge beneath the moving jets.
  for (let i = 0; i < 95; i++) {
    ctx.save();
    const angle = (random() - 0.5) * Math.PI * 2;
    ctx.rotate(angle);
    ctx.translate(radius - 2, 0);
    const height = 4 + random() ** 3 * 14;
    const lean = (random() - 0.5) * height;
    ctx.strokeStyle = Math.abs(angle) < 0.65 ? '#ff975d' : '#bc98ff';
    ctx.globalAlpha = 0.008 + 0.036 * Math.cos(angle / 2) ** 4;
    ctx.lineWidth = 0.6;
    for (let j = 0; j < 40; j++) {
      const h = height * (0.4 + random() * 0.6);
      const w = (random() - 0.5) * h;
      ctx.beginPath();
      ctx.moveTo(0, w);
      ctx.quadraticCurveTo(h * 0.6, w, h, lean + w * 1.4);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function lensedStars(ctx: Context, random: () => number) {
  // Stretch background points tangentially as they approach the limb.
  for (let i = 0; i < 160; i++) {
    const distance = 6 + random() ** 2 * 95;
    const angle = random() * 2 * Math.PI;
    const arc = (random() ** 3 * 0.65 + 0.02) / distance;
    ctx.strokeStyle = i % 5 ? '#b3caff' : '#ffb075';
    ctx.globalAlpha = 0.12 + random() * 0.46;
    ctx.lineWidth = 0.35 + random() * 0.6;
    ctx.beginPath();
    ctx.arc(0, 0, radius + distance, angle, angle + arc);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawEclipse(canvas: HTMLCanvasElement, scene: Scene) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = canvas.height = 1600;
  ctx.scale(2, 2);
  ctx.translate(400, 400);
  const random = randomSequence(scene.coronaSeed);
  ctx.rotate(scene.initialAngle);
  corona(ctx);
  streamers(ctx, random);
  lensedStars(ctx, random);

  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#010104';
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, 2 * Math.PI);
  ctx.fill();

  ctx.translate(radius, 0);
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, 120, '#ff784029');
  glow(ctx, 61, '#ff843d66');
  glow(ctx, 25, '#ff9938a8');
  glow(ctx, 12, '#ffbd72');
  glow(ctx, 6, '#ffffe6');
  ctx.rotate(-scene.initialAngle);
  glow(ctx, 86, '#ffbc8355', 0.015);
  ctx.rotate(Math.PI / 2);
  glow(ctx, 42, '#ffce9288', 0.02);
}

function createStars(width: number, height: number, seed: number) {
  const random = randomSequence(seed);
  const extent = Math.hypot(width, height) / 2;
  const stars = [];
  for (let i = 0; i < Math.min(extent ** 2 / 900, 2200); i++) {
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * extent;
    stars.push({
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      size: 0.5 + random() ** 2 * 0.7,
      color: ['#b1d9ff', '#ffffff', '#a0bcff', '#ffd3a1'][i % 4],
      light: 0
    });
  }
  return stars;
}

type Pointer = { x: number; y: number };

function moveStars(
  ctx: Context,
  stars: ReturnType<typeof createStars>,
  time: number,
  pointer: Pointer
) {
  for (const [i, s] of stars.entries()) {
    const angle = time * s.size * 0.0018;
    const x = s.x * Math.cos(angle) - s.y * Math.sin(angle);
    const y = s.x * Math.sin(angle) + s.y * Math.cos(angle);
    const distance = (x - pointer.x) ** 2 + (y - pointer.y) ** 2;
    const light = Math.max(0, 1 - distance / 18000) ** 2;
    s.light += (light - s.light) * (light > s.light ? 0.16 : 0.065);
    const twinkle = 0.74 + 0.23 * Math.sin(i * 7 + time * (0.35 + s.size * 0.4));
    ctx.globalAlpha = Math.min(1, twinkle + s.light);
    star(ctx, x, y, s.size, s.color);
    if (s.light > 0.02) {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = s.light * 0.36;
      glow(ctx, 14, s.color);
      glow(ctx, 4, 'white');
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

// Trace only the recent path. Each particle rises from one point before falling back.
function drawJet(ctx: Context, particles: Particle[], progress: number, height: number) {
  const trail = 0.065;
  for (const particle of particles) {
    const head = flight(particle, progress, height);
    if (!head) continue;
    const tail = flight(particle, progress - trail, height);
    ctx.globalAlpha = head.brightness * 0.14;
    ctx.beginPath();
    ctx.moveTo(tail?.x ?? 0, tail?.y ?? 0);
    ctx.lineTo(head.x, head.y);
    ctx.stroke();
    ctx.fillRect(head.x, head.y, 1.3, 1.3);
  }
}

function activeCorona(ctx: Context, time: number, jets: Scene['jets']) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const jet of jets) {
    const progress = advanceJet(jet, time);
    ctx.save();
    ctx.rotate(jet.angle);
    ctx.translate(radius - 1, 0);
    ctx.strokeStyle = ctx.fillStyle = jet.warm ? '#ff9a68' : '#ce95ff';
    ctx.globalAlpha = Math.sin(Math.PI * progress) ** 2 * 0.17;
    glow(ctx, jet.height + 8, jet.warm ? '#ff7841' : '#cc91ff');
    drawJet(ctx, jet.particles, progress, jet.height);
    ctx.restore();
  }
  ctx.restore();
}

function drawEjection(ctx: Context, event: Ejection, time: number, width: number, height: number) {
  const age = time - event.start;
  if (age < 0) return;
  const progress = age / event.duration;
  const { angle, tilt } = event;
  // Measure the distance to the viewport edge along the escaping plume.
  const dx = Math.cos(angle + tilt);
  const dy = Math.sin(angle + tilt);
  const edgeX = (width / 2 - Math.sign(dx) * radius * Math.cos(angle)) / Math.abs(dx);
  const edgeY = (height / 2 - Math.sign(dy) * radius * Math.sin(angle)) / Math.abs(dy);
  const travel = Math.min(edgeX, edgeY) * progress ** 1.65;
  const length = 24 + travel * 2.3;
  const spread = 12 + Math.sqrt(travel) * event.spread;
  const intensity = event.strength * Math.sin(Math.PI * progress) ** 2;
  ctx.save();
  ctx.rotate(angle);
  ctx.translate(radius - 4, 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = intensity * 0.41;
  glow(ctx, 98, '#ff6d27');
  ctx.strokeStyle = ctx.fillStyle = '#ff9958';
  drawJet(ctx, event.particles, progress, 82 * event.strength);
  ctx.rotate(tilt);
  solarWind(ctx, length, spread, intensity, age, event.seed);
  ctx.restore();
}

// Vary the velocity and launch direction so the leading edge separates into wisps.
function solarWind(
  ctx: Context,
  length: number,
  spread: number,
  intensity: number,
  age: number,
  seed: number
) {
  const random = randomSequence(seed);
  for (let i = 0; i < 140; i++) {
    const speed = 0.28 + random() * 0.85;
    const reach = length * speed;
    const drift = random() - 0.5;
    const wave = Math.sin(speed * 9 + age * 0.34 + drift);
    const tip = spread * (wave * 0.48 + drift * 1.6 + 0.25);
    const root = 12 * drift;
    const bend = spread * (drift * 0.5 - wave * 0.24);
    const gradient = ctx.createLinearGradient(0, 0, reach, 0);
    gradient.addColorStop(0, '#ffb14e');
    gradient.addColorStop(0.42, '#ff602e99');
    gradient.addColorStop(1, '#ec568800');
    ctx.strokeStyle = gradient;
    ctx.globalAlpha = 0.044 * intensity;
    ctx.lineWidth = i % 4 ? 0.8 : 5;
    ctx.beginPath();
    ctx.moveTo(0, root);
    ctx.bezierCurveTo(reach * 0.33, bend, reach * 0.67, tip - bend, reach, tip);
    ctx.stroke();

    ctx.fillStyle = i % 3 ? '#ff9958' : '#ffdc91';
    for (let j = 0; j < 9; j++) {
      const t = random();
      const u = 1 - t;
      const y = u ** 3 * root + 3 * u * t * (u * bend + t * (tip - bend)) + t ** 3 * tip;
      const size = 0.4 + random() ** 3 * 1.5;
      ctx.globalAlpha = intensity * (0.1 + random() * 0.7);
      ctx.fillRect(reach * t, y + (random() - 0.5) * spread * t * 0.35, size, size);
    }
  }
}

export function animateSky(canvas: HTMLCanvasElement, eclipse: HTMLCanvasElement, scene: Scene) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: Infinity, y: Infinity };
  let stars: ReturnType<typeof createStars> = [];
  let width = 0;
  let height = 0;
  let scale = 1;
  let event = scene.nextEjection();
  let frame = 0;
  let previous = 0;
  const start = performance.now();

  function render(now: number) {
    if (!ctx) return;
    if (!reduced.matches) frame = requestAnimationFrame(render);
    if (previous && now - previous < 32) return;
    previous = now;
    const time = reduced.matches ? 0 : (now - start) / 1000;
    ctx.clearRect(-width / 2, -height / 2, width, height);
    moveStars(ctx, stars, time, pointer);
    ctx.save();
    ctx.scale(scale, scale);
    activeCorona(ctx, time, scene.jets);
    if (time >= event.start + event.duration) event = scene.nextEjection(time);
    drawEjection(ctx, event, time, width / scale, height / scale);
    ctx.restore();
  }

  function resize() {
    if (!ctx) return;
    cancelAnimationFrame(frame);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(window.devicePixelRatio, 2, Math.sqrt(2_000_000 / (width * height)));
    canvas.width = width * density;
    canvas.height = height * density;
    ctx.scale(density, density);
    ctx.translate(width / 2, height / 2);
    scale = eclipse.clientWidth / 800;
    stars = createStars(width, height, scene.starSeed);
    previous = 0;
    render(performance.now());
  }

  function illuminate(event: PointerEvent) {
    if (event.pointerType === 'touch' || reduced.matches) return;
    pointer.x = event.clientX - width / 2;
    pointer.y = event.clientY - height / 2;
  }

  function resetPointer() {
    pointer.x = pointer.y = Infinity;
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  reduced.addEventListener('change', resize);
  window.addEventListener('pointermove', illuminate);
  document.documentElement.addEventListener('pointerleave', resetPointer);
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    reduced.removeEventListener('change', resize);
    window.removeEventListener('pointermove', illuminate);
    document.documentElement.removeEventListener('pointerleave', resetPointer);
  };
}
