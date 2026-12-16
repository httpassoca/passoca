<script lang="ts">
  import { Card, Chart } from "dssoca";
  import { m } from "$lib/paraglide/messages";
  import MediaPoster from "./MediaPoster.svelte";
  import {
    MIN_SHARED,
    TIER_COLORS,
    TOP_FILMS,
    colorForName,
    divergences,
    type MediaKey,
    type TierlistState,
  } from "$lib/roulette";

  let {
    state: tierState,
    ondetails,
  }: {
    state: TierlistState;
    ondetails: (media: MediaKey) => void;
  } = $props();

  const all = $derived(divergences(tierState));
  // Too few shared films and the average is noise — leave them off the chart.
  const people = $derived(all.filter((d) => d.shared >= MIN_SHARED));
  const skipped = $derived(all.length - people.length);

  const series = $derived([
    {
      label: m.roulette_outliers_series(),
      data: people.map((d) => ({ x: d.name, y: d.score })),
    },
  ]);

  // The person whose films the side panel shows: the last bar hovered or
  // focused, the most off-grid person until then.
  let activeName = $state<string | null>(null);
  const activeIndex = $derived(Math.max(0, people.findIndex((d) => d.name === activeName)));
  const active = $derived(people[activeIndex]);

  // dssoca's Chart has no hover callback; its bars carry `data-index` in
  // render order, which with one series is the people order.
  function track(e: Event) {
    const i = (e.target as Element | null)?.closest?.("[data-index]")?.getAttribute("data-index");
    if (i != null && people[+i]) activeName = people[+i].name;
  }

  const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n).toFixed(1)}`;
</script>

{#if people.length >= 2 && active}
  <Card title={m.roulette_outliers_title()} meta={m.roulette_outliers_desc()}>
    <div class="layout">
      <!-- svelte-ignore a11y_mouse_events_have_key_events
           (keyboard is covered by focusin — focus itself doesn't bubble) -->
      <div class="chart" onmouseover={track} onfocusin={track} role="presentation">
        <Chart
          variant="bar"
          {series}
          fluid
          height={240}
          legend={false}
          yFormat={(y) => y.toFixed(2)}
          summary={m.roulette_outliers_summary({
            list: people.map((d) => `${d.name} ${d.score.toFixed(2)}`).join(", "),
          })}
        />
      </div>

      <div class="films" aria-live="polite">
        <div class="who">
          <span class="name" style:--who-color={colorForName(active.name)}>{active.name}</span>
          <span class="stat">
            {m.roulette_outliers_stat({ score: active.score.toFixed(2), count: active.shared })}
          </span>
          {#if activeIndex === 0}
            <span class="tag">{m.roulette_outliers_offgrid()}</span>
          {:else if activeIndex === people.length - 1}
            <span class="tag">{m.roulette_outliers_average()}</span>
          {/if}
        </div>
        <div class="label">{m.roulette_outliers_films()}</div>
        <ul>
          {#each active.films.slice(0, TOP_FILMS) as f (f.item.key)}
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
      </div>
    </div>
    <p class="note">
      {m.roulette_outliers_note({ min: MIN_SHARED })}
      {#if skipped > 0}· {m.roulette_outliers_skipped({ count: skipped })}{/if}
    </p>
  </Card>
{/if}

<style lang="sass">
// 7/3, like the history chart + picker chart row on /roulette.
.layout
  display: grid
  grid-template-columns: 7fr 3fr
  gap: 20px
  align-items: start
  @media (max-width: 900px)
    grid-template-columns: 1fr

.chart
  min-width: 0

.who
  display: flex
  align-items: baseline
  flex-wrap: wrap
  gap: 4px 10px

.name
  font-family: var(--ss-font-display)
  font-size: 26px
  line-height: 1
  color: var(--who-color)

.stat, .label, .vs, .tag, .note
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-xs, 12px)
  color: var(--ss-fg-muted)

.tag
  color: var(--ss-fg-faint)

.label
  margin: 12px 0 6px

ul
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

.note
  margin: 10px 0 0
  color: var(--ss-fg-faint)
</style>
