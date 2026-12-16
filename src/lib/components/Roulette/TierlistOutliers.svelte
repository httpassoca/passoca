<script lang="ts">
  import { Card } from "dssoca";
  import { m } from "$lib/paraglide/messages";
  import MediaPoster from "./MediaPoster.svelte";
  import {
    TIER_COLORS,
    TOP_FILMS,
    colorForName,
    divergenceExtremes,
    type MediaKey,
    type TierlistState,
    type UserDivergence,
  } from "$lib/roulette";

  let {
    state: tierState,
    ondetails,
  }: {
    state: TierlistState;
    ondetails: (media: MediaKey) => void;
  } = $props();

  const extremes = $derived(divergenceExtremes(tierState));

  const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n).toFixed(1)}`;
</script>

{#snippet panel(title: string, meta: string, d: UserDivergence)}
  <Card {title} {meta}>
    <div class="who">
      <span class="name" style:--who-color={colorForName(d.name)}>{d.name}</span>
      <span class="stat">
        {m.roulette_outliers_stat({ score: d.score.toFixed(2), count: d.shared })}
      </span>
    </div>
    <div class="label">{m.roulette_outliers_films()}</div>
    <ul class="films">
      {#each d.films.slice(0, TOP_FILMS) as f (f.item.key)}
        {@const media =
          f.item.media_type && f.item.tmdb_id
            ? { media_type: f.item.media_type, tmdb_id: f.item.tmdb_id }
            : null}
        <li>
          <button
            type="button"
            class="film"
            disabled={!media}
            onclick={() => media && ondetails(media)}
          >
            <MediaPoster path={f.item.poster_path} size="w92" alt={f.item.title} />
            <span class="title">{f.item.title}</span>
            <span class="tiers">
              <span class="tier" style:--tier-color={TIER_COLORS[f.tier]}>{f.tier}</span>
              <span class="vs">{m.roulette_outliers_vs()}</span>
              <span class="tier" style:--tier-color={TIER_COLORS[f.othersTier]}>{f.othersTier}</span>
            </span>
            <span class="delta" class:up={f.delta > 0} class:down={f.delta < 0}>
              {signed(f.delta)}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </Card>
{/snippet}

{#if extremes}
  <div class="outliers">
    {@render panel(m.roulette_outliers_offgrid(), m.roulette_outliers_offgrid_desc(), extremes.offGrid)}
    {@render panel(m.roulette_outliers_average(), m.roulette_outliers_average_desc(), extremes.average)}
  </div>
{/if}

<style lang="sass">
.outliers
  display: grid
  grid-template-columns: 1fr 1fr
  gap: 12px
  @media (max-width: 720px)
    grid-template-columns: 1fr

.who
  display: flex
  align-items: baseline
  flex-wrap: wrap
  gap: 4px 12px

.name
  font-family: var(--ss-font-display)
  font-size: 28px
  line-height: 1
  color: var(--who-color)

.stat, .label, .vs
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-xs, 12px)
  color: var(--ss-fg-muted)

.label
  margin: 14px 0 6px

.films
  list-style: none
  margin: 0
  padding: 0
  display: flex
  flex-direction: column
  gap: 4px

.film
  width: 100%
  display: grid
  grid-template-columns: auto 1fr auto 4ch
  align-items: center
  gap: 10px
  padding: 4px
  border: 1px solid var(--ss-line)
  background: var(--ss-bg-elev)
  color: var(--ss-fg)
  font: inherit
  text-align: left
  cursor: pointer
  &:hover:not(:disabled)
    border-color: var(--ss-line-strong)
  &:focus-visible
    outline: 2px solid var(--ss-accent)
    outline-offset: 1px
  &:disabled
    cursor: default

.title
  min-width: 0
  overflow: hidden
  text-overflow: ellipsis
  white-space: nowrap

.tiers
  display: flex
  align-items: center
  gap: 6px

.tier
  width: 24px
  height: 24px
  display: flex
  align-items: center
  justify-content: center
  font-family: var(--ss-font-display)
  color: var(--tier-color)
  border: 1px solid color-mix(in srgb, var(--tier-color) 40%, transparent)
  background: color-mix(in srgb, var(--tier-color) 12%, transparent)

.delta
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-sm, 13px)
  text-align: right
  &.up
    color: var(--ss-green)
  &.down
    color: var(--ss-red)
</style>
