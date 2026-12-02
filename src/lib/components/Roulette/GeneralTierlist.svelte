<script lang="ts">
  import { EmptyState, Menu, Modal, Spinner, toast } from "dssoca";
  import { m } from "$lib/paraglide/messages";
  import TierRow from "./TierRow.svelte";
  import GeneralTile from "./GeneralTile.svelte";
  import {
    TIERS,
    exportTierlistJpg,
    copyTierlistText,
    exportTierlistText,
    type MediaKey,
    type TierlistState,
  } from "$lib/roulette";

  let {
    state: tierState,
    loading = false,
    ondetails,
    onclose,
  }: {
    state: TierlistState;
    /** Still waiting for the first server snapshot. */
    loading?: boolean;
    ondetails: (media: MediaKey) => void;
    onclose: () => void;
  } = $props();

  let open = $state(true);

  const itemsByKey = $derived(new Map(tierState.items.map((i) => [i.key, i])));
  const listCount = $derived(Object.keys(tierState.submissions).length);

  // Same rows/title/filename stem for both formats — only the renderer differs.
  function exportSpec() {
    const today = new Date().toISOString().slice(0, 10);
    return {
      rows: TIERS.map((tier) => ({
        tier,
        items: tierState.general[tier].flatMap((key) => {
          const item = itemsByKey.get(key);
          return item ? [item] : [];
        }),
      })),
      title: `${m.roulette_tierlist_title()} — ${m.roulette_tierlist_general()}`,
      subtitle: `${m.roulette_tierlist_based_on({ count: listCount })} · passoca.dev/roulette · ${today}`,
      stem: `tierlist-general-${today}`,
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

<!-- Fullscreen, like the timeline: a whole tierlist wants the viewport. -->
<Modal bind:open fullscreen title={m.roulette_tierlist_general()} {onclose}>
  <div class="head">
    <p class="desc">
      {m.roulette_tierlist_general_desc()} · {m.roulette_tierlist_based_on({ count: listCount })}
    </p>
    {#if !loading && listCount > 0}
      <Menu size="sm" items={exportItems} align="end" onSelect={exportAs}>
        {m.roulette_tierlist_export()} ▾
      </Menu>
    {/if}
  </div>

  {#if loading}
    <div class="loading">
      <Spinner label={m.roulette_media_loading()} showLabel />
    </div>
  {:else if listCount === 0}
    <EmptyState title={m.roulette_tierlist_empty()} message={m.roulette_tierlist_empty_msg()} />
  {:else}
    <div class="rows">
      {#each TIERS as tier (tier)}
        <TierRow {tier}>
          {#each tierState.general[tier] as key (key)}
            {@const item = itemsByKey.get(key)}
            {#if item}
              <GeneralTile {item} state={tierState} {ondetails} />
            {/if}
          {/each}
        </TierRow>
      {/each}
      <p class="hint">{m.roulette_tierlist_hover_hint()}</p>
    </div>
  {/if}
</Modal>

<style lang="sass">
.head
  display: flex
  align-items: center
  justify-content: space-between
  gap: 8px
  margin: 0 0 8px

.desc
  margin: 0
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-xs, 12px)
  letter-spacing: 0.04em
  color: var(--ss-fg-faint)

.rows
  display: flex
  flex-direction: column
  gap: 6px

.loading
  display: flex
  justify-content: center
  padding: 16px 0

.hint
  margin: 0
  font-family: var(--ss-font-mono)
  font-size: var(--ss-size-xs, 12px)
  letter-spacing: 0.04em
  color: var(--ss-fg-faint)
</style>
