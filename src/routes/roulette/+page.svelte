<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { Badge, Button, Card, EmptyState, Kbd, Spinner, Toaster, toast, CHART_PALETTE } from "dssoca";
  import { m } from "$lib/paraglide/messages";
  import IdeasEditor from "$lib/components/Roulette/IdeasEditor.svelte";
  import PersonalIdeas from "$lib/components/Roulette/PersonalIdeas.svelte";
  import JoinCard from "$lib/components/Roulette/JoinCard.svelte";
  import HistoryCard from "$lib/components/Roulette/HistoryCard.svelte";
  import HistoryChart from "$lib/components/Roulette/HistoryChart.svelte";
  import PickerChart from "$lib/components/Roulette/PickerChart.svelte";
  import OptionsList from "$lib/components/Roulette/OptionsList.svelte";
  import WheelArea from "$lib/components/Roulette/WheelArea.svelte";
  import MediaSearchInput from "$lib/components/Roulette/MediaSearchInput.svelte";
  import MediaComments from "$lib/components/Roulette/MediaComments.svelte";
  import MediaDetails from "$lib/components/Roulette/MediaDetails.svelte";
  import RulesModal from "$lib/components/Roulette/RulesModal.svelte";
  import SettingsModal from "$lib/components/Roulette/SettingsModal.svelte";
  import MediaPoster from "$lib/components/Roulette/MediaPoster.svelte";
  import {
    addHistoryEntry,
    createRouletteClient,
    colorForName,
    fetchMediaStatus,
    knownUsers,
    SpinController,
    DEFAULT_WHEEL,
    DEFAULT_TIERLIST,
    NAME_KEY,
    PW_KEY,
    getNameKey,
    type CommentsByMedia,
    type RouletteClient,
    type WheelState,
    type HistoryEntry,
    type MediaKey,
    type MediaPick,
    type Presence,
    type TierlistState,
    type HistoryAddInput,
  } from "$lib/roulette";

  const SPIN_SECONDS = 4;
  const API_URL = import.meta.env.VITE_API_URL as string | undefined;

  let client = $state<RouletteClient | null>(null);
  let connected = $state(false);
  let wheelState = $state<WheelState>({ ...DEFAULT_WHEEL });
  let history = $state<HistoryEntry[]>([]);
  let presence = $state<Presence[]>([]);
  let tierState = $state<TierlistState>({ ...DEFAULT_TIERLIST });
  let comments = $state<CommentsByMedia>({});
  let loaded = $state(false);

  let name = $state("");
  let draftName = $state("");
  let draftPassword = $state("");
  let editingName = $state(false);
  let rulesOpen = $state(false);
  let settingsOpen = $state(false);

  // TMDB integration: search only lights up when the API has a token.
  let mediaEnabled = $state(false);
  let detailsFor = $state<MediaKey | null>(null);

  const myColor = $derived(name ? colorForName(name) : CHART_PALETTE[0]);
  // Admin is server-confirmed (password-verified identify), never inferred
  // from the name alone.
  let admin = $state(false);

  const options = $derived(wheelState.options);
  const myOptionCount = $derived(options.filter((o) => o.author === name).length);
  // The admin curates the wheel and has no per-person limit.
  const atLimit = $derived(!admin && myOptionCount >= wheelState.max_picks);
  // Names the admin can hand a film to when setting its picker.
  const pickers = $derived(
    knownUsers({ presence, submissions: tierState.submissions, options, history })
  );

  // Spin animation state (driven by the server's spun_at timestamp).
  const spin = new SpinController(SPIN_SECONDS);
  // Whether the wheel store has emitted a real server snapshot yet (its first
  // emission is always the local placeholder, fired synchronously on subscribe).
  let sawServerWheel = false;

  const winner = $derived(
    spin.winnerId ? options.find((o) => o.id === spin.winnerId) ?? null : null
  );

  function saveName() {
    const clean = draftName.trim();
    if (!clean) return;
    name = clean;
    editingName = false;
    localStorage.setItem(NAME_KEY, clean);
    client?.identify(name, colorForName(name), draftPassword || undefined);
  }

  // The name's key proves it is ours; pasting it into the join form's key
  // field on another device lets the same name join there.
  async function copyKey() {
    const key = getNameKey(name);
    if (!key) {
      toast.error(m.roulette_key_missing());
      return;
    }
    try {
      await navigator.clipboard.writeText(key);
      toast.success(m.roulette_key_copied());
    } catch {
      toast.error(m.roulette_key_missing());
    }
  }

  function addPick(text: string, media: MediaPick | null) {
    if (!text || !name || !client) return;
    if (atLimit) {
      toast.info(m.roulette_max_toast({ max: wheelState.max_picks }));
      return;
    }
    client.addOption(name, text, myColor, media);
  }

  function requestSpin() {
    if (options.length < 2 || spin.spinning || !client) return;
    client.spin();
  }

  // Admin-only REST insert (name + password, like the socket identify). The
  // server broadcasts the new history, so nothing to patch locally.
  async function addToHistory(input: HistoryAddInput) {
    if (!API_URL) throw new Error(m.roulette_missing_api());
    await addHistoryEntry(API_URL, { name, password: draftPassword }, input);
  }

  function setMax(value: number) {
    if (value >= 1 && value <= 10) client?.setMaxPicks(value);
  }

  function openWinnerDetails() {
    if (winner?.tmdb_id && winner.media_type) {
      detailsFor = { media_type: winner.media_type, tmdb_id: winner.tmdb_id };
    }
  }

  onMount(() => {
    name = localStorage.getItem(NAME_KEY) ?? "";
    draftName = name;
    draftPassword = localStorage.getItem(PW_KEY) ?? "";

    if (!API_URL) {
      toast.error(m.roulette_missing_api());
      return;
    }

    const c = createRouletteClient(API_URL);
    client = c;

    fetchMediaStatus(API_URL).then((enabled) => (mediaEnabled = enabled));

    const unsubs = [
      c.connected.subscribe((v) => {
        connected = v;
        // The server forgets presence on disconnect — re-identify on every
        // (re)connect so name and admin status survive reconnects.
        if (v && name) c.identify(name, colorForName(name), draftPassword || undefined);
      }),
      c.wheel.subscribe((w) => {
        // The store emits its local DEFAULT_WHEEL placeholder synchronously on
        // subscribe; if it counted as the "first snapshot", the real server
        // state (carrying the last spun_at) would replay the spin animation
        // for every visitor. Only server snapshots may drive the wheel.
        if (!sawServerWheel) {
          sawServerWheel = true;
          return;
        }
        wheelState = w;
        loaded = true;
        spin.sync(w, spin.lastSpunAt !== undefined);
      }),
      c.history.subscribe((h) => (history = h)),
      c.presence.subscribe((p) => (presence = p)),
      c.tierlist.subscribe((t) => (tierState = t)),
      c.comments.subscribe((cm) => (comments = cm)),
      c.identity.subscribe((id) => {
        if (!id) return;
        if (!id.ok) {
          // Wrong admin password: back to the join form.
          admin = false;
          name = "";
          localStorage.removeItem(NAME_KEY);
          localStorage.removeItem(PW_KEY);
          return;
        }
        admin = id.admin;
        if (id.admin && draftPassword) localStorage.setItem(PW_KEY, draftPassword);
      }),
    ];
    const offError = c.onError((msg) => toast.error(msg));

    if (name) c.identify(name, colorForName(name), draftPassword || undefined);

    return () => {
      unsubs.forEach((u) => u());
      offError();
      spin.destroy();
      c.destroy();
    };
  });
</script>

<svelte:head>
  <title>{m.roulette_title()}</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="page">
  <div class="head">
    <div>
      <h1><span class="accent">{m.roulette_title()}.</span></h1>
      <div class="sub">
        <!-- Hovering the count smoothly expands into everyone's name + dot. -->
        <span class="online" tabindex="-1">
          <span>{m.roulette_online_count({ count: presence.length })}</span>
          <span class="names">
            {#each presence as p (p.name)}
              <span class="pname" class:me={p.name === name}>
                <span class="pdot" style:background={p.color ?? colorForName(p.name)}></span>
                {p.name}
              </span>
            {/each}
          </span>
        </span>
        · {connected ? m.roulette_live() : m.roulette_connecting()}
      </div>
    </div>
    <div class="head-nav">
      <Button size="md" onclick={() => goto("/roulette/tierlist")}>
        {m.roulette_tierlist_link()}
      </Button>
    </div>
    <div class="head-actions">
      {#if name && !editingName}
        <span class="you">
          {m.roulette_you_are()}
          <span class="dot" style:background={myColor}></span>
          <strong>{name}</strong>
          {#if admin}<Badge tone="brand">{m.roulette_admin()}</Badge>{/if}
        </span>
        <Button variant="ghost" size="md" onclick={() => (editingName = true)}>
          {m.roulette_change()}
        </Button>
        {#if !admin}
          <Button variant="ghost" size="md" onclick={copyKey}>{m.roulette_copy_key()}</Button>
        {/if}
      {/if}
      {#if admin}
        <Button size="md" onclick={() => (settingsOpen = true)}>
          {m.roulette_settings()}
        </Button>
      {/if}
      <Button size="md" onclick={() => (rulesOpen = true)}>
        {m.roulette_rules()}
        {#snippet trailing()}<Kbd size="md">?</Kbd>{/snippet}
      </Button>
    </div>
  </div>

  {#if !name || editingName}
    <JoinCard bind:draftName bind:draftPassword onjoin={saveName} />
  {/if}

  <div class="layout">
    <section class="main-col">
      <Card title={m.roulette_ideas()}>
        {#snippet action()}
          <span class="presence">
            {#each presence as p (p.name)}
              <span
                class="pdot"
                class:me={p.name === name}
                style:background={p.color ?? colorForName(p.name)}
                title={p.name}
              ></span>
            {/each}
            {m.roulette_editing_count({ count: presence.length })}
          </span>
        {/snippet}
        <!-- One panel, two halves: private notes on the left, the shared
             CRDT draft on the right. -->
        <div class="ideas-split">
          <section class="pane">
            <header class="pane-head">
              <span class="pane-label">{m.roulette_personal()}</span>
              <span class="pane-hint">{m.roulette_personal_desc()}</span>
            </header>
            {#if name && client}
              <PersonalIdeas {client} />
            {:else}
              <p class="muted pane-empty">{m.roulette_ideas_join()}</p>
            {/if}
          </section>

          <section class="pane">
            <header class="pane-head">
              <span class="pane-label">{m.roulette_shared_draft()}</span>
              <span class="pane-hint">{m.roulette_ideas_desc()}</span>
            </header>
            {#if name && client}
              <IdeasEditor
                doc={client.doc}
                awareness={client.provider.awareness}
                {name}
                color={myColor}
              />
            {:else}
              <p class="muted pane-empty">{m.roulette_ideas_join()}</p>
            {/if}
          </section>
        </div>
      </Card>
    </section>

    <aside class="side-col">
      <Card
        title={m.roulette_your_option()}
        meta={m.roulette_you_progress({
          count: myOptionCount,
          max: admin ? "∞" : wheelState.max_picks,
        })}
      >
        <MediaSearchInput
          apiUrl={API_URL ?? ""}
          enabled={mediaEnabled}
          disabled={!name || atLimit}
          hint={!name
            ? m.roulette_set_name_first()
            : atLimit
              ? m.roulette_at_limit()
              : undefined}
          onadd={addPick}
        />
      </Card>

      <Card title={m.roulette_card()} meta={m.roulette_in_wheel({ count: options.length })}>
        {#snippet action()}
          <!-- Read-only here; the admin changes the limit in Settings. -->
          <span class="limit">
            {m.roulette_limit_per_person({ max: wheelState.max_picks })}
          </span>
        {/snippet}
        {#if options.length > 0}
          <OptionsList
            {options}
            me={name}
            {admin}
            onremove={(id) => client?.removeOption(id)}
            ondetails={(media) => (detailsFor = media)}
          />
        {:else if loaded}
          <EmptyState title={m.roulette_wheel_empty()} message={m.roulette_wheel_empty_msg()} />
        {:else}
          <div class="loading">
            <Spinner label={m.roulette_media_loading()} showLabel />
          </div>
        {/if}
        {#snippet footer()}
          <div class="spin-foot">
            {#if winner && !spin.spinning}
              <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_tabindex
                   (role/tabindex/handlers are applied together when the winner has media) -->
              <div
                class="winner-row"
                class:clickable={!!winner.tmdb_id}
                role={winner.tmdb_id ? "button" : undefined}
                tabindex={winner.tmdb_id ? 0 : undefined}
                onclick={openWinnerDetails}
                onkeydown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openWinnerDetails();
                  }
                }}
              >
                <MediaPoster path={winner.poster_path} size="w92" alt="" />
                <div class="info">
                  <div class="t">
                    {winner.text}{#if winner.media_year}&nbsp;<span class="y">({winner.media_year})</span>{/if}
                  </div>
                  <div class="bysub">{m.roulette_picked_by({ name: winner.author ?? "" })}</div>
                </div>
                <Button
                  variant="ghost"
                  size="md"
                  onclick={(e) => {
                    e.stopPropagation();
                    client?.clearSpin();
                  }}
                >
                  {m.roulette_clear_result()}
                </Button>
              </div>
            {/if}
            <Button
              variant="primary"
              fullWidth
              disabled={options.length === 0}
              loading={spin.spinning}
              loadingLabel={m.roulette_spinning()}
              onclick={() => (spin.previewOpen = true)}
            >
              {spin.spinning ? m.roulette_spinning() : m.roulette_open_wheel()}
            </Button>
            <p class="muted center">
              {options.length < 2 ? m.roulette_need_two() : m.roulette_spin_caption()}
            </p>
          </div>
        {/snippet}
      </Card>
    </aside>
  </div>

  <div class="history-row">
    {#if history.length > 0}
      <div class="charts">
        <HistoryChart
          {history}
          general={tierState.general}
          ondetails={(media) => (detailsFor = media)}
        />
        <PickerChart {history} general={tierState.general} />
      </div>
    {/if}
    <HistoryCard
      {history}
      {admin}
      {client}
      {pickers}
      apiUrl={API_URL ?? ""}
      {mediaEnabled}
      onadd={admin ? addToHistory : undefined}
      ondetails={(media) => (detailsFor = media)}
    />
  </div>

  <WheelArea
    {options}
    {spin}
    {winner}
    {admin}
    canSpin={options.length >= 2}
    onspin={requestSpin}
    ondeny={() => client?.deny()}
    ondetails={(media) => (detailsFor = media)}
  />

  {#if rulesOpen}
    <RulesModal onclose={() => (rulesOpen = false)} />
  {/if}

  {#if settingsOpen}
    <SettingsModal
      {presence}
      {options}
      {history}
      submissions={tierState.submissions}
      me={name}
      maxPicks={wheelState.max_picks}
      onsetmax={setMax}
      onremove={(n, wipe) => client?.removeUser(n, wipe)}
      onrelease={(n) => client?.releaseUser(n)}
      onclose={() => (settingsOpen = false)}
    />
  {/if}

  {#if detailsFor && API_URL}
    <MediaDetails
      apiUrl={API_URL}
      mediaType={detailsFor.media_type}
      tmdbId={detailsFor.tmdb_id}
      onclose={() => (detailsFor = null)}
    >
      <MediaComments
        {client}
        media={detailsFor}
        {name}
        {admin}
        {comments}
        submissions={tierState.submissions}
        {history}
      />
    </MediaDetails>
  {/if}
</div>

<Toaster />

<style lang="sass">
.page
  width: 100%
  min-height: 100vh
  padding: 16px 20px 48px
  background: var(--ss-bg)

// Three-zone row: title | centered nav | identity + modals on the right.
.head
  display: grid
  grid-template-columns: 1fr auto 1fr
  align-items: center
  gap: 24px
  margin-bottom: 12px
  @media (max-width: 860px)
    grid-template-columns: 1fr
    gap: 10px
  h1
    font-family: var(--ss-font-display)
    font-weight: 400
    font-size: 32px
    line-height: 1
    margin: 0
    letter-spacing: -0.015em
    text-shadow: 3px 3px var(--ss-bg)
  .accent
    position: relative
    z-index: 0
    &::before
      content: ""
      position: absolute
      left: -2%
      right: -6%
      top: 70%
      height: 22%
      background: var(--ss-accent)
      opacity: 0.9
      z-index: -1

.sub
  display: flex
  align-items: center
  gap: 5px
  color: var(--ss-fg-muted)
  font-size: var(--ss-size-xs, 12px)
  margin-top: 6px
  font-family: var(--ss-font-mono)

// "{n} online" grows into the full list of names on hover.
.online
  display: inline-flex
  align-items: center
  gap: 0
  cursor: default
  .names
    display: inline-flex
    align-items: center
    gap: 8px
    max-width: 0
    opacity: 0
    overflow: hidden
    white-space: nowrap
    transition: max-width var(--ss-dur-slow, 350ms) var(--ss-ease), opacity var(--ss-dur, 250ms) var(--ss-ease), margin-left var(--ss-dur-slow, 350ms) var(--ss-ease)
  &:hover .names,
  &:focus-within .names
    max-width: 60vw
    opacity: 1
    margin-left: 8px

.pname
  display: inline-flex
  align-items: center
  gap: 4px
  &.me
    color: var(--ss-accent)

.pdot
  display: inline-block
  width: 7px
  height: 7px
  flex: none
  border: 1px solid var(--ss-line-strong)
  &.me
    outline: 1px solid var(--ss-accent)
    outline-offset: 1px

.head-nav
  justify-self: center
  @media (max-width: 860px)
    justify-self: start

.head-actions
  display: flex
  gap: 6px
  align-items: center
  flex-wrap: wrap
  justify-self: end
  @media (max-width: 860px)
    justify-self: start

.you
  display: flex
  align-items: center
  gap: 6px
  color: var(--ss-fg-muted)
  font-size: var(--ss-size-sm)
  strong
    color: var(--ss-accent)

.dot
  width: 8px
  height: 8px
  border: 1px solid var(--ss-line-strong)

.presence
  display: inline-flex
  align-items: center
  gap: 5px
  color: var(--ss-fg-muted)
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-xs, 12px)

.limit
  display: inline-flex
  align-items: center
  gap: 4px
  color: var(--ss-fg-muted)
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-xs, 12px)

.layout
  display: flex
  gap: 12px
  align-items: stretch
  // Both columns share one height, so the wheel column stops exactly where the
  // history strip begins — the lists scroll inside instead of pushing it down.
  height: clamp(460px, 62vh, 760px)
  @media (max-width: 900px)
    flex-direction: column
    height: auto

.main-col
  flex: 7
  min-width: 0
  display: flex
  flex-direction: column
  gap: 12px
  // The ideas card fills the row; its body hands the height to the two panes.
  :global(> .ss-card)
    flex: 1
    min-height: 0
    display: flex
    flex-direction: column
  :global(> .ss-card > .body)
    flex: 1
    min-height: 0
    display: flex
    flex-direction: column

.side-col
  flex: 3
  min-width: 230px
  display: flex
  flex-direction: column
  gap: 12px
  // The wheel card takes whatever the "add a pick" card leaves over.
  :global(> .ss-card:last-child)
    flex: 1
    min-height: 0
    display: flex
    flex-direction: column
  :global(> .ss-card:last-child > .body)
    flex: 1
    min-height: 0
    display: flex
    flex-direction: column
  @media (max-width: 900px)
    width: 100%

.ideas-split
  flex: 1
  min-height: 0
  display: grid
  grid-template-columns: 1fr 1fr
  gap: 12px
  @media (max-width: 760px)
    grid-template-columns: 1fr

.pane
  display: flex
  flex-direction: column
  gap: 6px
  min-width: 0
  min-height: 0

.pane-head
  display: flex
  align-items: baseline
  gap: 8px
  min-width: 0

.pane-label
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-xs, 12px)
  letter-spacing: 0.06em
  text-transform: uppercase
  color: var(--ss-fg)
  flex: none

.pane-hint
  font-size: var(--ss-size-xs, 12px)
  color: var(--ss-fg-faint)
  white-space: nowrap
  overflow: hidden
  text-overflow: ellipsis

.pane-empty
  flex: 1
  border: 1px solid var(--ss-line)
  background: var(--ss-bg-inset)
  padding: 10px 12px
  min-height: 180px

.history-row
  margin-top: 12px
  display: flex
  flex-direction: column
  gap: 12px

// Score over time | score per picker — the same 7/3 split as the row above.
.charts
  display: grid
  grid-template-columns: minmax(0, 7fr) minmax(0, 3fr)
  gap: 12px
  @media (max-width: 900px)
    grid-template-columns: minmax(0, 1fr)

.muted
  color: var(--ss-fg-muted)
  font-size: var(--ss-size-sm)
  margin: 0

.spin-foot
  display: flex
  flex-direction: column
  gap: 8px
  width: 100%

.winner-row
  display: flex
  align-items: center
  gap: 8px
  padding: 5px 6px
  border: 1px solid color-mix(in srgb, var(--ss-accent) 40%, transparent)
  background: color-mix(in srgb, var(--ss-accent) 8%, transparent)
  &.clickable
    cursor: pointer
    &:hover
      border-color: var(--ss-accent)
    &:focus-visible
      outline: 2px solid var(--ss-accent)
      outline-offset: 2px
  :global(.poster)
    width: 26px
  .info
    flex: 1
    min-width: 0
  .t
    font-size: 11.5px
    color: var(--ss-fg)
    white-space: nowrap
    overflow: hidden
    text-overflow: ellipsis
    .y
      color: var(--ss-fg-faint)
  .bysub
    font-size: 10px
    color: var(--ss-fg-faint)

.loading
  display: flex
  justify-content: center
  padding: 16px 0

.center
  text-align: center
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-xs, 12px)
  color: var(--ss-fg-faint)
</style>
