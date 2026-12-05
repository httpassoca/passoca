import { PRESET_THEMES, presetPalette, paletteSlotVar, PALETTE_SLOTS } from "dssoca";
import type { ThemePalette } from "dssoca";
import { SITE_THEMES } from "./site-themes";

// Per-preset --ss-* override blocks, keyed on html[data-palette] (set by the
// app.html boot script / theme store). [data-palette][data-theme] (0,2,0)
// out-specifies tokens.css's `:root, [data-theme=…]` (0,1,0), so source order
// vs the bundle is irrelevant. Injected into <head> server-side via the
// %presets.css% placeholder in app.html (hooks.server.ts) so SSR HTML paints
// the right palette with zero JS.
const block = (sel: string, t: ThemePalette) =>
  `${sel}{${PALETTE_SLOTS.map((s) => `${paletteSlotVar(s)}:${t[s]}`).join(";")}}`;

// The dssoca presets this site offers (the rest of PRESET_THEMES is unused).
const OFFERED: readonly string[] = ["dracula", "tokyo-night"];
export const SITE_PRESETS = PRESET_THEMES.filter((p) => OFFERED.includes(p.name));

const presetCss = SITE_PRESETS.map((p) => {
  const pal = presetPalette(p.name); // single-mode presets mirror into both
  return (
    block(`[data-palette='${p.name}'][data-theme='dark']`, pal.dark) +
    block(`[data-palette='${p.name}'][data-theme='light']`, pal.light)
  );
}).join("\n");

// Site-only themes ride the same mechanism (dark-only, so one block each).
const siteCss = SITE_THEMES.map((t) =>
  block(`[data-palette='${t.id}'][data-theme='dark']`, t.palette)
).join("\n");

export const presetStyleTag = `<style>${presetCss}\n${siteCss}</style>`;
