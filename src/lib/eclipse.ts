import {
  animationDensity,
  attraction,
  starVisible,
  type StarField,
  updateGravity,
  updateLens,
  type Lens,
  type Target,
  plumeAt,
  rayAt,
  radius,
  orbitSeconds,
  randomSequence,
  type Scene,
  type Ejection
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

function star(
  ctx: Context,
  x: number,
  y: number,
  size: number,
  color: string,
  stretch = 0,
  direction = 0
) {
  ctx.save();
  ctx.translate(x, y);
  if (stretch > 0) {
    ctx.rotate(direction);
    ctx.scale(1 + stretch, 1);
  }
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
  rim.addColorStop(0, '#acb9e57a');
  rim.addColorStop(0.55, '#d0d5ffe0');
  rim.addColorStop(0.86, '#ffe8ef');
  rim.addColorStop(0.98, '#ffe3c9');
  rim.addColorStop(1, '#fff8de');

  // Fade the halo radially while preserving the variation along the limb.
  ctx.fillStyle = rim;
  ctx.fillRect(-360, -360, 720, 720);
  const falloff = ctx.createRadialGradient(0, 0, radius, 0, 0, radius + 100);
  falloff.addColorStop(0, '#ffffffaa');
  falloff.addColorStop(0.06, '#ffffff57');
  falloff.addColorStop(0.2, '#ffffff23');
  falloff.addColorStop(0.5, '#ffffff09');
  falloff.addColorStop(1, 'transparent');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = falloff;
  ctx.fillRect(-360, -360, 720, 720);

  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rim;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, 2 * Math.PI);
  ctx.lineWidth = 3.1;
  ctx.stroke();
}

function lensedStars(ctx: Context, random: () => number) {
  // Stretch background points tangentially as they approach the limb.
  for (let i = 0; i < 160; i++) {
    const distance = 6 + random() ** 2 * 116;
    const angle = random() * 2 * Math.PI;
    const arc = (random() ** 3 * 0.89 + 0.031) / distance;
    ctx.strokeStyle = i % 5 ? '#b3caff' : '#ffb075';
    ctx.globalAlpha = 0.08 + random() * 0.24;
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

  const size = Math.min(1600, canvas.clientWidth * 2);
  if (!size || (canvas.width === size && canvas.height === size)) return;
  canvas.width = canvas.height = size;
  ctx.scale(size / 800, size / 800);
  ctx.translate(400, 400);
  const random = randomSequence(scene.coronaSeed);
  ctx.rotate(scene.initialAngle);
  corona(ctx);
  lensedStars(ctx, random);

  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#010104';
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, 2 * Math.PI);
  ctx.fill();

  ctx.translate(radius, 0);
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, 120, '#ff784029');
  glow(ctx, 81, '#ffbd777a');
  glow(ctx, 25, '#ff9938a8');
  glow(ctx, 16, '#ffce92');
  glow(ctx, 6, '#ffffe6');
  ctx.rotate(-scene.initialAngle);
  glow(ctx, 86, '#ffbc8355', 0.015);
  ctx.rotate(Math.PI / 2);
  glow(ctx, 42, '#ffce9288', 0.02);
}

function createStars({ width, height }: StarField, seed: number) {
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
      offset: { x: 0, y: 0 }
    });
  }
  return stars;
}

function moveStars(
  ctx: Context,
  stars: ReturnType<typeof createStars>,
  time: number,
  elapsed: number,
  pointer: Target,
  lens: Lens,
  field: StarField
) {
  const { diskRadius } = field;
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    const angle = time * s.size * 0.0018;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    let x = s.x * cosine - s.y * sine;
    let y = s.x * sine + s.y * cosine;
    let stretch = 0;
    let direction = 0;
    if (lens.strength > 0.001) {
      const dx = lens.x * diskRadius * 0.5 - x;
      const dy = lens.y * diskRadius * 0.5 - y;
      const pull = attraction(dx * dx + dy * dy, diskRadius, lens.strength);
      stretch = pull * 14;
      direction = Math.atan2(dy, dx);
      x += dx * pull;
      y += dy * pull;
    }
    updateGravity(s.offset, pointer.x - x, pointer.y - y, elapsed);
    x += s.offset.x;
    y += s.offset.y;
    if (!starVisible(field, x, y, stretch)) continue;
    ctx.globalAlpha = 0.74 + 0.23 * Math.sin(i * 7 + time * (0.35 + s.size * 0.4));
    star(ctx, x, y, s.size, s.color, stretch, direction);
  }
  ctx.globalAlpha = 1;
}

// Build the fine radial structure once. The filaments follow the same gently
// curving field, with a soft falloff both across and along the streamer.
function streamer(random: () => number, color: [number, number, number]) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const { width, height } = canvas;
  const image = ctx.createImageData(width, height);
  const fibers = Array.from({ length: 512 }, () => 0.25 + random() ** 2 * 0.75);
  const curve = random() * 0.48 - 0.24;
  for (let x = 0; x < width; x++) {
    const t = x / width;
    const fade = Math.min(1, t * 10) * (1 - t) ** 2.2;
    const center = 0.5 + curve * t * (2 - t);
    const spread = 0.62 + 0.28 * Math.cos(t * Math.PI);
    for (let y = 0; y < height; y++) {
      const offset = (y / height - center) / spread;
      if (Math.abs(offset) >= 0.65) continue;
      const position = (offset + 0.65) * 320;
      const i = Math.floor(position);
      const fine = fibers[i] + (fibers[i + 1] - fibers[i]) * (position - i);
      const light = 0.32 + 0.45 * fine + 0.23 * fibers[i >> 2];
      const pixel = 4 * (y * width + x);
      image.data[pixel] = color[0];
      image.data[pixel + 1] = color[1];
      image.data[pixel + 2] = color[2];
      image.data[pixel + 3] = 255 * fade * light * Math.exp(-20 * offset * offset);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function createCorona(seed: number) {
  const random = randomSequence(seed);
  return {
    silver: streamer(random, [202, 220, 255]),
    pearl: streamer(random, [255, 246, 243]),
    gold: streamer(random, [255, 172, 111])
  };
}

type Corona = ReturnType<typeof createCorona>;

function activeCorona(ctx: Context, time: number, scene: Scene, light: Corona, lens: Lens) {
  const sun = scene.initialAngle + (time * Math.PI * 2) / orbitSeconds;
  ctx.globalCompositeOperation = 'lighter';
  for (const ray of scene.rays) {
    const { tilt, length, intensity } = rayAt(ray, time);
    const alignment = Math.cos(ray.angle - sun);
    ctx.save();
    ctx.rotate(ray.angle);
    ctx.translate(radius, 0);
    const tangent = lens.y * Math.cos(ray.angle) - lens.x * Math.sin(ray.angle);
    ctx.rotate(tilt + tangent * lens.strength * 0.36);
    ctx.globalAlpha = intensity * (0.85 + 0.35 * alignment);
    const texture = ray.phase > Math.PI ? light.pearl : light.silver;
    ctx.drawImage(
      texture,
      -length * 0.16,
      -ray.width / 2,
      length * (1.16 - lens.strength * 0.14),
      ray.width
    );
    ctx.restore();
  }
}

function drawEjection(
  ctx: Context,
  event: Ejection,
  time: number,
  width: number,
  height: number,
  light: Corona
) {
  const plume = plumeAt(event, time, width, height);
  if (!plume) return;

  const { tilt, length, intensity } = plume;
  const span = plume.width;
  ctx.save();
  ctx.rotate(event.angle);
  ctx.translate(radius, 0);
  ctx.rotate(tilt);
  ctx.globalAlpha = intensity;
  glow(ctx, 90, '#ff875265');
  ctx.drawImage(light.gold, -length * 0.14, -span * 1.25, length * 1.14, span * 2.5);
  ctx.rotate(event.bend * 0.4);
  ctx.globalAlpha = intensity * 0.65;
  ctx.drawImage(light.pearl, -length * 0.12, -span * 0.5, length * 0.95, span);
  ctx.restore();
}

export function animateSky(
  canvas: HTMLCanvasElement,
  eclipse: HTMLCanvasElement,
  scene: Scene,
  getTarget: () => Target | undefined,
  isWarping: () => boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const light = createCorona(scene.coronaSeed);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: Infinity, y: Infinity };
  const lens = { x: 0, y: 0, strength: 0 };
  let stars: ReturnType<typeof createStars> = [];
  let field: StarField;
  let lastPointerMove = -Infinity;
  let event = scene.nextEjection();
  let frame = 0;
  let previous = 0;
  const start = performance.now();

  function render(now: number) {
    if (!ctx) return;
    if (!reduced.matches) frame = requestAnimationFrame(render);
    // Warp scales the last sky frame. Use 20 fps at rest and 30 during interaction.
    const target = getTarget();
    const interactive = target || lens.strength > 0.001 || now - lastPointerMove < 1000;
    if (previous && (isWarping() || now - previous < (interactive ? 32 : 48))) return;
    const elapsed = previous ? now - previous : 0;
    updateLens(lens, reduced.matches ? undefined : target, elapsed);
    previous = now;
    const time = reduced.matches ? 0 : (now - start) / 1000;
    const { width, height, diskRadius } = field;
    const scale = diskRadius / radius;
    ctx.clearRect(-width / 2, -height / 2, width, height);
    moveStars(ctx, stars, time, elapsed, pointer, lens, field);
    ctx.save();
    ctx.scale(scale, scale);
    activeCorona(ctx, time, scene, light, lens);
    if (time >= event.start + event.duration) event = scene.nextEjection(time);
    drawEjection(ctx, event, time, width / scale, height / scale, light);
    ctx.restore();
  }

  function resize() {
    if (!ctx) return;
    cancelAnimationFrame(frame);
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const density = animationDensity(width, height, window.devicePixelRatio);
    canvas.width = width * density;
    canvas.height = height * density;
    ctx.scale(density, density);
    ctx.translate(width / 2, height / 2);
    field = { width, height, diskRadius: (radius * eclipse.clientWidth) / 800 };
    stars = createStars(field, scene.starSeed);
    if (reduced.matches) {
      lens.strength = 0;
      resetPointer();
    }
    previous = 0;
    render(performance.now());
  }

  function trackPointer(event: PointerEvent) {
    if (event.pointerType === 'touch' || reduced.matches) return;
    lastPointerMove = performance.now();
    pointer.x = event.clientX - window.innerWidth / 2;
    pointer.y = event.clientY - window.innerHeight / 2;
  }

  function resetPointer() {
    pointer.x = pointer.y = Infinity;
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  reduced.addEventListener('change', resize);
  window.addEventListener('pointermove', trackPointer);
  window.addEventListener('blur', resetPointer);
  document.documentElement.addEventListener('pointerleave', resetPointer);
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    reduced.removeEventListener('change', resize);
    window.removeEventListener('pointermove', trackPointer);
    window.removeEventListener('blur', resetPointer);
    document.documentElement.removeEventListener('pointerleave', resetPointer);
  };
}
