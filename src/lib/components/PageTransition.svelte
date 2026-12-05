<script lang="ts">
  import { afterNavigate, onNavigate } from "$app/navigation";
  import { onDestroy, tick } from "svelte";
  import { cubicIn } from "svelte/easing";
  import type { EasingFunction, TransitionConfig } from "svelte/transition";
  import { createAsciiMorph, type AsciiMorph } from "$lib/ascii-morph";

  export let key: string;
  export let duration = 300;

  type Params = {
    delay?: number;
    duration?: number;
    easing?: EasingFunction;
    direction?: "in" | "out";
  };

  // Simple fade. (The previous implementation accidentally used `u`,
  // which inverted the fade on intro/outro.)
  function flush(
    node: Element,
    { delay = 0, duration = 300, easing = cubicIn, direction = "in" }: Params = {}
  ): TransitionConfig {
    // `t` always represents the progress of *this* transition.
    // For intro: 0 -> 1
    // For outro: 1 -> 0
    return {
      delay,
      duration,
      easing,
      css: (t) => `opacity: ${t};`,
    };
  }

  // ASCII morph between pages — plain themes only. Deluxe themes (the ones
  // with a skin, html[data-skin]) keep the fade above, as does anyone who
  // prefers reduced motion.
  let host: HTMLElement | undefined;
  let morph: AsciiMorph | undefined;

  const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

  onNavigate((nav) => {
    if (!host || nav.willUnload || !nav.to) return;
    if (nav.from?.url.pathname === nav.to.url.pathname) return;
    if (document.documentElement.dataset.skin) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    morph ??= createAsciiMorph();
    try {
      // hold the navigation while the old page eases into the grid
      return morph.start(host).catch(() => morph?.cancel());
    } catch {
      morph.cancel();
    }
  });

  afterNavigate(async () => {
    if (!morph?.active) return;
    // let the new page render and the scroll position settle before reading it
    await tick();
    await nextFrame();
    await nextFrame();
    if (!morph.active) return;
    if (!host) return morph.cancel();
    try {
      morph.finish(host);
    } catch {
      morph.cancel();
    }
  });

  onDestroy(() => morph?.cancel());
</script>

{#key key}
  <div
    class="page-transition"
    bind:this={host}
    in:flush|global={{ duration, delay: 0, direction: "in" }}
  >
    <slot />
  </div>
{/key}

<style lang="sass">
  // The canvas overlay stands in for the page while it morphs; !important
  // also beats the fade-in's running animation.
  :global(html[data-ascii-morph]) .page-transition
    opacity: 0 !important
</style>
