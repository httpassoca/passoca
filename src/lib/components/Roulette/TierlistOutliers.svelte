<script lang="ts">
  import { Card, Tooltip } from "dssoca";
  import { m } from "$lib/paraglide/messages";
  import {
    MIN_SHARED,
    TIER_COLORS,
    TOP_FILMS,
    colorForName,
    divergences,
    tmdbImg,
    type TierlistState,
  } from "$lib/roulette";

  let { state: tierState }: { state: TierlistState } = $props();

  const all = $derived(divergences(tierState));
  // Too few shared films and the average is noise — leave them off the chart.
  const people = $derived(all.filter((d) => d.shared >= MIN_SHARED));
  const skipped = $derived(all.length - people.length);

  // Axis runs to the next half tier above the top score (at least one tier).
  const max = $derived(Math.max(1, Math.ceil((people[0]?.score ?? 0) * 2) / 2));
  const ticks = $derived(Array.from({ length: max * 2 + 1 }, (_, i) => i / 2));

  const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n).toFixed(1)}`;
</script>

{#if people.length >= 2}
  <Card title={m.roulette_outliers_title()} meta={m.roulette_outliers_desc()}>
    <div class="chart">
      {#each people as d, i (d.name)}
        {#snippet tip()}
          <strong class="tip-head">{m.roulette_outliers_films({ name: d.name })}</strong>
          {#each d.films.slice(0, TOP_FILMS) as f (f.item.key)}
            <br />
            {#if f.item.poster_path}
              <img class="tip-poster" src={tmdbImg(f.item.poster_path, "w92")} alt="" loading="lazy" />
            {/if}
            <span class="tip-tier" style:--tier-color={TIER_COLORS[f.tier]}>{f.tier}</span>
            <span class="tip-vs">{m.roulette_outliers_vs()}</span>
            <span class="tip-tier" style:--tier-color={TIER_COLORS[f.othersTier]}>{f.othersTier}</span>
            <span class="tip-delta" class:up={f.delta > 0} class:down={f.delta < 0}>{signed(f.delta)}</span>
            <span class="tip-title">{f.item.title}</span>
          {/each}
        {/snippet}
        <div class="row">
          <span class="name" style:--who-color={colorForName(d.name)} title={d.name}>{d.name}</span>
          <div class="track">
            <Tooltip text={tip} placement="right">
              <!-- svelte-ignore a11y_no_noninteractive_tabindex
                   (focusable so the film list is reachable by keyboard) -->
              <span
                class="hit"
                role="img"
                tabindex="0"
                aria-label={m.roulette_outliers_aria({ name: d.name, score: d.score.toFixed(2), count: d.shared })}
              >
                <span class="lane" style:--pct="{(d.score / max) * 100}%" style:--who-color={colorForName(d.name)}>
                  <span class="bar"></span>
                  <span class="after">
                    <span class="score">{d.score.toFixed(2)}</span>
                    {#if i === 0}
                      <span class="tag">{m.roulette_outliers_offgrid()}</span>
                    {:else if i === people.length - 1}
                      <span class="tag">{m.roulette_outliers_average()}</span>
                    {/if}
                  </span>
                </span>
              </span>
            </Tooltip>
          </div>
        </div>
      {/each}
      <div class="row axis" aria-hidden="true">
        <span></span>
        <div class="ticks">
          {#each ticks as t (t)}
            <span class="tick" style:left="{(t / max) * 100}%">{t}</span>
          {/each}
        </div>
      </div>
    </div>
    <p class="note">
      {m.roulette_outliers_note({ min: MIN_SHARED })}
      {#if skipped > 0}· {m.roulette_outliers_skipped({ count: skipped })}{/if}
    </p>
  </Card>
{/if}

<style lang="sass">
.chart
  display: flex
  flex-direction: column
  gap: 6px

.row
  display: grid
  grid-template-columns: minmax(80px, 140px) 1fr
  align-items: center
  gap: 12px

.name
  overflow: hidden
  text-overflow: ellipsis
  white-space: nowrap
  text-align: right
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-sm, 13px)
  color: var(--who-color)

// The tooltip trigger is dssoca's inline-block wrapper — stretch it to the
// whole track so the bar, the score and the gap after it all open the tip.
.track
  min-width: 0
  :global(.ss-tooltip)
    display: block
    width: 100%

.hit
  display: block
  height: 26px
  cursor: help
  &:focus-visible
    outline: 2px solid var(--ss-accent)
    outline-offset: 2px
  &:hover .bar
    background: color-mix(in srgb, var(--who-color) 85%, transparent)

// The lane is the axis' scale; the score + tag hang past the bar's end into
// the room the lane leaves on the right.
.lane
  position: relative
  display: block
  height: 100%
  margin-right: 15ch

.bar
  display: block
  height: 100%
  width: var(--pct)
  min-width: 2px
  background: color-mix(in srgb, var(--who-color) 55%, transparent)
  border: 1px solid var(--who-color)
  transition: background var(--ss-motion-fast, 120ms)

.after
  position: absolute
  top: 50%
  left: var(--pct)
  transform: translateY(-50%)
  padding-left: 8px
  display: flex
  align-items: baseline
  gap: 8px
  white-space: nowrap

.score
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-sm, 13px)
  color: var(--ss-fg)

.tag
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-xs, 12px)
  color: var(--ss-fg-faint)
  white-space: nowrap

.axis
  margin-top: 2px

.ticks
  position: relative
  height: 16px
  // Same scale as the bars' lane.
  margin-right: 15ch
  border-top: 1px solid var(--ss-line)

.tick
  position: absolute
  top: 2px
  transform: translateX(-50%)
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-xs, 12px)
  color: var(--ss-fg-faint)

.note
  margin: 10px 0 0
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-xs, 12px)
  color: var(--ss-fg-faint)

// Tooltip body: one line per film — their tier vs the group's, gap, title.
.tip-head
  color: var(--ss-fg)

.tip-poster
  display: inline-block
  width: 20px
  aspect-ratio: 2 / 3
  object-fit: cover
  vertical-align: middle
  margin: 3px 6px 3px 0
  background: var(--ss-bg-inset)

.tip-tier
  font-family: var(--ss-font-display)
  color: var(--tier-color)

.tip-vs
  color: var(--ss-fg-faint)
  margin: 0 3px

.tip-delta
  font-family: var(--ss-font-mono)
  margin: 0 6px
  &.up
    color: var(--ss-green)
  &.down
    color: var(--ss-red)

.tip-title
  color: var(--ss-fg-muted)
</style>
