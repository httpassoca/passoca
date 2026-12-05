import type { ThemePalette } from "dssoca";

// "Phantom" — a site-only theme: black / white / one flat red, comic-poster
// shapes. Unlike the dssoca presets it is palette + *skin*: the palette block
// below is emitted next to the preset blocks (preset-themes.ts), and the
// structural CSS lives in src/sass/skin-phantom.sass, scoped to
// html[data-skin='phantom'] (set by the theme store / app.html boot script).
export const PHANTOM_ID = "phantom";

export const PHANTOM_PALETTE: ThemePalette = {
  bg: "#0b0b0b",
  fg: "#f4f4f4",
  accent: "#ff2a2a",
  black: "#000000",
  red: "#ff7a66",
  green: "#63d471",
  yellow: "#ffd23f",
  blue: "#62aaff",
  magenta: "#ff6fae",
  cyan: "#55d6d0",
  white: "#e6e6e6",
  brightBlack: "#949494",
  brightRed: "#ff9c8c",
  brightGreen: "#8be596",
  brightYellow: "#ffe27a",
  brightBlue: "#8fc3ff",
  brightMagenta: "#ff9cc8",
  brightCyan: "#84e6e1",
  brightWhite: "#ffffff",
};

// Display faces for the skin — loaded only while it is active (the boot script
// in app.html mirrors this URL; keep the two in sync).
export const PHANTOM_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,400..800;1,400..800&family=Archivo+Black&family=DM+Serif+Display:ital@0;1&display=swap";
