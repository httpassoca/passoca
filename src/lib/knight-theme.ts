import type { ThemePalette } from "dssoca";

// "Knight" — a site-only theme: a dim cavern, pale glowing lettering, a cold
// periwinkle accent, scrollwork ornament. Palette + skin, like the other site
// themes: the palette block is emitted next to the preset blocks
// (preset-themes.ts) and the structural CSS lives in src/sass/skin-knight.sass
// (html[data-skin='knight']).
export const KNIGHT_ID = "knight";

export const KNIGHT_PALETTE: ThemePalette = {
  bg: "#0b0d12",
  fg: "#e2e5ee",
  accent: "#a9b8ff",
  black: "#040508",
  red: "#f08a7a",
  green: "#9fd0b0",
  yellow: "#e6d29a",
  blue: "#8fb0f0",
  magenta: "#d2a6e6",
  cyan: "#9fd6e6",
  white: "#d8dbe6",
  brightBlack: "#8c92a3",
  brightRed: "#f7aca0",
  brightGreen: "#bce3c8",
  brightYellow: "#f1e2b8",
  brightBlue: "#b4caf7",
  brightMagenta: "#e3c4f1",
  brightCyan: "#bfe6f1",
  brightWhite: "#ffffff",
};

// Mirrored in the app.html boot script — keep the two in sync.
export const KNIGHT_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Cinzel:wght@400..700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&display=swap";
