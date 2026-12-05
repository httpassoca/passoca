import type { ThemePalette } from "dssoca";

// "Kill" — a site-only theme: ink black split by one diagonal katana cut,
// bone-white wanted posters, arterial red for every stroke that matters, and
// extended capitals for the labels. Palette + skin, like the other site
// themes: the palette block is emitted next to the preset blocks
// (preset-themes.ts) and the structural CSS lives in src/sass/skin-kill.sass
// (html[data-skin='kill']).
export const KILL_ID = "kill";

export const KILL_PALETTE: ThemePalette = {
  bg: "#0a0909",
  fg: "#e6e2dc",
  // Arterial red, lifted just enough to pass AA as text on the ink.
  accent: "#ec2a3a",
  black: "#000000",
  red: "#f04452",
  green: "#8fbf8a",
  yellow: "#e0b85a",
  // The other side of the split: a cold imperial blue.
  blue: "#7391d8",
  magenta: "#c98ab4",
  cyan: "#7fbfc0",
  white: "#dedad3",
  brightBlack: "#8a8580",
  brightRed: "#ff7a84",
  brightGreen: "#b0d8a8",
  brightYellow: "#f0d48a",
  brightBlue: "#a0b6ea",
  brightMagenta: "#e0b0cf",
  brightCyan: "#a6dcdc",
  // Poster paper.
  brightWhite: "#f6f3ec",
};

// Mirrored in the app.html boot script — keep the two in sync.
export const KILL_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;700&family=Barlow:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Michroma&family=Zilla+Slab:ital,wght@0,600;0,700;1,700&display=swap";
