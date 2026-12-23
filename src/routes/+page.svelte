<script lang="ts">
  import Eclipse from '$lib/components/Eclipse.svelte';
  import Logo from '$lib/components/Logo.svelte';
  import discord from '$lib/assets/icons/discord.svg';
  import steam from '$lib/assets/icons/steam.svg';
  import twitch from '$lib/assets/icons/twitch.svg';
</script>

<main class="relative grid min-h-screen place-items-center bg-black">
  <Eclipse />
  <nav class="relative flex items-center gap-[min(8vw,3rem)]" aria-label="Social links">
    <Logo href="https://discord.com/users/181124824435916800" src={discord} alt="Discord logo" />
    <Logo href="https://twitch.tv/jerbot" src={twitch} alt="Twitch logo" />
    <Logo
      href="https://steamcommunity.com/profiles/76561198042875546/"
      src={steam}
      alt="Steam logo"
    />
  </nav>
</main>

<style>
  main {
    min-height: 100dvh;
  }
</style>
