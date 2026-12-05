import type { ThemePalette } from "dssoca";

// "P" — a site-only theme: blue-black night, antique gold, parchment text,
// belle-époque ornament. Palette + skin, like phantom-theme.ts: the palette
// block is emitted next to the preset blocks (preset-themes.ts) and the
// structural CSS lives in src/sass/skin-p.sass (html[data-skin='p']).
export const P_ID = "p";

export const P_PALETTE: ThemePalette = {
  bg: "#12161a",
  fg: "#d4ccc4",
  accent: "#c2a56a",
  black: "#0d0f12",
  red: "#e0605c",
  green: "#8fb58a",
  yellow: "#d8bd7a",
  blue: "#7fa8c9",
  magenta: "#c79ab8",
  cyan: "#7fbdb8",
  white: "#d4ccc4",
  brightBlack: "#8d989e",
  brightRed: "#ee8a84",
  brightGreen: "#a9cba4",
  brightYellow: "#e8d39c",
  brightBlue: "#a2c3dd",
  brightMagenta: "#dab6ce",
  brightCyan: "#a0d3ce",
  brightWhite: "#ffffff",
};

// Mirrored in the app.html boot script — keep the two in sync.
export const P_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Cinzel+Decorative:wght@400;700&family=Literata:ital,opsz,wght@0,7..72,400..700;1,7..72,400..700&display=swap";
