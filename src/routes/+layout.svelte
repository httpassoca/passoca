<script lang="ts">
  import { page } from "$app/stores";
  import { BottomNav, ShortcutsHelp, registerIcon } from "dssoca";
  import type { IconName } from "dssoca";
  import Header from "$lib/components/Header.svelte";
  import PageTransition from "$lib/components/PageTransition.svelte";
  import SearchPalette from "$lib/components/SearchPalette.svelte";
  import HunterHud from "$lib/components/HunterHud.svelte";
  import { viewportWidth } from "$lib/stores/window.store";
  import { openSearch } from "$lib/stores/search.store";
  import { localizeHref } from "$lib/paraglide/runtime";
  import { m } from "$lib/paraglide/messages";
  import { onMount } from "svelte";
  import "dssoca/tokens.css";
  import "../app.css";
  import "../sass/global.sass";
  import "../sass/skin-phantom.sass";
  import "../sass/skin-p.sass";
  import "../sass/skin-knight.sass";
  import "../sass/skin-33.sass";
  import "../sass/skin-hunter.sass";
  import "../sass/skin-wolf.sass";
  import "../sass/skin-league.sass";
  import "../sass/skin-snake.sass";
  import SnakeHud from "$lib/components/SnakeHud.svelte";
  import "../sass/skin-jjba.sass";
  import "../sass/skin-kill.sass";
  import "../sass/skin-radio.sass";

  // dssoca has no search builtin (DS icon set); register the glyph once
  registerIcon("search", '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>');

  onMount(() => {
    viewportWidth.set(window.innerWidth);
  });

  $: isMobile = typeof $viewportWidth === "number" && $viewportWidth < 768;

  $: navItems = [
    { id: "home", label: m.nav_home(), icon: "home" as const, href: localizeHref("/") },
    { id: "career", label: m.nav_career(), icon: "briefcase" as const, href: localizeHref("/career") },
    { id: "projects", label: m.nav_projects(), icon: "folder" as const, href: localizeHref("/projects") },
    { id: "blog", label: m.nav_blog(), icon: "note" as const, href: localizeHref("/blog") },
    { id: "search", label: m.nav_search(), icon: "search" as IconName },
  ];
  $: pathname = $page.url.pathname;
  // Skins (structural theme layers) restyle page content; routes whose
  // layouts must stay untouched keep the palette only.
  $: skinPlain = pathname.includes("/roulette");
  $: activeNav =
    pathname === "/" || pathname === "" ? "home"
    : pathname.startsWith("/career") ? "career"
    : pathname.startsWith("/projects") ? "projects"
    : pathname.startsWith("/blog") ? "blog"
    : undefined;
</script>

<svelte:window bind:innerWidth={$viewportWidth} />

<svelte:head>
  {#if !$page.url.pathname.includes("blog/")}
    <title>Passoca</title>
    <meta name="title" content="Rafael Passoca | Frontend Engineer" />
    <meta
      name="description"
      content="Currently developing apps with Typescript"
    />
    <meta name="og:url" content="https://passoca.dev/" />
    <meta name="og:title" content="Rafael Passoca | Frontend Engineer" />
    <meta name="twitter:url" content="https://passoca.dev/" />
    <meta name="twitter:title" content="Rafael Passoca | Frontend Engineer" />
    <meta
      name="twitter:description"
      content="Currently developing apps with Typescript"
    />
  {/if}
</svelte:head>

{#if !$page.url.pathname.includes("notion/")}
  <main id="main" class="content pb-24 md:pb-0">
    <Header />
    <PageTransition key={$page.url.pathname}>
      <div class="skin-page" data-skin-plain={skinPlain ? "" : undefined}>
        <slot />
      </div>
    </PageTransition>
    {#if isMobile}
      <BottomNav
        items={navItems}
        active={activeNav}
        ariaLabel="Mobile navigation"
        onSelect={(id) => {
          // onSelect also fires for href tabs — only act on the search one
          if (id === "search") openSearch();
        }}
      />
    {/if}
    <SnakeHud />
    <SearchPalette />
    <HunterHud />
    <ShortcutsHelp title={m.shortcuts_title()} />
  </main>
{:else}
  <slot />
{/if}
