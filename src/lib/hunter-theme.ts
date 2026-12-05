import type { ThemePalette } from "dssoca";

// "Hunter" — a site-only theme: a gothic night city under a moon that reddens
// as you read on, parchment lettering in an engraved serif, ledger panels with
// curled hairline rules, an amber glow on the chosen entry and spectral titles.
// Palette + skin, like the other site themes: the palette block is emitted
// next to the preset blocks (preset-themes.ts) and the structural CSS lives in
// src/sass/skin-hunter.sass (html[data-skin='hunter']).
export const HUNTER_ID = "hunter";

export const HUNTER_PALETTE: ThemePalette = {
  bg: "#0d0c0f",
  fg: "#d9d0bf",
  accent: "#d0ad72",
  black: "#050506",
  red: "#cf4b4f",
  green: "#93b08a",
  yellow: "#d9b86c",
  blue: "#8ea3d1",
  magenta: "#b996bd",
  cyan: "#8fd1bc",
  white: "#cdc4b3",
  brightBlack: "#8f877d",
  brightRed: "#e47a74",
  brightGreen: "#b0cba6",
  brightYellow: "#ecd293",
  brightBlue: "#b0c0e4",
  brightMagenta: "#d4b6d6",
  brightCyan: "#b2e6d4",
  brightWhite: "#f5eddd",
};

/** Menu swatch: dried blood rather than the gold accent. */
export const HUNTER_SWATCH = "#a3202a";

// Mirrored in the app.html boot script — keep the two in sync.
export const HUNTER_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Crimson+Pro:ital,wght@0,400..700;1,400..700&family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap";
