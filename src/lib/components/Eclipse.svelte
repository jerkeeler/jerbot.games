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
    sky.style.translate = `${-x * 24}px ${-y * 16}px`;
    eclipse.style.rotate = `${(x + y) * 5}deg`;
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
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    pointer-events: none;
    background: #02050a;
  }

  .sky {
    position: absolute;
    width: calc(100% + 80px);
    height: calc(100% + 64px);
    max-width: none;
  }

  .eclipse {
    position: relative;
    flex: none;
    width: min(94vmin, 1400px);
    min-width: min(138vw, 500px);
    aspect-ratio: 1;
    max-width: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    .sky {
      animation: drift 50s ease-in-out infinite alternate;
      transition: translate 1.2s ease-out;
    }

    .eclipse {
      animation: sunrise 24s ease-in-out infinite alternate;
      transition: rotate 1.5s ease-out;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    canvas {
      translate: none !important;
      rotate: none !important;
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
