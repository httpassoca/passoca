<script lang="ts">
  // Hunter skin only: the two counters in the top-right corner of the screen.
  // "Echoes" grows with the distance you scroll, "insight" with every distinct
  // page you open — both kept per browser, purely decorative (aria-hidden).
  // Renders nothing under any other theme.
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { theme } from "$lib/stores/theme.store";

  const KEY = "hunter-hud";
  let echoes = $state(0);
  let seen = $state<string[]>([]);
  const active = $derived($theme === "hunter");

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      echoes = Number.isFinite(raw.echoes) ? raw.echoes : 0;
      seen = Array.isArray(raw.seen) ? raw.seen.filter((p: unknown) => typeof p === "string") : [];
    } catch {
      /* storage unavailable: counters just start at zero */
    }
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ echoes, seen }));
    } catch {
      /* ignore */
    }
  }

  onMount(() => {
    load();
    let last = window.scrollY;
    let pending = 0;
    const onScroll = () => {
      const y = window.scrollY;
      if (active) pending += Math.abs(y - last);
      last = y;
      if (pending >= 40) {
        echoes += Math.floor(pending / 40);
        pending %= 40;
        save();
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  });

  $effect(() => {
    const path = $page.url.pathname;
    if (!active || seen.includes(path)) return;
    seen = [...seen, path];
    save();
  });
</script>

{#if active}
  <div class="hunter-hud" aria-hidden="true">
    <div class="row">
      <svg viewBox="0 0 16 20"><path d="M8 1C6 6 2.5 9.5 2.5 13.2a5.5 5.5 0 0 0 11 0C13.5 9.5 10 6 8 1zM6 13.5a2 2 0 0 0 2 2" /></svg>
      <span class="n">{echoes}</span>
    </div>
    <div class="row">
      <svg viewBox="0 0 20 14"><path fill-rule="evenodd" d="M1 7c2.6-4.4 6-6 9-6s6.4 1.6 9 6c-2.6 4.4-6 6-9 6S3.6 11.4 1 7zm9 3.4a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8zm0-2a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8z" /></svg>
      <span class="n">{seen.length}</span>
    </div>
  </div>
{/if}

<style lang="sass">
// Hidden unless the hunter skin is on (the store and the skin attribute can
// disagree for a frame during boot) and the right gutter is wide enough.
.hunter-hud
  display: none

:global(html[data-skin='hunter']) .hunter-hud
  @media (min-width: 1240px)
    position: fixed
    top: 84px
    right: 28px
    z-index: 5
    display: grid
    gap: 10px
    width: 156px
    pointer-events: none
    font-family: var(--skin-serif)
    font-size: 19px
    color: var(--ss-fg)

.row
  position: relative
  display: flex
  align-items: center
  justify-content: space-between
  padding: 0 4px 5px 2px

  // Hairline that ends in a curl, under each counter.
  &::after
    content: ''
    position: absolute
    left: 0
    right: 0
    bottom: 0
    height: 10px
    background: color-mix(in srgb, var(--ss-fg) 60%, transparent)
    -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 10'%3E%3Cg fill='none' stroke='black' stroke-width='1.1' stroke-linecap='round'%3E%3Cpath d='M0 2h24c4 0 7 2 9 4s4 3 5 1-1-3-3-2'/%3E%3C/g%3E%3C/svg%3E") right center / 40px 10px no-repeat, linear-gradient(black, black) 0 2px / calc(100% - 38px) 1px no-repeat
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 10'%3E%3Cg fill='none' stroke='black' stroke-width='1.1' stroke-linecap='round'%3E%3Cpath d='M0 2h24c4 0 7 2 9 4s4 3 5 1-1-3-3-2'/%3E%3C/g%3E%3C/svg%3E") right center / 40px 10px no-repeat, linear-gradient(black, black) 0 2px / calc(100% - 38px) 1px no-repeat

svg
  width: 18px
  height: 18px
  fill: var(--ss-fg-shine)
  stroke: none

.row:first-child svg
  fill: var(--ss-red)

.n
  font-variant-numeric: tabular-nums
  color: var(--ss-fg-shine)
</style>
