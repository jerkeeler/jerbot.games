// Keep the sky stable when the viewport changes.
function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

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
  if (size > 1.4) {
    glow(ctx, 24, color);
    ctx.globalAlpha = 0.65;
    glow(ctx, 36, color, 0.018);
    ctx.rotate(Math.PI / 2);
    glow(ctx, 29, color, 0.018);
    glow(ctx, 2, 'white');
  }
  ctx.restore();
}

export function drawSky(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!ctx || !width || !height) return;

  const area = width * height;
  const scale = Math.min(window.devicePixelRatio, 2, Math.sqrt(5_000_000 / area));
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.scale(scale, scale);
  dustLane(ctx, width, height);

  const random = randomSequence(47);
  const colors = ['#accfff', '#eeeaff', '#86beff', '#f8fbff', '#ffa46b'];
  for (let i = 0; i < Math.min(area / 1250, 3500); i++) {
    ctx.globalAlpha = 0.32 + random() * 0.68;
    const size = 0.32 + random() ** 3 * 0.87;
    star(
      ctx,
      random() * width,
      random() * height,
      size,
      colors[Math.floor(random() * colors.length)]
    );
  }
  ctx.globalAlpha = 1;
  star(ctx, width * 0.17, height * 0.85, 1.6, '#ffa476');
  star(ctx, width * 0.75, height * 0.16, 1.7, '#93ccff');
  star(ctx, width * 0.81, height * 0.71, 1.5, '#b5d8ff');
}

function dustLane(ctx: Context, width: number, height: number) {
  const random = randomSequence(4);
  ctx.fillStyle = '#86bafe';
  for (let i = 0; i < Math.min((width * height) / 80, 24000); i++) {
    const x = random();
    const spread = random() + random() + random() - 1.5;
    const y = 0.93 - x * 0.86 + spread * 0.18 + Math.sin(x * 14) * 0.035;
    ctx.globalAlpha = 0.035 + random() * 0.17;
    ctx.fillRect(x * width, y * height, 0.65, 0.65);
  }
}

// The disk spans 62.5% of the 800-unit canvas, matching the CSS silhouette.
const radius = 250;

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

function prominences(ctx: Context) {
  const random = randomSequence(82);
  // Bundles of fine plasma loops rise from neighboring points along the rim.
  for (let i = 0; i < 95; i++) {
    ctx.save();
    const angle = (random() - 0.5) * Math.PI * 2;
    ctx.rotate(angle);
    ctx.translate(radius - 2, 0);
    const height = 4 + random() ** 3 * 25;
    const lean = (random() - 0.5) * height;
    ctx.strokeStyle = Math.abs(angle) < 0.65 ? '#ff975d' : '#bc98ff';
    ctx.globalAlpha = 0.008 + 0.036 * Math.cos(angle / 2) ** 4;
    ctx.lineWidth = 0.6;
    for (let j = 0; j < 40; j++) {
      const h = height * (0.4 + random() * 0.6);
      const w = h * (0.15 + random() * 0.6);
      ctx.beginPath();
      ctx.moveTo(0, -w);
      ctx.bezierCurveTo(h, lean - w, h, lean + w, 0, w);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function lensedStars(ctx: Context) {
  const random = randomSequence(75);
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

export function drawEclipse(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = canvas.height = 1600;
  ctx.scale(2, 2);
  ctx.translate(400, 400);
  ctx.rotate(-0.68);
  corona(ctx);
  prominences(ctx);
  lensedStars(ctx);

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
  ctx.rotate(0.68);
  glow(ctx, 86, '#ffbc8355', 0.015);
  ctx.rotate(Math.PI / 2);
  glow(ctx, 42, '#ffce9288', 0.02);
}
