<script lang="ts">
  // Fixed field-terminal readouts for the "snake" skin only: a system line
  // with an amber breadcrumb of the current route (top-left), the viewport's
  // corner brackets, and a TIME / ZONE / SCROLL block (bottom-right).
  // Decorative and aria-hidden; renders nothing under any other theme or on
  // routes that keep the palette only (/roulette).
  import { page } from "$app/stores";
  import { onMount } from "svelte";
  import { theme } from "$lib/stores/theme.store";
  import { locales } from "$lib/paraglide/runtime";

  let now = $state(new Date());
  let scroll = $state(0);

  const on = $derived($theme === "snake" && !$page.url.pathname.includes("/roulette"));

  const crumbs = $derived.by(() => {
    const parts = $page.url.pathname
      .split("/")
      .filter((p) => p && !(locales as readonly string[]).includes(p))
      .map((p) => decodeURIComponent(p).replace(/-/g, " "));
    return parts.length ? parts : ["home"];
  });

  const pad = (n: number) => String(n).padStart(2, "0");
  const time = $derived(`${pad(now.getHours())}:${pad(now.getMinutes())}`);
  const zone = $derived.by(() => {
    const off = -now.getTimezoneOffset() / 60;
    return `UTC${off >= 0 ? "+" : "−"}${Math.abs(off)}`;
  });

  onMount(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scroll = max > 0 ? Math.round((window.scrollY / max) * 100) : 100;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    const tick = setInterval(() => (now = new Date()), 15_000);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      clearInterval(tick);
      if (raf) cancelAnimationFrame(raf);
    };
  });
</script>

{#if on}
  <div class="snake-hud" aria-hidden="true">
    <span class="grain"></span>
    <span class="sweep"></span>
    <div class="sys">
      <span class="ver">FIELD TERMINAL <b>VER 1.984</b></span>
      <span class="path">
        {#each ["passoca", ...crumbs] as c, i (i)}{#if i}<i>›</i>{/if}<span>{c}</span>{/each}
      </span>
    </div>
    <span class="corner tl"></span>
    <span class="corner tr"></span>
    <span class="corner bl"></span>
    <span class="corner br"></span>
    <dl class="stats">
      <dt>TIME</dt><dd>{time}</dd>
      <dt>ZONE</dt><dd>{zone}</dd>
      <dt>SCROLL</dt><dd>{String(scroll).padStart(3, "0")}%</dd>
    </dl>
  </div>
{/if}

<style lang="sass">
$mono: "'Share Tech Mono', ui-monospace, monospace"
$grain: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.6 -.55'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E")

.snake-hud
  position: fixed
  inset: 0
  z-index: 5
  pointer-events: none
  font-family: #{$mono}
  color: var(--ss-fg)
  text-transform: uppercase
  letter-spacing: .08em

.sys
  position: absolute
  top: 84px
  left: 24px
  max-width: calc((100vw - 840px) / 2)
  display: flex
  flex-direction: column
  gap: 4px
  font-size: 13px
  line-height: 1.2

  .ver
    color: color-mix(in srgb, var(--ss-fg) 78%, transparent)
    b
      font-weight: 400
      color: var(--ss-fg-shine)

  .path
    display: flex
    flex-wrap: wrap
    gap: 0 .55em
    max-width: 190px
    color: var(--ss-accent)
    i
      font-style: normal
      opacity: .8

.stats
  position: absolute
  right: 34px
  bottom: 30px
  display: grid
  grid-template-columns: auto auto
  gap: 3px 34px
  margin: 0
  font-size: 14px
  dt
    color: color-mix(in srgb, var(--ss-fg) 72%, transparent)
  dd
    margin: 0
    text-align: right
    color: var(--ss-fg-shine)
    font-variant-numeric: tabular-nums

// Viewport corner brackets, like a camera's frame.
.corner
  position: absolute
  width: 26px
  height: 26px
  border: 0 solid color-mix(in srgb, var(--ss-cyan) 55%, transparent)
  &.tl
    top: 66px
    left: 12px
    border-width: 1px 0 0 1px
  &.tr
    top: 66px
    right: 12px
    border-width: 1px 1px 0 0
  &.bl
    bottom: 12px
    left: 12px
    border-width: 0 0 1px 1px
  &.br
    bottom: 12px
    right: 12px
    border-width: 0 1px 1px 0

// Film grain over the whole screen, and a faint scan band sweeping down it.
.grain
  position: absolute
  inset: 0
  background: var(--ss-bright-white)
  opacity: .05
  -webkit-mask: $grain 0 0 / 220px 220px
  mask: $grain 0 0 / 220px 220px

.sweep
  position: absolute
  left: 0
  right: 0
  top: 0
  height: 180px
  background: linear-gradient(transparent, color-mix(in srgb, var(--ss-cyan) 4%, transparent) 80%, color-mix(in srgb, var(--ss-bright-cyan) 9%, transparent) 97%, transparent)
  translate: 0 -160px
  opacity: 0

@media (prefers-reduced-motion: no-preference)
  .sweep
    opacity: 1
    animation: snake-sweep 9s linear infinite

@keyframes snake-sweep
  from
    translate: 0 -160px
  70%, to
    translate: 0 110vh

// Only where the gutters can hold it; phones keep the page clear.
@media (max-width: 1199px)
  .sys,
  .stats
    display: none

@media (max-width: 767px)
  .corner
    display: none
</style>
