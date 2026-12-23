import { animationDensity } from './scene.ts';

export const warpDuration = 450;

export function shouldWarp(event: MouseEvent, reducedMotion: boolean) {
  return (
    !reducedMotion &&
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function warpFrame(elapsed: number) {
  const t = Math.min(1, Math.max(0, elapsed / warpDuration));
  return {
    progress: t,
    center: 1 - (1 - t) ** 3,
    scale: 1 + 3 * t ** 2,
    opacity: 1 - t ** 5,
    light: Math.sin(Math.PI * t ** 1.4)
  };
}

function createTrails(color: string) {
  return Array.from({ length: 540 }, () => {
    const angle = Math.random() * 2 * Math.PI;
    const distance = 0.035 + Math.random() ** 2;
    return {
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      distance,
      speed: 1.6 + Math.random() * 2.4,
      width: 0.4 + Math.random() ** 3 * 1.8,
      color: Math.random() < 0.45 ? color : '#dceaff'
    };
  });
}

function drawTrails(
  ctx: CanvasRenderingContext2D,
  trails: ReturnType<typeof createTrails>,
  frame: ReturnType<typeof warpFrame>,
  color: string,
  extent: number
) {
  const { progress, light } = frame;
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, extent);
  halo.addColorStop(0, color + '99');
  halo.addColorStop(0.4, color + '22');
  halo.addColorStop(1, 'transparent');
  ctx.globalAlpha = light;
  ctx.fillStyle = halo;
  ctx.fillRect(-extent, -extent, extent * 2, extent * 2);

  // Project the current and previous depth to lengthen the trails as we accelerate.
  const tail = Math.max(0, progress - 0.15);
  for (const star of trails) {
    const far = extent * Math.exp(star.speed * tail ** 2);
    if (far * star.distance > extent * 1.2) continue;
    const near = extent * Math.exp(star.speed * progress ** 2);
    ctx.globalAlpha = light * Math.min(1, ((star.distance * near) / extent) * 1.8);
    const streak = ctx.createLinearGradient(
      star.x * far,
      star.y * far,
      star.x * near,
      star.y * near
    );
    streak.addColorStop(0, 'transparent');
    streak.addColorStop(0.82, star.color);
    streak.addColorStop(1, '#ffffff');
    ctx.strokeStyle = streak;
    ctx.lineWidth = star.width;
    ctx.beginPath();
    ctx.moveTo(star.x * far, star.y * far);
    ctx.lineTo(star.x * near, star.y * near);
    ctx.stroke();
  }
}

export function startWarp(
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
  anchor: HTMLAnchorElement,
  color: string,
  reset: () => void
) {
  const { width, height } = stage.getBoundingClientRect();
  const bounds = anchor.getBoundingClientRect();
  const x = bounds.left + bounds.width / 2;
  const y = bounds.top + bounds.height / 2;
  const extent = Math.hypot(width, height) / 2;
  const density = animationDensity(width, height, window.devicePixelRatio);
  canvas.width = width * density;
  canvas.height = height * density;
  const ctx = canvas.getContext('2d');
  const trails = createTrails(color);
  stage.style.transformOrigin = `${x}px ${y}px`;
  const start = performance.now();
  let request = requestAnimationFrame(render);

  function render(now: number) {
    const frame = warpFrame(now - start);
    const dx = (width / 2 - x) * frame.center;
    const dy = (height / 2 - y) * frame.center;
    stage.style.transform = `translate(${dx}px, ${dy}px) scale(${frame.scale})`;
    stage.style.opacity = String(frame.opacity);
    if (ctx) {
      ctx.setTransform(density, 0, 0, density, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.translate(x + dx, y + dy);
      drawTrails(ctx, trails, frame, color, extent);
    }
    if (frame.progress < 1) request = requestAnimationFrame(render);
  }

  // Navigation must still complete if the browser throttles animation frames.
  const navigation = setTimeout(() => window.location.assign(anchor.href), warpDuration);
  // Recover if the user stops a pending navigation or a deep link leaves the tab open.
  const recovery = setTimeout(reset, warpDuration + 900);
  return () => {
    clearTimeout(recovery);
    clearTimeout(navigation);
    cancelAnimationFrame(request);
    stage.style.transform = stage.style.transformOrigin = stage.style.opacity = '';
    canvas.width = canvas.height = 0;
  };
}
