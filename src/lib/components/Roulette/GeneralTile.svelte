<script lang="ts">
  import { Accordion, Button, Popover } from "dssoca";
  import { m } from "$lib/paraglide/messages";
  import MediaPoster from "./MediaPoster.svelte";
  import {
    TIERS,
    TIER_BASE,
    TIER_COLORS,
    TIER_FLOOR,
    fmtScore,
    placementRoute,
    type MediaKey,
    type TierItem,
    type TierName,
    type TierlistState,
  } from "$lib/roulette";

  let {
    item,
    state: tierState,
    ondetails,
  }: {
    item: TierItem;
    state: TierlistState;
    ondetails: (media: MediaKey) => void;
  } = $props();

  // dssoca Popover in hover mode: hover or focus shows the card without moving
  // focus, the pointer can cross onto it to expand the route, and a press on
  // the poster (or a second tap on touch) opens the film details.
  let open = $state(false);

  // Only computed while open — the route walks every submission.
  const route = $derived(open ? placementRoute(item.key, tierState) : null);

  // Best tier first, then by name — same order the film comments use.
  const votesByTier = $derived(
    route
      ? [...route.votes].sort(
          (a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || a.name.localeCompare(b.name)
        )
      : []
  );

  function band(tier: TierName): string {
    const i = TIERS.indexOf(tier);
    if (i === 0) return `≥ ${TIER_FLOOR.S}`;
    if (tier === "D") return `< ${TIER_FLOOR.C}`;
    return `${TIER_FLOOR[tier]}–${TIER_FLOOR[TIERS[i - 1]]}`;
  }

  const media = $derived(
    item.media_type && item.tmdb_id ? { media_type: item.media_type, tmdb_id: item.tmdb_id } : null
  );
</script>

<span class="general-tile">
  <Popover
    bind:open
    openOn="hover"
    label={item.title}
    onactivate={() => {
      open = false;
      if (media) ondetails(media);
    }}
  >
    {#snippet trigger()}
      <span class="tile">
        {#if item.poster_path}
          <MediaPoster path={item.poster_path} size="w342" alt={item.title} />
        {:else}
          <span class="name">{item.title}</span>
        {/if}
      </span>
    {/snippet}

    <div class="card">
    <header>
        <span class="title">{item.title}</span>
        {#if item.media_year}<span class="year">{item.media_year}</span>{/if}
      </header>

      {#if route}
        <p class="score" style:--tier-color={TIER_COLORS[route.tier]}>
          <span class="tier">{route.tier}</span>
          <span>{m.roulette_tierlist_route_score({ score: fmtScore(route.score) })} · #{route.rank}</span>
        </p>

        <!-- Who put it where, best tier first — one aligned column. -->
        <dl class="votes">
          {#each votesByTier as v (v.name)}
            <dt>{v.name}</dt>
            <dd style:--tier-color={TIER_COLORS[v.tier]}>{v.tier}</dd>
          {/each}
        </dl>

        <Accordion items={[{ id: "route", label: m.roulette_tierlist_route() }]} size="sm">
          {#snippet panel()}
            <div class="route">
              <!-- A ballot sum: each list's points, then the average under a rule. -->
              <dl class="sum">
                {#each route.votes as v (v.name)}
                  <dt>
                    {v.name}
                    <span class="slot">
                      {m.roulette_tierlist_route_slot({ tier: v.tier, slot: v.position + 1, size: v.tierSize })}
                    </span>
                  </dt>
                  <dd>
                    {m.roulette_tierlist_route_vote({
                      base: TIER_BASE[v.tier],
                      bonus: fmtScore(v.bonus),
                      raw: fmtScore(v.raw),
                    })}
                  </dd>
                {/each}
                <dt class="total">{m.roulette_tierlist_route_mean()}</dt>
                <dd class="total">{fmtScore(route.score)}</dd>
              </dl>
              {#if route.listCount > route.votes.length}
                <p class="aside">
                  {m.roulette_tierlist_route_skipped({ count: route.listCount - route.votes.length })}
                </p>
              {/if}
              <p>
                {m.roulette_tierlist_route_band({
                  score: fmtScore(route.score),
                  tier: route.tier,
                  band: band(route.tier),
                })}
                {#if route.neighbour}
                  <span class="aside">
                    {TIERS.indexOf(route.neighbour) < TIERS.indexOf(route.tier)
                      ? m.roulette_tierlist_route_short({ gap: fmtScore(route.margin), tier: route.neighbour })
                      : m.roulette_tierlist_route_above({ gap: fmtScore(route.margin), tier: route.neighbour })}
                  </span>
                {/if}
              </p>
              <p>{m.roulette_tierlist_route_rank({ rank: route.rank, tier: route.tier })}</p>
            </div>
          {/snippet}
        </Accordion>
      {:else}
        <p class="aside">{m.roulette_tierlist_route_stale()}</p>
      {/if}

      {#if media}
        <div class="actions">
          <Button
            size="sm"
            onclick={() => {
              open = false;
              ondetails(media);
            }}
          >
            {m.roulette_tierlist_route_details()}
          </Button>
        </div>
      {/if}
    </div>
  </Popover>
</span>

<style lang="sass">
// Popover's trigger is a bordered mono button by default — strip it so the
// poster *is* the trigger, sized like the shared 108px TierTile.
.general-tile
  display: inline-flex
  --ss-popover-min-w: 260px
  --ss-popover-max-w: 380px
  :global(.ss-popover > .trigger)
    padding: 0
    border: none
    background: none
  :global(.ss-popover > .trigger:hover .tile),
  :global(.ss-popover > .trigger[aria-expanded="true"] .tile)
    border-color: var(--ss-line-strong)
  :global(.ss-popover > .panel)
    max-height: min(70vh, 560px)
    overflow-y: auto
    white-space: normal
    cursor: default

.tile
  width: 108px
  aspect-ratio: 2 / 3
  display: flex
  align-items: flex-end
  border: 1px solid var(--ss-line)
  background: var(--ss-bg-inset)
  overflow: hidden
  cursor: pointer
  transition: border-color var(--ss-dur-fast, 120ms) var(--ss-ease)
  :global(img)
    width: 100%
    height: 100%
    object-fit: cover

.card
  display: flex
  flex-direction: column
  gap: 8px
  font-size: 14px
  text-align: start
  header
    display: flex
    align-items: baseline
    gap: 8px
  .year
    font-family: var(--ss-font-mono)
    font-size: 12px
    color: var(--ss-fg-faint)

.name
  padding: 6px
  font-size: var(--ss-size-xs, 12px)
  line-height: 1.3
  color: var(--ss-fg-muted)
  white-space: normal
  text-align: start

.title
  font-size: 14px
  font-weight: 500
  color: var(--ss-fg)

.score
  margin: 0
  display: flex
  align-items: baseline
  gap: 8px
  font-family: var(--ss-font-mono)
  font-size: 12px
  font-variant-numeric: tabular-nums
  color: var(--ss-fg-muted)
  .tier
    font-family: var(--ss-font-display)
    font-size: 20px
    line-height: 1
    color: var(--tier-color)

// Two name | tier pairs per row, so eight voters stay four lines tall.
.votes
  margin: 0
  display: grid
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto
  gap: 4px 12px
  font-size: 14px
  dt
    color: var(--ss-fg-muted)
    overflow: hidden
    text-overflow: ellipsis
    white-space: nowrap
  dd
    margin: 0
    font-family: var(--ss-font-display)
    text-align: center
    color: var(--tier-color)

.route
  display: flex
  flex-direction: column
  gap: 8px
  font-size: 14px
  line-height: 1.5
  color: var(--ss-fg)
  p
    margin: 0

.sum
  margin: 0
  display: grid
  grid-template-columns: minmax(0, 1fr) auto
  gap: 4px 0
  font-family: var(--ss-font-mono)
  font-size: 12px
  font-variant-numeric: tabular-nums
  dt
    display: flex
    flex-direction: column
    color: var(--ss-fg)
  .slot
    color: var(--ss-fg-faint)
  dd
    margin: 0
    padding-left: 12px
    align-self: start
    text-align: right
    white-space: nowrap
    color: var(--ss-fg)
  .total
    padding-top: 4px
    border-top: 1px solid var(--ss-line)
    color: var(--ss-fg)
  dd.total
    font-weight: 500

.aside
  display: block
  margin: 0
  font-family: var(--ss-font-mono)
  font-size: 12px
  color: var(--ss-fg-faint)

.actions
  display: flex
  justify-content: flex-end
</style>
