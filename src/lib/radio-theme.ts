import type { ThemePalette } from "dssoca";

// "Radio" — a site-only theme after a band's public-library site and two of
// its record eras: a black ground with wax-drip spectrum colour and stacked,
// staggered spectrum lettering (one era), over a cold jagged range of icy
// peaks under a red sky, scratched pen marks and typed captions (the other).
// Palette + skin, like the other site themes: the palette block is emitted
// next to the preset blocks (preset-themes.ts) and the structural CSS lives
// in src/sass/skin-radio.sass (html[data-skin='radio']).
export const RADIO_ID = "radio";

export const RADIO_PALETTE: ThemePalette = {
  bg: "#08090b",
  fg: "#e4e9ee",
  accent: "#f6cf3a",
  black: "#000000",
  red: "#e5432f",
  green: "#4cbf5c",
  yellow: "#f6cf3a",
  blue: "#4a8fd8",
  magenta: "#d95a9b",
  cyan: "#93d3ea",
  white: "#cdd5dc",
  brightBlack: "#8b949c",
  brightRed: "#ff7d52",
  brightGreen: "#8bdc80",
  brightYellow: "#ffe27c",
  brightBlue: "#8cbbee",
  brightMagenta: "#ec95c2",
  brightCyan: "#c4ebf7",
  brightWhite: "#ffffff",
};

// Mirrored in the app.html boot script — keep the two in sync.
export const RADIO_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Jost:wght@400..700&family=Lusitana:wght@400;700&family=Crimson+Pro:ital,wght@0,400..700;1,400..700&family=Overpass+Mono:wght@400..700&family=Special+Elite&display=swap";
