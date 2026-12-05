import type { ThemePalette } from "dssoca";
import { PHANTOM_ID, PHANTOM_PALETTE, PHANTOM_FONTS_HREF } from "./phantom-theme";
import { P_ID, P_PALETTE, P_FONTS_HREF, P_SWATCH } from "./p-theme";
import { KNIGHT_ID, KNIGHT_PALETTE, KNIGHT_FONTS_HREF } from "./knight-theme";
import { E33_ID, E33_PALETTE, E33_FONTS_HREF } from "./e33-theme";
import { HUNTER_ID, HUNTER_PALETTE, HUNTER_FONTS_HREF, HUNTER_SWATCH } from "./hunter-theme";
import { WOLF_ID, WOLF_PALETTE, WOLF_FONTS_HREF } from "./wolf-theme";
import { LEAGUE_ID, LEAGUE_PALETTE, LEAGUE_FONTS_HREF } from "./league-theme";
import { SNAKE_ID, SNAKE_PALETTE, SNAKE_FONTS_HREF } from "./snake-theme";
import { JJBA_ID, JJBA_PALETTE, JJBA_FONTS_HREF } from "./jjba-theme";
import { KILL_ID, KILL_PALETTE, KILL_FONTS_HREF } from "./kill-theme";
import { RADIO_ID, RADIO_PALETTE, RADIO_FONTS_HREF } from "./radio-theme";

// Site-only themes: palette + skin (structural CSS in src/sass/skin-<id>.sass,
// scoped to html[data-skin='<id>']). All dark-only. The theme store appends
// them after the dssoca presets, and the theme menu shimmers their rows.
export interface SiteTheme {
  id: string;
  label: string;
  palette: ThemePalette;
  fontsHref: string;
  /** Menu swatch; defaults to the palette accent. */
  swatch?: string;
}

export const SITE_THEMES = [
  { id: PHANTOM_ID, label: "Persona", palette: PHANTOM_PALETTE, fontsHref: PHANTOM_FONTS_HREF },
  { id: P_ID, label: "P", palette: P_PALETTE, fontsHref: P_FONTS_HREF, swatch: P_SWATCH },
  { id: KNIGHT_ID, label: "Knight", palette: KNIGHT_PALETTE, fontsHref: KNIGHT_FONTS_HREF },
  { id: E33_ID, label: "33", palette: E33_PALETTE, fontsHref: E33_FONTS_HREF },
  { id: HUNTER_ID, label: "Hunter", palette: HUNTER_PALETTE, fontsHref: HUNTER_FONTS_HREF, swatch: HUNTER_SWATCH },
  { id: WOLF_ID, label: "Wolf", palette: WOLF_PALETTE, fontsHref: WOLF_FONTS_HREF },
  { id: LEAGUE_ID, label: "League", palette: LEAGUE_PALETTE, fontsHref: LEAGUE_FONTS_HREF },
  { id: SNAKE_ID, label: "Snake", palette: SNAKE_PALETTE, fontsHref: SNAKE_FONTS_HREF },
  { id: JJBA_ID, label: "JJBA", palette: JJBA_PALETTE, fontsHref: JJBA_FONTS_HREF },
  { id: KILL_ID, label: "Kill", palette: KILL_PALETTE, fontsHref: KILL_FONTS_HREF },
  { id: RADIO_ID, label: "Radio", palette: RADIO_PALETTE, fontsHref: RADIO_FONTS_HREF },
] as const satisfies readonly SiteTheme[];

export type SiteThemeName = (typeof SITE_THEMES)[number]["id"];
