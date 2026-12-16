<script lang="ts">
  import { BoxPlot, Card, EmptyState } from "dssoca";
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

  const HEIGHT = 236;
  /** Rough width of one axis-label character (mono, `--ss-ui-xs`), px. */
  const CHAR_W = 7;

  const all = $derived(divergences(tierState));
  // Too few shared films and the average is noise — leave them off the chart.
  const people = $derived(all.filter((d) => d.shared >= MIN_SHARED));
  const skipped = $derived(all.length - people.length);

  let width = $state(0);

  // Same label clipping as PickerChart: BoxPlot can't wrap its band labels.
  const groups = $derived.by(() => {
    const room = Math.max(3, Math.floor((width - 64) / Math.max(1, people.length) / CHAR_W) - 1);
    const clipped = people.map((d) => (d.name.length > room ? `${d.name.slice(0, room - 1)}…` : d.name));
    const labels = new Set(clipped).size === people.length ? clipped : people.map((d) => d.name);
    return people.map((d, i) => ({
      label: labels[i],
      values: d.films.map((f) => Math.abs(f.delta)),
      color: colorForName(d.name),
    }));
  });

  // Zero is "agrees with the group"; the top is the widest gap, rounded up to
  // a half tier (at least one tier, so a calm group doesn't look dramatic).
  const top = $derived(
    Math.max(1, Math.ceil(Math.max(0, ...groups.flatMap((g) => g.values)) * 2) / 2)
  );

  const summary = $derived(
    `${m.roulette_outliers_title()} — ${people.map((d) => `${d.name}: ${d.score.toFixed(1)}`).join(", ")}`
  );

  // The person the films card shows: the last box hovered or focused, the
  // most off-grid person until then.
  let activeName = $state<string | null>(null);
  const activeIndex = $derived(Math.max(0, people.findIndex((d) => d.name === activeName)));
  const active = $derived(people[activeIndex]);

  // BoxPlot has no hover callback. Its boxes are `rect.box` in group order;
  // pick the one under the pointer's column, so hovering a dot or a whisker
  // counts too, and the focused one for the keyboard.
  let plotEl = $state<HTMLElement | null>(null);
  function boxes(): Element[] {
    return plotEl ? Array.from(plotEl.querySelectorAll("rect.box")) : [];
  }
  function pick(i: number) {
    if (people[i]) activeName = people[i].name;
  }
  function onpointer(e: PointerEvent) {
    let best = -1;
    let bestDist = Infinity;
    boxes().forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const dist = Math.abs(e.clientX - (r.left + r.width / 2));
      if (dist < bestDist && dist <= Math.max(r.width, 24)) {
        best = i;
        bestDist = dist;
      }
    });
    pick(best);
  }
  function onfocus(e: FocusEvent) {
    pick(boxes().indexOf(e.target as Element));
  }

  const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n).toFixed(1)}`;
</script>

{#if all.length > 0}
  <div class="row">
    <Card title={m.roulette_outliers_title()} meta={m.roulette_outliers_desc()}>
      {#if people.length < 2}
        <EmptyState
          title={m.roulette_outliers_empty()}
          message={m.roulette_outliers_empty_msg({ min: MIN_SHARED })}
          compact
        />
      {:else}
        <!-- Measured, not `fluid`: a scaled viewBox would shrink the labels. -->
        <div
          class="plot"
          style:min-height="{HEIGHT}px"
          bind:clientWidth={width}
          bind:this={plotEl}
          onpointermove={onpointer}
          onfocusin={onfocus}
          role="presentation"
        >
          {#if width > 0}
            <BoxPlot
              {groups}
              {width}
              height={HEIGHT}
              yDomain={[0, top]}
              yFormat={(y) => y.toFixed(1)}
              yLabel={m.roulette_outliers_axis()}
              {summary}
            />
          {/if}
        </div>
        {#if skipped > 0}
          <p class="note">{m.roulette_outliers_skipped({ count: skipped, min: MIN_SHARED })}</p>
        {/if}
      {/if}
    </Card>

    {#if active && people.length >= 2}
      <Card
        title={active.name}
        meta={m.roulette_outliers_stat({ score: active.score.toFixed(1), count: active.shared })}
      >
        <div class="who" style:--who-color={colorForName(active.name)}>
          <span class="swatch" aria-hidden="true"></span>
          {#if activeIndex === 0}
            {m.roulette_outliers_offgrid()}
          {:else if activeIndex === people.length - 1}
            {m.roulette_outliers_average()}
          {:else}
            {m.roulette_outliers_place({ place: activeIndex + 1, total: people.length })}
          {/if}
        </div>
        <ul aria-live="polite">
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
                aria-label={m.roulette_outliers_film_aria({
                  title: f.item.title,
                  mine: f.tier,
                  group: f.othersTier,
                })}
                onclick={() => media && ondetails(media)}
              >
                <MediaPoster path={f.item.poster_path} size="w92" alt="" />
                <span class="title">{f.item.title}</span>
                <span class="tiers" aria-hidden="true">
                  <span class="tier" style:--tier-color={TIER_COLORS[f.tier]}>{f.tier}</span>
                  <span class="vs">→</span>
                  <span class="tier" style:--tier-color={TIER_COLORS[f.othersTier]}>{f.othersTier}</span>
                </span>
                <span class="delta" aria-hidden="true">{signed(f.delta)}</span>
              </button>
            </li>
          {/each}
        </ul>
        <p class="note">{m.roulette_outliers_legend()}</p>
      </Card>
    {/if}
  </div>
{/if}

<style lang="sass">
// Same 7/3 split as the chart row on /roulette.
.row
  display: grid
  grid-template-columns: minmax(0, 7fr) minmax(0, 3fr)
  gap: 12px
  align-items: start
  @media (max-width: 900px)
    grid-template-columns: minmax(0, 1fr)

.plot
  min-width: 0

.who
  display: flex
  align-items: center
  gap: 8px
  margin-bottom: 12px
  font-family: var(--ss-font-mono)
  font-size: var(--ss-ui-xs, 11px)
  color: var(--ss-fg-muted)

// The person's box colour, so the card reads as "that box".
.swatch
  width: 10px
  height: 10px
  border-radius: 50%
  background: var(--who-color)

ul
  list-style: none
  margin: 0
  padding: 0
  display: flex
  flex-direction: column
  gap: 4px

.film
  width: 100%
  min-height: 44px
  display: grid
  grid-template-columns: auto minmax(0, 1fr) auto 5ch
  align-items: center
  gap: 8px
  padding: 4px 8px 4px 4px
  border: 1px solid var(--ss-line)
  background: none
  color: var(--ss-fg)
  font: inherit
  font-size: var(--ss-size-sm)
  text-align: start
  cursor: pointer
  transition: border-color var(--ss-dur-fast, 150ms) var(--ss-ease), background-color var(--ss-dur-fast, 150ms) var(--ss-ease)
  &:hover:not(:disabled)
    border-color: var(--ss-line-strong)
    background: var(--ss-bg-elev)
  &:focus-visible
    outline: 2px solid var(--ss-accent)
    outline-offset: -2px
  &:disabled
    cursor: default
  @media (prefers-reduced-motion: reduce)
    transition: none

.title
  overflow: hidden
  text-overflow: ellipsis
  white-space: nowrap

.tiers
  display: flex
  align-items: center
  gap: 4px

// Tier letters as in the tier rows: the colour is the tier's.
.tier
  width: 20px
  height: 20px
  display: flex
  align-items: center
  justify-content: center
  font-family: var(--ss-font-display)
  font-size: 13px
  color: var(--tier-color)
  border: 1px solid color-mix(in srgb, var(--tier-color) 40%, transparent)
  background: color-mix(in srgb, var(--tier-color) 12%, transparent)

.vs
  color: var(--ss-fg-faint)
  font-size: var(--ss-ui-xs, 11px)

.delta
  font-family: var(--ss-font-mono)
  font-size: var(--ss-ui-xs, 11px)
  font-variant-numeric: tabular-nums
  text-align: end
  color: var(--ss-fg-muted)

.note
  margin: 10px 0 0
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-xs, 12px)
  color: var(--ss-fg-faint)
</style>
