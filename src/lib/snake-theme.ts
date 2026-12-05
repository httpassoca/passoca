import type { ThemePalette } from "dssoca";

// "Snake" — a site-only theme after a 1984 field-ops handheld: a deep teal
// hologram over black, thin pale tactical type, a dot-matrix screen with
// scanlines, chamfered tabs and amber highlights. Palette + skin, like the
// other site themes: the palette block is emitted next to the preset blocks
// (preset-themes.ts) and the structural CSS lives in src/sass/skin-snake.sass
// (html[data-skin='snake']). The fixed HUD readouts are SnakeHud.svelte.
export const SNAKE_ID = "snake";

export const SNAKE_PALETTE: ThemePalette = {
  bg: "#08161b",
  fg: "#cfe4e8",
  accent: "#f2b13a",
  black: "#030b0e",
  red: "#ff6a45",
  green: "#8fd6a3",
  yellow: "#f2c95a",
  blue: "#6fb4d6",
  magenta: "#c89ad8",
  cyan: "#7fd6e6",
  white: "#bcd4d9",
  brightBlack: "#6f8d94",
  brightRed: "#ff9a7f",
  brightGreen: "#b1e8c0",
  brightYellow: "#ffe08a",
  brightBlue: "#9fd0ea",
  brightMagenta: "#ddc0ea",
  brightCyan: "#b9eef7",
  brightWhite: "#f3fbfc",
};

// Mirrored in the app.html boot script — keep the two in sync.
export const SNAKE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Barlow:ital,wght@0,300;0,400;0,500;0,600;1,400&family=Barlow+Condensed:wght@400;500;600&family=Saira+Stencil+One&family=Share+Tech+Mono&display=swap";
