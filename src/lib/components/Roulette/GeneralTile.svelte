<script lang="ts">
  import { Accordion, Button } from "dssoca";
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

  // A hover card, not dssoca's Popover: Popover is click-to-open and moves
  // focus into its panel on open, which a hover must never do. Hover (or
  // keyboard focus) shows the card; the pointer can travel onto it to expand
  // the route; leaving both closes it after a short grace period.
  let open = $state(false);
  let rootEl = $state<HTMLElement | undefined>();
  let side = $state<"top" | "bottom">("bottom");
  let align = $state<"start" | "end">("start");
  /** Px the card slides back toward the viewport when it would overhang. */
  let nudge = $state(0);
  let openTimer: ReturnType<typeof setTimeout> | undefined;
  let closeTimer: ReturnType<typeof setTimeout> | undefined;
  const cardId = $props.id();

  function place() {
    if (!rootEl) return;
    const r = rootEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const gutter = 16;
    const cardW = Math.min(380, vw - 2 * gutter);
    align = r.left + r.width / 2 > vw / 2 ? "end" : "start";
    side = r.top > window.innerHeight * 0.55 ? "top" : "bottom";
    const overhang =
      align === "end" ? cardW - (r.right - gutter) : r.left + cardW - (vw - gutter);
    nudge = Math.max(0, overhang);
  }

  function show(delay = 0) {
    clearTimeout(closeTimer);
    if (open) return;
    clearTimeout(openTimer);
    openTimer = setTimeout(() => {
      place();
      open = true;
    }, delay);
  }

  function hide(delay = 0) {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => (open = false), delay);
  }

  let quietFocus = false;

  // Touch has no hover: the first tap shows the card, the next opens details.
  let tapToPeek = false;
  function onpointerdown(e: PointerEvent) {
    tapToPeek = e.pointerType !== "mouse" && !open;
  }

  function onposterclick() {
    if (tapToPeek) {
      tapToPeek = false;
      show();
      return;
    }
    if (media) {
      hide();
      ondetails(media);
    } else {
      show();
    }
  }

  function onfocusout(e: FocusEvent) {
    const to = e.relatedTarget as Node | null;
    if (!to || !rootEl?.contains(to)) hide();
  }

  $effect(() => {
    if (!open) return;
    // Capture + stop: Escape closes just the card, not the General modal.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      hide();
      if (rootEl?.contains(document.activeElement)) {
        // Hand focus back to the poster without the focus re-showing the card.
        quietFocus = true;
        rootEl.querySelector<HTMLElement>(".tile")?.focus();
        quietFocus = false;
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!rootEl?.contains(e.target as Node)) hide();
    };
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onDown, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onDown, true);
    };
  });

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

<!-- svelte-ignore a11y_no_static_element_interactions -- passive hover
  container; the poster button and the card's controls are the real targets. -->
<span
  class="general-tile"
  bind:this={rootEl}
  onpointerenter={(e) => e.pointerType === "mouse" && show(90)}
  onpointerleave={(e) => e.pointerType === "mouse" && hide(160)}
  onfocusin={() => !quietFocus && show()}
  {onfocusout}
>
  <button
    type="button"
    class="tile"
    aria-describedby={open ? cardId : undefined}
    {onpointerdown}
    onclick={onposterclick}
  >
    {#if item.poster_path}
      <MediaPoster path={item.poster_path} size="w342" alt={item.title} />
    {:else}
      <span class="name">{item.title}</span>
    {/if}
  </button>

    <div
    class="card"
    class:open
    id={cardId}
    role="group"
    aria-label={item.title}
    data-side={side}
    data-align={align}
    style:--nudge="{nudge}px"
    hidden={!open}
  >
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
            hide();
            ondetails(media);
          }}
        >
          {m.roulette_tierlist_route_details()}
        </Button>
      </div>
    {/if}
  </div>
</span>

<style lang="sass">
.general-tile
  position: relative
  display: inline-flex

.tile
  width: 108px
  aspect-ratio: 2 / 3
  display: flex
  align-items: flex-end
  padding: 0
  border: 1px solid var(--ss-line)
  background: var(--ss-bg-inset)
  overflow: hidden
  cursor: pointer
  &:hover
    border-color: var(--ss-line-strong)
  &:focus-visible
    outline: 2px solid var(--ss-primary)
    outline-offset: 2px
  :global(img)
    width: 100%
    height: 100%
    object-fit: cover

// Hover card — Popover's look (tokens), positioned per data-side/align.
.card
  position: absolute
  z-index: 50
  box-sizing: border-box
  width: max-content
  min-width: 260px
  max-width: min(380px, 100vw - 32px)
  max-height: min(70vh, 560px)
  overflow-y: auto
  padding: var(--ss-popover-pad, 14px)
  font-size: 14px
  text-align: start
  color: var(--ss-fg)
  background: var(--ss-bg-elev)
  border: 1px solid var(--ss-line)
  box-shadow: var(--ss-shadow-pop)
  display: flex
  flex-direction: column
  gap: 8px
  white-space: normal
  cursor: default
  &[hidden]
    display: none
  // An invisible bridge over the gap, so the pointer can cross to the card.
  &::before
    content: ""
    position: absolute
    left: 0
    right: 0
    height: 8px
  &[data-side="bottom"]
    top: calc(100% + 6px)
    &::before
      bottom: 100%
  &[data-side="top"]
    bottom: calc(100% + 6px)
    &::before
      top: 100%
  &[data-align="start"]
    inset-inline-start: calc(-1 * var(--nudge, 0px))
  &[data-align="end"]
    inset-inline-end: calc(-1 * var(--nudge, 0px))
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
