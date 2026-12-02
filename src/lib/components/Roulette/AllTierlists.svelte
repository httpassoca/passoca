<script lang="ts">
  import { Button, Card, Tabs, type TabItem } from "dssoca";
  import { m } from "$lib/paraglide/messages";
  import TierRow from "./TierRow.svelte";
  import TierTile from "./TierTile.svelte";
  import {
    TIERS,
    buildZones,
    type MediaKey,
    type RouletteClient,
    type TierlistState,
  } from "$lib/roulette";

  let {
    client,
    state: tierState,
    admin,
    ondetails,
  }: {
    client: RouletteClient | null;
    state: TierlistState;
    /** Server-confirmed admin — only they get the delete button. */
    admin: boolean;
    ondetails: (media: MediaKey) => void;
  } = $props();

  const items = $derived<TabItem[]>(
    Object.keys(tierState.submissions)
      .sort()
      .map((name) => ({
        id: name,
        label: `${name} · ${tierState.submissions[name].length}`,
      }))
  );

  // Unset (or a list that just got deleted) falls back to the first tab.
  let selected = $state<string | undefined>();
</script>

{#if items.length > 0}
  <Card
    title={m.roulette_tierlist_all()}
    meta={admin ? m.roulette_tierlist_all_desc_admin() : m.roulette_tierlist_all_desc()}
  >
    <Tabs tabs={items} bind:value={selected} label={m.roulette_tierlist_all()}>
      {#snippet panel(item: TabItem)}
        {@const zones = buildZones(tierState, item.id)}
        <div class="rows">
          {#each TIERS as tier (tier)}
            <TierRow {tier}>
              {#each zones[tier] as zoneItem (zoneItem.id)}
                <TierTile
                  item={zoneItem}
                  onclick={zoneItem.media_type && zoneItem.tmdb_id
                    ? () =>
                        ondetails({ media_type: zoneItem.media_type!, tmdb_id: zoneItem.tmdb_id! })
                    : null}
                />
              {/each}
            </TierRow>
          {/each}
          {#if admin}
            <div class="actions">
              <Button
                variant="danger"
                size="md"
                onclick={() => client?.removeTierlist(item.id)}
              >
                {m.roulette_tierlist_delete({ name: item.id })}
              </Button>
            </div>
          {/if}
        </div>
      {/snippet}
    </Tabs>
  </Card>
{/if}

<style lang="sass">
.rows
  display: flex
  flex-direction: column
  gap: 6px
  padding-top: 10px

.actions
  display: flex
  justify-content: flex-end
</style>
