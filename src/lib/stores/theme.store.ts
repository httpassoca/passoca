import { writable, derived } from "svelte/store";
import { browser } from "$app/environment";
import type { PresetName } from "dssoca";
import { SITE_PRESETS } from "$lib/preset-themes";
import { SITE_THEMES, type SiteTheme, type SiteThemeName } from "$lib/site-themes";

export type ThemeMode = "dark" | "light";
export type ThemeId = ThemeMode | PresetName | SiteThemeName;

export interface ThemeEntry {
  id: ThemeId;
  label: string;
  /** -> html[data-theme] */
  mode: ThemeMode;
  /** -> html[data-palette]; null = dssoca default green */
  palette: PresetName | SiteThemeName | null;
  /** -> html[data-skin]; structural CSS layer (src/sass/skin-*.sass) */
  skin?: string;
  /** Extra font stylesheet, injected only while the theme is active */
  fontsHref?: string;
  /** Menu swatch (preset accent) */
  swatch: string;
  /** <meta name="theme-color"> (page background) */
  themeColor: string;
  favicon: string;
}

// Only dark/light logo files exist for the plain modes and presets — presets
// reuse the logo matching their mode. Site themes ship their own.
const favicon = (name: string) => `/favicons/${name}-logo.svg`;

// The boot script in src/app.html mirrors these ids/modes (inline scripts
// can't import) — keep the two in sync.
export const THEMES: ThemeEntry[] = [
  { id: "dark", label: "Dark", mode: "dark", palette: null, swatch: "#66ef73", themeColor: "#100f10", favicon: favicon("dark") },
  { id: "light", label: "Light", mode: "light", palette: null, swatch: "#2b7c34", themeColor: "#ebf2eb", favicon: favicon("light") },
  ...SITE_PRESETS.map((p): ThemeEntry => {
    const mode: ThemeMode = p.dark ? "dark" : "light";
    return {
      id: p.name,
      label: p.label,
      mode,
      palette: p.name,
      swatch: p.accent,
      themeColor: (p.dark ?? p.light)!.bg,
      favicon: favicon(mode),
    };
  }),
  // Keep the site themes last: Header.svelte shimmers the trailing
  // SITE_THEMES.length rows of the theme menu.
  ...SITE_THEMES.map(
    (t): ThemeEntry => ({
      id: t.id,
      label: t.label,
      mode: "dark",
      palette: t.id,
      skin: t.id,
      fontsHref: t.fontsHref,
      swatch: (t as SiteTheme).swatch ?? t.palette.accent,
      themeColor: t.palette.bg,
      favicon: favicon(t.id),
    })
  ),
];

const isThemeId = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v);
// Stored ids that no longer exist (e.g. the removed coffee / gruvbox / nord /
// solarized presets) fail validation and fall back to dark.
const stored = browser ? localStorage.getItem("theme") : null;

export const theme = writable<ThemeId>(isThemeId(stored) ? stored : "dark");

export const themeEntry = derived(theme, ($t) => THEMES.find((e) => e.id === $t) ?? THEMES[0]);
export const isDarkTheme = derived(themeEntry, ($e) => $e.mode === "dark");

theme.subscribe((id) => {
  if (!browser) return;
  const e = THEMES.find((t) => t.id === id) ?? THEMES[0];
  const el = document.documentElement;
  el.dataset.theme = e.mode;
  if (e.palette) el.dataset.palette = e.palette;
  else delete el.dataset.palette;
  if (e.skin) el.dataset.skin = e.skin;
  else delete el.dataset.skin;
  if (e.fontsHref && e.skin && !document.getElementById(`skin-fonts-${e.skin}`)) {
    const link = document.createElement("link");
    link.id = `skin-fonts-${e.skin}`;
    link.rel = "stylesheet";
    link.href = e.fontsHref;
    document.head.appendChild(link);
  }
  localStorage.setItem("theme", e.id);
  // The favicon link lives in app.html — managed imperatively (svelte:head
  // attribute hydration is unreliable for it).
  document.querySelector<HTMLLinkElement>("link[rel=icon]")?.setAttribute("href", e.favicon);
});
