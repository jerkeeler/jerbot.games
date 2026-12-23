<script lang="ts">
  import { onMount } from 'svelte';
  import { animateSky, drawEclipse, drawSky } from '$lib/eclipse';
  import { createScene, type Target } from '$lib/scene';

  export let target: Target | undefined;
  export let warping: boolean;

  let sky: HTMLCanvasElement;
  let activity: HTMLCanvasElement;
  let eclipse: HTMLCanvasElement;

  onMount(() => {
    const scene = createScene();
    let skyFrame = 0;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === eclipse) {
          drawEclipse(eclipse, scene);
          continue;
        }
        // Let the eclipse paint before filling the distant dust and stars.
        cancelAnimationFrame(skyFrame);
        skyFrame = requestAnimationFrame(() => drawSky(sky, scene));
      }
    });
    observer.observe(sky);
    observer.observe(eclipse);
    const stop = animateSky(
      activity,
      eclipse,
      scene,
      () => target,
      () => warping
    );
    return () => {
      observer.disconnect();
      cancelAnimationFrame(skyFrame);
      stop();
    };
  });
</script>

<div class="space" aria-hidden="true">
  <canvas class="sky" bind:this={sky}></canvas>
  <canvas class="activity" bind:this={activity}></canvas>
  <canvas class="eclipse" bind:this={eclipse}></canvas>
</div>

<style>
  .space {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    overflow: hidden;
    pointer-events: none;
    isolation: isolate;
    background: var(--sky);
  }

  canvas,
  .space::before {
    position: absolute;
    max-width: none;
  }

  .sky {
    z-index: -2;
    width: calc(100% + 80px);
    height: calc(100% + 64px);
  }

  .activity {
    z-index: -1;
    width: calc(100% + 48px);
    height: calc(100% + 48px);
  }

  .space::before,
  .eclipse {
    width: clamp(min(138vw, 138dvh, 500px), 94vmin, 1400px);
    aspect-ratio: 1;
  }

  /* Keep the disk opaque as the corona brightens and fades. */
  .space::before {
    content: '';
    transform: scale(0.625);
    border-radius: 50%;
    background: #010104;
    box-shadow: 1px -1px 20px #ccaaff66;
  }

  @media (prefers-reduced-motion: no-preference) {
    canvas,
    .space::before {
      --distance: calc(var(--side) * var(--pull) * 0.14);
      translate: calc(var(--pull-x) * var(--distance)) calc(var(--pull-y) * var(--distance));
      transition: translate 650ms cubic-bezier(0.2, 0.75, 0.3, 1);
    }

    .sky {
      --distance: calc(var(--side) * var(--pull) * 0.06);
      animation: drift 50s ease-in-out infinite alternate;
    }

    .eclipse {
      animation:
        orbit var(--orbit) linear infinite,
        radiance 9s ease-in-out infinite alternate;
    }
  }

  @keyframes radiance {
    from {
      opacity: 1;
    }
    to {
      opacity: 0.83;
    }
  }

  @keyframes drift {
    from {
      transform: translate(-22px, 13px);
    }
    to {
      transform: translate(22px, -13px);
    }
  }

  @keyframes orbit {
    to {
      transform: rotate(1turn);
    }
  }
</style>
