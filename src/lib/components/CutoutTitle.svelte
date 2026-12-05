<script lang="ts">
  // Page-title text that the "phantom" skin turns into ransom-note lettering:
  // every letter is its own span carrying a deterministic tilt / tile variant.
  // Without the skin the spans are plain inline text, so other themes render
  // the title exactly as before.
  interface Props {
    text: string;
  }
  let { text }: Props = $props();

  type Tile = { ch: string; i: number; v: number; r: number; y: number };

  const words = $derived.by(() => {
    let i = 0;
    return text
      .split(/\s+/)
      .filter(Boolean)
      .map((word) =>
        [...word].map((ch): Tile => {
          // Same text -> same layout on server and client (no Math.random).
          const h = ((ch.codePointAt(0) ?? 0) * 31 + i * 17) % 97;
          return { ch, i: i++, v: h % 4, r: ((h % 9) - 4) * 1.7, y: ((h % 5) - 2) * 0.035 };
        })
      );
  });
</script>

<span class="cutout"
  >{#each words as word, w (w)}{#if w}{" "}{/if}<span class="w"
      >{#each word as t (t.i)}<span class="l v{t.v}" style="--i:{t.i};--r:{t.r}deg;--y:{t.y}em"
          >{t.ch}</span
        >{/each}</span
    >{/each}</span
>

<style lang="sass">
:global(html[data-skin='phantom'] .skin-page:not([data-skin-plain]))
  .cutout
    position: relative
    display: inline-flex
    flex-wrap: wrap
    align-items: center
    gap: .22em .5em
    padding: .15em .1em .25em
    line-height: 1

    // Four-point sparkle, top right.
    &::after
      content: ''
      position: absolute
      top: -.25em
      right: -.55em
      width: .5em
      height: .5em
      background: var(--ss-bright-white)
      clip-path: polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%)
      rotate: 18deg

  .w
    display: inline-flex
    align-items: center
    white-space: nowrap

  .l
    display: inline-block
    margin: 0 .035em
    padding: .1em .16em .06em
    font-family: 'Archivo Black', 'Archivo', Impact, sans-serif
    font-style: normal
    text-transform: uppercase
    line-height: 1
    transform: rotate(var(--r)) translateY(var(--y))
    background: var(--ss-bright-white)
    color: var(--ss-black)
    box-shadow: 0 0 0 .05em var(--ss-black), .1em .1em 0 .05em var(--skin-slab)

    // The first letter of each word is the oversized one.
    &:first-child
      font-size: 1.32em

    &.v1
      background: var(--ss-black)
      color: var(--ss-bright-white)
      box-shadow: 0 0 0 .05em var(--ss-bright-white), .1em .1em 0 .05em var(--skin-slab)
      font-family: 'DM Serif Display', Georgia, serif
      font-style: italic
      text-transform: none

    &.v2
      background: var(--skin-slab)
      color: var(--ss-bright-white)
      box-shadow: 0 0 0 .05em var(--ss-black), .1em .1em 0 .05em var(--ss-bright-white)

    &.v3
      font-family: 'DM Serif Display', Georgia, serif

  @media (prefers-reduced-motion: no-preference)
    .l
      animation: cutout-pop .38s cubic-bezier(.2, .9, .3, 1.4) both
      animation-delay: calc(var(--i) * 32ms)

@keyframes -global-cutout-pop
  from
    opacity: 0
    scale: .4
    rotate: -25deg
  to
    opacity: 1
    scale: 1
    rotate: 0deg
</style>
