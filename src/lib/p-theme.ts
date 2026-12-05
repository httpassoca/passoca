import type { ThemePalette } from "dssoca";

// "P" — a site-only theme: charcoal workshop dark, off-white Garamond, blood
// red for whatever is chosen, antique-gold hairlines for ornament. Palette +
// skin, like the other site themes: the palette block is emitted next to the
// preset blocks (preset-themes.ts) and the structural CSS lives in
// src/sass/skin-p.sass (html[data-skin='p']).
export const P_ID = "p";

export const P_PALETTE: ThemePalette = {
  bg: "#141516",
  fg: "#d6d3cd",
  // The accent is the selection red; the gold lives in the yellow slot and is
  // used by the skin for hairline ornament.
  accent: "#e5484d",
  black: "#0b0c0d",
  red: "#f07a6e",
  green: "#8fb58a",
  yellow: "#c2a56a",
  blue: "#7fa8c9",
  magenta: "#c79ab8",
  cyan: "#7fbdb8",
  white: "#d6d3cd",
  brightBlack: "#8f9296",
  brightRed: "#f59d93",
  brightGreen: "#a9cba4",
  brightYellow: "#d8bd7a",
  brightBlue: "#a2c3dd",
  brightMagenta: "#dab6ce",
  brightCyan: "#a0d3ce",
  brightWhite: "#ffffff",
};

// Menu swatch / favicon colour: the gold, so P doesn't read as a second red
// theme next to Persona.
export const P_SWATCH = "#c2a56a";

// Mirrored in the app.html boot script — keep the two in sync.
export const P_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Cinzel+Decorative:wght@400;700&family=EB+Garamond:ital,wght@0,400..700;1,400..700&display=swap";
