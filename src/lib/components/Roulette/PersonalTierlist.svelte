<script lang="ts">
  import { onDestroy } from "svelte";
  import {
    Button,
    Card,
    EmptyState,
    Menu,
    TierList,
    toast,
    type TierListItem,
    type TierListPlacements,
  } from "dssoca";
  import { goto } from "$app/navigation";
  import { m } from "$lib/paraglide/messages";
  import MediaPoster from "./MediaPoster.svelte";
  import {
    TIERS,
    exportTierlistJpg,
    copyTierlistText,
    exportTierlistText,
    type MediaKey,
    type RouletteClient,
    type TierItem,
    type TierPlacement,
    type TierlistState,
  } from "$lib/roulette";

  let {
    client,
    state: tierState,
    name,
    ondetails,
    onhowto,
  }: {
    client: RouletteClient | null;
    state: TierlistState;
    name: string;
    ondetails: (media: MediaKey) => void;
    /** Opens the "how the general tierlist works" explainer. */
    onhowto: () => void;
  } = $props();

  const SAVE_DEBOUNCE_MS = 600;

  const itemsByKey = $derived(new Map(tierState.items.map((i) => [i.key, i])));
  // dssoca's TierList only needs { id, label }; the tile snippet looks the
  // poster up by id.
  const listItems = $derived<TierListItem[]>(
    tierState.items.map((i) => ({ id: i.key, label: i.title }))
  );

  const emptyPlacements = (): TierListPlacements => ({ S: [], A: [], B: [], C: [], D: [] });

  /** This name's saved submission, as TierList placements. */
  function serverPlacements(): TierListPlacements {
    const out = emptyPlacements();
    const mine = (tierState.submissions[name] ?? [])
      .filter((p) => itemsByKey.has(p.key))
      .sort((a, b) => a.position - b.position);
    for (const p of mine) out[p.tier].push(p.key);
    return out;
  }

  function toWire(placements: TierListPlacements): TierPlacement[] {
    return TIERS.flatMap((tier) =>
      (placements[tier] ?? []).map((key, position) => ({ key, tier, position }))
    );
  }

  const canonical = (p: TierListPlacements) => JSON.stringify(TIERS.map((t) => p[t] ?? []));

  let placements = $state<TierListPlacements>(emptyPlacements());
  // Local edits not yet saved (or not yet confirmed by a server echo); while
  // set, incoming snapshots must not overwrite them or they'd revert a drag.
  let dirty = $state(false);
  // Autosave: every drop persists the personal list, and the server folds it
  // into the general tierlist straight away.
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  let status = $state<"idle" | "saving" | "saved">("idle");

  $effect(() => {
    const next = serverPlacements();
    if (dirty) {
      // Only accept the snapshot once it echoes our latest local placements.
      if (canonical(next) !== canonical($state.snapshot(placements))) return;
      dirty = false;
      status = "saved";
    }
    // Other people's saves don't touch our submission — skip the no-op update.
    if (canonical(next) !== canonical($state.snapshot(placements))) placements = next;
  });

  /** Sends the pending edit now (also used on unmount). */
  function flushSave() {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    if (!dirty || !client) return;
    client.setTierlist(toWire($state.snapshot(placements)));
  }

  function onchange(next: TierListPlacements) {
    placements = next;
    dirty = true;
    clearTimeout(saveTimer);
    status = "saving";
    saveTimer = setTimeout(flushSave, SAVE_DEBOUNCE_MS);
  }

  function onselect(li: TierListItem) {
    const item = itemsByKey.get(li.id);
    if (item?.media_type && item.tmdb_id) {
      ondetails({ media_type: item.media_type, tmdb_id: item.tmdb_id });
    }
  }

  onDestroy(() => flushSave());

  // Same rows/title/filename stem for both formats — only the renderer differs.
  function exportSpec() {
    const today = new Date().toISOString().slice(0, 10);
    return {
      rows: TIERS.map((tier) => ({
        tier,
        items: (placements[tier] ?? []).flatMap((k): TierItem[] => {
          const item = itemsByKey.get(k);
          return item ? [item] : [];
        }),
      })),
      title: m.roulette_tierlist_personal({ name }),
      subtitle: `passoca.dev/roulette · ${today}`,
      stem: `tierlist-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${today}`,
    };
  }

  function exportAs(format: string) {
    const { stem, ...spec } = exportSpec();
    const text = { ...spec, emptyLabel: m.roulette_tierlist_empty_tier() };
    if (format === "md" || format === "txt") {
      const kind = format === "md" ? "markdown" : "text";
      exportTierlistText({ ...text, filename: `${stem}.${format}` }, kind);
      return;
    }
    if (format === "copy-md" || format === "copy-txt") {
      copyTierlistText(text, format === "copy-md" ? "markdown" : "text").then(
        () => toast.success(m.roulette_tierlist_copied()),
        () => toast.error(m.roulette_tierlist_copy_failed())
      );
      return;
    }
    // Rendering posters takes a moment — the toast doubles as the loading state.
    void toast.promise(exportTierlistJpg({ ...spec, filename: `${stem}.jpg` }), {
      loading: m.roulette_tierlist_export_rendering(),
      success: m.roulette_tierlist_exported(),
      error: m.roulette_tierlist_export_failed(),
    });
  }

  const exportItems = $derived([
    { id: "jpg", label: m.roulette_tierlist_export_jpg() },
    { id: "md", label: m.roulette_tierlist_export_md() },
    { id: "txt", label: m.roulette_tierlist_export_txt() },
    { id: "copy-md", label: m.roulette_tierlist_export_copy() },
    { id: "copy-txt", label: m.roulette_tierlist_export_copy_txt() },
  ]);
</script>

{#snippet tile(li: TierListItem)}
  {@const item = itemsByKey.get(li.id)}
  {#if item?.poster_path}
    <MediaPoster path={item.poster_path} size="w342" alt={item.title} />
  {:else}
    <span class="name">{li.label}</span>
  {/if}
{/snippet}

<div class="personal">
<Card
  title={m.roulette_tierlist_personal({ name: name || "?" })}
  description={m.roulette_tierlist_personal_desc()}
>
  {#snippet action()}
    {#if name && client}
      <span class="status">
        {#if status === "saving"}
          {m.roulette_tierlist_saving()}
        {:else if status === "saved"}
          {m.roulette_tierlist_autosaved()}
        {:else}
          {m.roulette_tierlist_autosave_hint()}
        {/if}
      </span>
      <Menu size="md" items={exportItems} align="end" onSelect={exportAs}>
        {m.roulette_tierlist_export()} ▾
      </Menu>
      <Button size="md" onclick={onhowto}>
        {m.roulette_tierlist_howto()}
      </Button>
    {/if}
  {/snippet}
  {#if !name || !client}
    <EmptyState title={m.roulette_tierlist_join_prompt()}>
      {#snippet action()}
        <Button size="md" onclick={() => goto("/roulette")}>
          {m.roulette_tierlist_join_cta()}
        </Button>
      {/snippet}
    </EmptyState>
  {:else}
    <div class="list">
      <TierList
        items={listItems}
        {placements}
        {onchange}
        {onselect}
        {tile}
        tray={m.roulette_tierlist_unranked()}
        label={m.roulette_tierlist_personal({ name })}
      />
    </div>
  {/if}
</Card>
</div>

<style lang="sass">
// Title + hint on one side, status/export/how-to on the other — wrap on phones
// instead of crushing all five into one row.
.personal
  :global(.ss-card > .head)
    flex-wrap: wrap
    gap: 8px 16px
  :global(.ss-card > .head > .actions)
    flex-wrap: wrap
    align-items: center

// A status, not a label: lowercase like the card's meta, never shouted.
.status
  font-family: var(--ss-font-mono)
  font-size: 12px
  text-transform: none
  letter-spacing: normal
  color: var(--ss-fg-faint)

// Posters are 2:3 — stretch dssoca's square tiles to match the 108px TierTile.
.list
  --ss-tier-tile-w: 108px
  --ss-tier-tile-h: 162px

.name
  padding: 6px
  font-size: var(--ss-size-xs, 12px)
  line-height: 1.3
  color: var(--ss-fg-muted)
</style>
