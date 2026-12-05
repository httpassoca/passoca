import type { ThemePalette } from "dssoca";

// "JJBA" — a site-only theme: a violet-charcoal portal page with faint column
// rules, clashing magenta / teal / acid-yellow colour blocks, harlequin
// diamond bands, star bullets, screentone and speed lines, and abstract
// "menacing" glyph shapes drifting up the margins. Palette + skin, like the
// other site themes: the palette block is emitted next to the preset blocks
// (preset-themes.ts) and the structural CSS lives in src/sass/skin-jjba.sass
// (html[data-skin='jjba']).
export const JJBA_ID = "jjba";

export const JJBA_PALETTE: ThemePalette = {
  bg: "#15121c",
  fg: "#ece6f2",
  // Magenta is the "chosen" colour; teal (cyan slot) is its clashing partner
  // and acid yellow (yellow slot) the third block colour.
  accent: "#ff3d9a",
  black: "#0b0910",
  red: "#ff6b5e",
  green: "#a6e35f",
  yellow: "#f2e24a",
  blue: "#7d86ff",
  magenta: "#b56bff",
  cyan: "#2ec9b8",
  white: "#ddd6e6",
  brightBlack: "#9d93ab",
  brightRed: "#ff958b",
  brightGreen: "#c2ef8c",
  brightYellow: "#f7ec88",
  brightBlue: "#a5abff",
  brightMagenta: "#cf9cff",
  brightCyan: "#6fe0d3",
  brightWhite: "#ffffff",
};

// Mirrored in the app.html boot script — keep the two in sync.
export const JJBA_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Jacques+Francois&family=Josefin+Slab:wght@400..700&family=Zen+Kaku+Gothic+New:wght@400;700&display=swap";
