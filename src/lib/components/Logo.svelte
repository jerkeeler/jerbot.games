<script lang="ts">
  export let src: string;
  export let name: string;
  export let href: string;
  export let color: string;
  export let x: number;
  export let y: number;
  export let active: boolean;
</script>

<a
  {href}
  aria-label={name}
  class:active
  style:--x={String(x)}
  style:--y={String(y)}
  style:--brand={color}
  on:click
  on:pointerenter
  on:pointerleave
  on:focus
  on:blur
>
  <span style:--icon={`url("${src}")`}></span>
</a>

<style>
  a {
    position: absolute;
    left: calc(50% + var(--x) * var(--side));
    top: calc(50% + var(--y) * var(--side));
    transform: translate(-50%, -50%);
    padding: 6px;
    border-radius: 50%;
    outline-offset: 3px;
  }

  span {
    position: relative;
    display: block;
    width: 48px;
    height: 48px;
    mask: var(--icon) center / contain no-repeat;
    background: #eef1fa;
    pointer-events: none;
  }

  /* Rotate the reflection inside the silhouette, leaving the logo upright. */
  span::before {
    content: '';
    position: absolute;
    inset: -25%;
    background: linear-gradient(90deg, #dce2ef, #f2f5fc 40%, #fffdfa 67%, #ffecd2);
    transform: rotate(var(--sun));
  }

  .active {
    filter: drop-shadow(0 0 7px var(--brand)) drop-shadow(0 0 18px var(--brand));
  }

  @media (prefers-reduced-motion: no-preference) {
    a {
      transition: filter 400ms ease;
    }

    span {
      transition: transform 550ms cubic-bezier(0.2, 0.75, 0.3, 1);
      transform: translate(
        calc((var(--pull-x) - var(--x)) * var(--side) * var(--pull) * 0.055),
        calc((var(--pull-y) - var(--y)) * var(--side) * var(--pull) * 0.055)
      );
    }

    .active span {
      transform: scale(1.12);
    }

    :global(.warping) a:not(.active) {
      transition: opacity 160ms ease-in;
      opacity: 0;
    }

    :global(.warping) .active {
      filter: none;
      transition: filter 140ms ease-out;
    }

    :global(.warping) .active span {
      transition: transform var(--warp-duration) cubic-bezier(0.65, 0, 1, 0.5);
      transform: scale(8);
    }

    span::before {
      animation: reflection var(--orbit) linear infinite;
    }
  }

  @keyframes reflection {
    to {
      transform: rotate(calc(var(--sun) + 1turn));
    }
  }
</style>
