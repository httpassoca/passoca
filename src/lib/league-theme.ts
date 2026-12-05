import type { ThemePalette } from "dssoca";

// "League" — a site-only theme after a fantasy MOBA client: deep navy,
// bevelled gold frames with cut corners, teal arcane glow on the things you
// act on, inscriptional capitals — plus crimson blades and a steel throwing
// star drawn for it. Palette + skin, like the other site themes: the palette
// block is emitted next to the preset blocks (preset-themes.ts) and the
// structural CSS lives in src/sass/skin-league.sass (html[data-skin='league']).
export const LEAGUE_ID = "league";

export const LEAGUE_PALETTE: ThemePalette = {
  bg: "#06101c",
  fg: "#cdc5b0",
  accent: "#c8aa6e",
  black: "#010a13",
  red: "#d13639",
  green: "#4fbf86",
  yellow: "#e4c26b",
  blue: "#1d9fc4",
  magenta: "#b569c4",
  cyan: "#0ac8b9",
  white: "#a09b8c",
  brightBlack: "#8b8778",
  brightRed: "#ef6a6a",
  brightGreen: "#7fd9a8",
  brightYellow: "#f2d994",
  brightBlue: "#6cc6e6",
  brightMagenta: "#d49ade",
  brightCyan: "#67e6db",
  brightWhite: "#f0e6d2",
};

// Mirrored in the app.html boot script — keep the two in sync.
export const LEAGUE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Marcellus+SC&family=Source+Sans+3:ital,wght@0,400..700;1,400..700&display=swap";
