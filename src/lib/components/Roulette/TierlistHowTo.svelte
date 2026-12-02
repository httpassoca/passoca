<script lang="ts">
  import { Modal } from "dssoca";
  import { m } from "$lib/paraglide/messages";
  import {
    TIERS,
    TIER_BASE,
    TIER_COLORS,
    TIER_FLOOR,
    bonusFor,
    fmtScore,
    tierForScore,
    type TierName,
  } from "$lib/roulette";

  let { onclose }: { onclose: () => void } = $props();

  let open = $state(true);

  // Worked examples are computed with the same functions that explain real
  // placements, so the numbers can never drift from the actual rule.
  type ExVote = { name: string; tier: TierName; slot: number; size: number };
  function example(votes: ExVote[]) {
    const rows = votes.map((v) => {
      const bonus = bonusFor(v.slot - 1, v.size);
      return { ...v, bonus, raw: TIER_BASE[v.tier] + bonus };
    });
    const score = rows.reduce((a, r) => a + r.raw, 0) / rows.length;
    return { rows, score, tier: tierForScore(score) };
  }

  const examples = $derived([
    {
      n: 1,
      title: m.roulette_tierlist_howto_ex_agree(),
      note: m.roulette_tierlist_howto_ex_agree_note(),
      ...example([
        { name: "Ana", tier: "S", slot: 1, size: 4 },
        { name: "Bia", tier: "S", slot: 3, size: 3 },
      ]),
    },
    {
      n: 2,
      title: m.roulette_tierlist_howto_ex_split(),
      note: m.roulette_tierlist_howto_ex_split_note(),
      ...example([
        { name: "Ana", tier: "S", slot: 1, size: 2 },
        { name: "Bia", tier: "D", slot: 1, size: 2 },
      ]),
    },
    {
      n: 3,
      title: m.roulette_tierlist_howto_ex_solo(),
      note: m.roulette_tierlist_howto_ex_solo_note(),
      ...example([{ name: "Caio", tier: "A", slot: 5, size: 5 }]),
    },
    {
      n: 4,
      title: m.roulette_tierlist_howto_ex_close(),
      note: m.roulette_tierlist_howto_ex_close_note(),
      ...example([
        { name: "Ana", tier: "S", slot: 3, size: 3 },
        { name: "Bia", tier: "A", slot: 1, size: 4 },
      ]),
    },
  ]);

  const steps = $derived([
    { name: m.roulette_tierlist_howto_step1(), sub: m.roulette_tierlist_howto_step1_sub(), eg: "A · 2/4" },
    { name: m.roulette_tierlist_howto_step2(), sub: m.roulette_tierlist_howto_step2_sub(), eg: "500 + 25.0" },
    { name: m.roulette_tierlist_howto_step3(), sub: m.roulette_tierlist_howto_step3_sub(), eg: "Σ ÷ n", focal: true },
    { name: m.roulette_tierlist_howto_step4(), sub: m.roulette_tierlist_howto_step4_sub(), eg: "S A B C D" },
  ]);

  // --- Scale geometry (SVG user units) ---------------------------------------
  const MIN = 200;
  const MAX = 650;
  const X0 = 24;
  const X1 = 696;
  const x = (score: number) => X0 + ((score - MIN) / (MAX - MIN)) * (X1 - X0);
  const bandTop = 36;
  const bandH = 40;
  // Bands from low to high: [floor, ceiling) per tier.
  const bands = TIERS.map((tier, i) => ({
    tier,
    lo: Math.max(MIN, TIER_FLOOR[tier]),
    hi: i === 0 ? MAX : TIER_FLOOR[TIERS[i - 1]],
  }));
  const edges = [275, 375, 475, 575];
</script>

<Modal bind:open title={m.roulette_tierlist_howto_title()} size="lg" {onclose}>
  <div class="howto">
    <p class="lead">{m.roulette_tierlist_howto_lead()}</p>

    <!-- Pipeline: four stages, the average is the one that decides. HTML so it
         reflows to a column on phones instead of shrinking. -->
    <section>
      <h3>{m.roulette_tierlist_howto_flow()}</h3>
      <ol class="flow">
        {#each steps as step, i (i)}
          <li class="node" class:focal={step.focal}>
            <span class="name">{step.name}</span>
            <span class="sub">{step.sub}</span>
            <span class="eg">{step.eg}</span>
          </li>
        {/each}
      </ol>
    </section>

    <section>
      <h3>{m.roulette_tierlist_howto_points()}</h3>
      <p>{m.roulette_tierlist_howto_points_body()}</p>
      <p class="formula">bonus = 50 × (n − 1 − k) ÷ n</p>
    </section>

    <!-- The one colourful moment: the scale, with every example pinned where
         its average lands. The pin numbers are reused by the example rows. -->
    <section>
      <h3>{m.roulette_tierlist_howto_scale()}</h3>
      <svg class="scale" viewBox="0 0 720 128" role="img" aria-label={m.roulette_tierlist_howto_scale()}>
        {#each bands as b (b.tier)}
          <rect
            x={x(b.lo)}
            y={bandTop}
            width={x(b.hi) - x(b.lo)}
            height={bandH}
            style:fill="color-mix(in srgb, {TIER_COLORS[b.tier]} 14%, transparent)"
            style:stroke="color-mix(in srgb, {TIER_COLORS[b.tier]} 45%, transparent)"
          />
          <text
            class="band-letter"
            x={x(b.lo) + 16}
            y={bandTop + bandH / 2 + 7}
            style:fill={TIER_COLORS[b.tier]}>{b.tier}</text
          >
        {/each}
        {#each edges as e (e)}
          <line class="edge" x1={x(e)} x2={x(e)} y1={bandTop - 4} y2={bandTop + bandH + 4} />
          <text class="tick" x={x(e)} y={bandTop + bandH + 20}>{e}</text>
        {/each}
        <text class="tick" x={X0} y={bandTop + bandH + 20}>{MIN}</text>
        <text class="tick" x={X1} y={bandTop + bandH + 20}>{MAX}</text>
        {#each examples as ex (ex.n)}
          <g transform="translate({x(ex.score)} 0)">
            <line class="pin" x1="0" x2="0" y1="24" y2={bandTop + bandH} />
            <circle class="pin-dot" cx="0" cy="14" r="10" />
            <text class="pin-label" x="0" y="18">{ex.n}</text>
          </g>
        {/each}
      </svg>
      <p>{m.roulette_tierlist_howto_scale_body()}</p>
    </section>

    <!-- Examples as ballot rows: pin · what happened · the sum. -->
    <section>
      <h3>{m.roulette_tierlist_howto_examples()}</h3>
      <ol class="examples">
        {#each examples as ex (ex.n)}
          <li class="example">
            <span class="pin-num" aria-hidden="true">{ex.n}</span>
            <div class="story">
              <span class="title">{ex.title}</span>
              <span class="note">{ex.note}</span>
            </div>
            <dl class="sum">
              {#each ex.rows as r (r.name)}
                <dt>{r.name} <span class="slot">{r.tier} {r.slot}/{r.size}</span></dt>
                <dd>
                  {m.roulette_tierlist_route_vote({
                    base: TIER_BASE[r.tier],
                    bonus: fmtScore(r.bonus),
                    raw: fmtScore(r.raw),
                  })}
                </dd>
              {/each}
              <dt class="total">{m.roulette_tierlist_route_mean()}</dt>
              <dd class="total" style:--tier-color={TIER_COLORS[ex.tier]}>
                {fmtScore(ex.score)} <span class="tier">{ex.tier}</span>
              </dd>
            </dl>
          </li>
        {/each}
      </ol>
    </section>

    <section>
      <h3>{m.roulette_tierlist_howto_faq()}</h3>
      <dl class="faq">
        <dt>{m.roulette_tierlist_howto_faq1_q()}</dt>
        <dd>{m.roulette_tierlist_howto_faq1_a()}</dd>
        <dt>{m.roulette_tierlist_howto_faq2_q()}</dt>
        <dd>{m.roulette_tierlist_howto_faq2_a()}</dd>
        <dt>{m.roulette_tierlist_howto_faq3_q()}</dt>
        <dd>{m.roulette_tierlist_howto_faq3_a()}</dd>
      </dl>
      <p class="hint">{m.roulette_tierlist_howto_route_hint()}</p>
    </section>
  </div>
</Modal>

<style lang="sass">
// Three text roles: fg (headings, figures), fg-muted (prose), fg-faint (meta).
.howto
  display: flex
  flex-direction: column
  gap: 24px
  font-size: 14px
  line-height: 1.6
  color: var(--ss-fg-muted)
  p
    margin: 0
    font-size: 14px
    color: var(--ss-fg-muted)
  .lead
    font-size: 16px
    color: var(--ss-fg)

section
  display: flex
  flex-direction: column
  gap: 8px

h3
  margin: 0
  font-family: var(--ss-font-display)
  font-size: 18px
  font-weight: 400
  line-height: 1.3
  color: var(--ss-fg)

// Pipeline: boxes joined by arrows; a column with downward arrows on phones.
.flow
  list-style: none
  margin: 4px 0 0
  padding: 0
  display: grid
  grid-template-columns: repeat(4, minmax(0, 1fr))
  gap: 28px
  @media (max-width: 640px)
    grid-template-columns: 1fr
    gap: 24px

.node
  position: relative
  display: flex
  flex-direction: column
  gap: 4px
  padding: 12px
  border: 1px solid var(--ss-line)
  border-radius: 8px
  background: var(--ss-bg-elev)
  // The step that decides: accent outline, no fill — the scale owns colour.
  &.focal
    border-color: var(--ss-accent)
  &:not(:last-child)::after
    content: "→"
    position: absolute
    top: 50%
    right: -20px
    transform: translateY(-50%)
    font-family: var(--ss-font-mono)
    color: var(--ss-fg-faint)
    @media (max-width: 640px)
      content: "↓"
      top: auto
      right: auto
      left: 50%
      bottom: -20px
      transform: translateX(-50%)

.name
  font-family: var(--ss-font-display)
  font-size: 16px
  line-height: 1.3
  color: var(--ss-fg)

.sub
  font-size: 12px
  line-height: 1.4
  color: var(--ss-fg-muted)

.eg
  margin-top: 4px
  font-family: var(--ss-font-mono)
  font-size: 12px
  font-variant-numeric: tabular-nums
  color: var(--ss-fg-faint)
  .focal &
    color: var(--ss-accent)

.howto .formula
  align-self: flex-start
  padding: 8px 12px
  border: 1px solid var(--ss-line)
  border-radius: 8px
  font-family: var(--ss-font-mono)
  font-size: 14px
  color: var(--ss-fg)

.scale
  width: 100%
  height: auto
  margin: 4px 0
  .band-letter
    font-family: var(--ss-font-display)
    font-size: 20px
    text-anchor: middle
  .edge
    stroke: var(--ss-fg-faint)
    stroke-dasharray: 3 3
  .tick
    font-family: var(--ss-font-mono)
    font-size: 12px
    fill: var(--ss-fg-faint)
    text-anchor: middle
  .pin
    stroke: var(--ss-fg)
    stroke-width: 1.5
  .pin-dot
    fill: var(--ss-bg)
    stroke: var(--ss-fg)
    stroke-width: 1.5
  .pin-label
    font-family: var(--ss-font-mono)
    font-size: 12px
    font-weight: 500
    fill: var(--ss-fg)
    text-anchor: middle
  // Phones render the 720-unit viewBox at ~0.45×: enlarge the type and pins
  // in user units so nothing drops below 11px on screen.
  @media (max-width: 640px)
    .band-letter
      font-size: 36px
    .tick
      font-size: 26px
      transform: translateY(10px)
    .pin-dot
      r: 16px
      transform: translateY(-2px)
    .pin-label
      font-size: 22px
      transform: translateY(1px)

// Examples: one row each, divided by hairlines — pin | story | sum.
.examples
  list-style: none
  margin: 0
  padding: 0
  border-top: 1px solid var(--ss-line)

.example
  display: grid
  grid-template-columns: 24px minmax(0, 1fr) 280px
  gap: 4px 16px
  align-items: start
  padding: 16px 0
  border-bottom: 1px solid var(--ss-line)
  @media (max-width: 640px)
    grid-template-columns: 24px minmax(0, 1fr)
    .sum
      grid-column: 2

.pin-num
  display: inline-flex
  align-items: center
  justify-content: center
  width: 20px
  height: 20px
  margin-top: 2px
  border-radius: 50%
  border: 1.5px solid var(--ss-fg)
  font-family: var(--ss-font-mono)
  font-size: 12px
  font-weight: 500
  color: var(--ss-fg)

.story
  display: flex
  flex-direction: column
  gap: 4px
  .title
    font-size: 14px
    font-weight: 500
    color: var(--ss-fg)
  .note
    font-size: 14px
    color: var(--ss-fg-muted)

// A ballot sum: names left, points right in one tabular column, total under a rule.
.sum
  margin: 0
  display: grid
  grid-template-columns: auto auto
  gap: 4px 0
  align-content: start
  font-family: var(--ss-font-mono)
  font-size: 12px
  font-variant-numeric: tabular-nums
  dt
    color: var(--ss-fg-muted)
    white-space: nowrap
  dd
    margin: 0
    padding-left: 16px
    text-align: right
    color: var(--ss-fg)
    white-space: nowrap
  .slot
    color: var(--ss-fg-faint)
  .total
    padding-top: 4px
    border-top: 1px solid var(--ss-line)
  dd.total
    font-weight: 500
  .tier
    margin-left: 4px
    color: var(--tier-color)

.faq
  margin: 0
  display: grid
  gap: 4px
  dt
    margin-top: 8px
    font-size: 14px
    font-weight: 500
    color: var(--ss-fg)
  dt:first-child
    margin-top: 0
  dd
    margin: 0
    font-size: 14px
    color: var(--ss-fg-muted)

.howto .hint
  margin-top: 8px
  font-family: var(--ss-font-mono)
  font-size: 12px
  color: var(--ss-fg-faint)
</style>
