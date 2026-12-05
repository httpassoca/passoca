import type { ThemePalette } from "dssoca";

// "Wolf" — a site-only theme: a night of ink and falling ash, a weathered
// menu board with brass fittings, persimmon dry-brush strokes marking what is
// chosen, a vermilion seal and a thin posture bar. Palette + skin, like the
// other site themes: the palette block is emitted next to the preset blocks
// (preset-themes.ts) and the structural CSS lives in src/sass/skin-wolf.sass
// (html[data-skin='wolf']).
export const WOLF_ID = "wolf";

export const WOLF_PALETTE: ThemePalette = {
  bg: "#0f1012",
  fg: "#ddd6c6",
  accent: "#e2772f",
  black: "#070708",
  red: "#d8433a",
  green: "#9db493",
  yellow: "#c8a55e",
  blue: "#8ea4b8",
  magenta: "#b49ab8",
  cyan: "#93b5b5",
  white: "#cfc8b8",
  brightBlack: "#8d877c",
  brightRed: "#ee6a5e",
  brightGreen: "#bccdb2",
  brightYellow: "#e0c584",
  brightBlue: "#b3c3d2",
  brightMagenta: "#cdb9d0",
  brightCyan: "#b4cfcf",
  brightWhite: "#f4efe4",
};

// Mirrored in the app.html boot script — keep the two in sync.
export const WOLF_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@400;500;600;700;800&family=Shippori+Mincho+B1:wght@600;800&display=swap";
