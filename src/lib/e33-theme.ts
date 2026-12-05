import type { ThemePalette } from "dssoca";

// "33" — a site-only theme: black canvas, champagne-gold inscriptional
// lettering, bronze-framed panels, deco arches and a drift of red petals. Palette + skin, like the other site themes: the palette block is
// emitted next to the preset blocks (preset-themes.ts) and the structural CSS
// lives in src/sass/skin-33.sass (html[data-skin='33']).
export const E33_ID = "33";

export const E33_PALETTE: ThemePalette = {
  bg: "#080808",
  fg: "#efe9df",
  accent: "#eccfa3",
  black: "#000000",
  red: "#e2545c",
  green: "#9fc49a",
  yellow: "#e6c56e",
  blue: "#8fb3d9",
  magenta: "#c79ac4",
  cyan: "#86c9c0",
  white: "#ddd6c8",
  brightBlack: "#9a938a",
  brightRed: "#f29a91",
  brightGreen: "#badbb5",
  brightYellow: "#f0d993",
  brightBlue: "#b0cdea",
  brightMagenta: "#dcbbda",
  brightCyan: "#a9ddd6",
  brightWhite: "#ffffff",
};

// Mirrored in the app.html boot script — keep the two in sync.
export const E33_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Cinzel:wght@400..700&family=EB+Garamond:ital,wght@0,400..700;1,400..700&display=swap";
