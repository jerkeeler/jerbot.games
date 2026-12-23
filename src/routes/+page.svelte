<script lang="ts">
  import Eclipse from '$lib/components/Eclipse.svelte';
  import Logo from '$lib/components/Logo.svelte';
  import discord from '$lib/assets/icons/discord.svg';
  import steam from '$lib/assets/icons/steam.svg';
  import twitch from '$lib/assets/icons/twitch.svg';
  import { initialAngle, orbitSeconds } from '$lib/scene';

  // Vertices of an equilateral triangle centered on the eclipse.
  const links = [
    {
      name: 'Discord',
      src: discord,
      href: 'https://discord.com/users/181124824435916800',
      color: '#5865f2',
      x: -0.5,
      y: -Math.sqrt(3) / 6
    },
    {
      name: 'Twitch',
      src: twitch,
      href: 'https://twitch.tv/jerbot',
      color: '#a970ff',
      x: 0.5,
      y: -Math.sqrt(3) / 6
    },
    {
      name: 'Steam',
      src: steam,
      href: 'https://steamcommunity.com/profiles/76561198042875546/',
      color: '#37baff',
      x: 0,
      y: Math.sqrt(3) / 3
    }
  ];

  type Link = (typeof links)[number];
  let hovered: Link | undefined;
  let focused: Link | undefined;
  $: active = hovered ?? focused;
</script>

<main
  class="relative grid min-h-screen place-items-center bg-black"
  class:pulling={active}
  style:--orbit="{orbitSeconds}s"
  style:--sun="{initialAngle}rad"
  style:--pull-x={String(active?.x ?? 0)}
  style:--pull-y={String(active?.y ?? 0)}
>
  <Eclipse target={active} />
  <nav aria-label="Social links">
    {#each links as link}
      <Logo
        {...link}
        active={active === link}
        on:pointerenter={(event) => {
          if (event.pointerType !== 'touch') hovered = link;
        }}
        on:pointerleave={() => (hovered = undefined)}
        on:focus={() => (focused = link)}
        on:blur={() => (focused = undefined)}
      />
    {/each}
  </nav>
</main>

<style>
  main {
    min-height: 100dvh;
    --side: clamp(96px, 14vmin, 132px);
    --pull: 0;
  }

  nav {
    position: relative;
    width: calc(var(--side) + 60px);
    height: calc(var(--side) * 1.155 + 60px);
  }

  @media (prefers-reduced-motion: no-preference) {
    .pulling {
      --pull: 1;
    }
  }
</style>
