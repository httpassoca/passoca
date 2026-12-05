import type { ThemePalette } from "dssoca";
import { PHANTOM_ID, PHANTOM_PALETTE, PHANTOM_FONTS_HREF } from "./phantom-theme";
import { P_ID, P_PALETTE, P_FONTS_HREF } from "./p-theme";

// Site-only themes: palette + skin (structural CSS in src/sass/skin-<id>.sass,
// scoped to html[data-skin='<id>']). All dark-only. The theme store appends
// them after the dssoca presets, and the theme menu shimmers their rows.
export interface SiteTheme {
  id: string;
  label: string;
  palette: ThemePalette;
  fontsHref: string;
}

export const SITE_THEMES = [
  { id: PHANTOM_ID, label: "Persona", palette: PHANTOM_PALETTE, fontsHref: PHANTOM_FONTS_HREF },
  { id: P_ID, label: "P", palette: P_PALETTE, fontsHref: P_FONTS_HREF },
] as const satisfies readonly SiteTheme[];

export type SiteThemeName = (typeof SITE_THEMES)[number]["id"];
