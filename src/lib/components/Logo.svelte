<script lang="ts">
  export let src: string;
  export let alt: string;
  export let href: string;
</script>

<a
  {href}
  class="grid h-12 w-12 place-items-center rounded-full focus-visible:outline-offset-4 motion-safe:transition-transform motion-safe:hover:scale-110"
>
  <img {src} {alt} height="48" width="48" />
</a>
