<script lang="ts">
  import { onMount } from 'svelte';
  import { drawEclipse, drawSky } from '$lib/eclipse';

  let sky: HTMLCanvasElement;
  let eclipse: HTMLCanvasElement;

  onMount(() => {
    drawEclipse(eclipse);
    const observer = new ResizeObserver(() => drawSky(sky));
    observer.observe(sky);
    return () => observer.disconnect();
  });

  function followPointer(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    const x = event.clientX / window.innerWidth - 0.5;
    const y = event.clientY / window.innerHeight - 0.5;
    sky.style.setProperty('--offset', `${-x * 24}px ${-y * 16}px`);
    eclipse.style.setProperty('--angle', `${(x + y) * 5}deg`);
  }
</script>

<svelte:window on:pointermove={followPointer} />

<div class="space" aria-hidden="true">
  <canvas class="sky" bind:this={sky}></canvas>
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
    background: #02050a;
  }

  canvas,
  .space::before {
    position: absolute;
    max-width: none;
  }

  .sky {
    z-index: -1;
    width: calc(100% + 80px);
    height: calc(100% + 64px);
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
    .sky {
      translate: var(--offset, 0px 0px);
      animation: drift 50s ease-in-out infinite alternate;
      transition: translate 1.2s ease-out;
    }

    .eclipse {
      rotate: var(--angle, 0deg);
      animation:
        sunrise 24s ease-in-out infinite alternate,
        radiance 9s ease-in-out infinite alternate;
      transition: rotate 1.5s ease-out;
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

  @keyframes sunrise {
    from {
      transform: rotate(-3deg);
    }
    to {
      transform: rotate(3deg);
    }
  }
</style>
