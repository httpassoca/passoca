export type MediaType = "movie" | "tv";

/** TMDB metadata carried by an option and copied into history on spin. */
export type MediaRef = {
  media_type: MediaType | null;
  tmdb_id: number | null;
  original_title: string | null;
  media_year: string | null;
  poster_path: string | null;
  /** Optional: absent in snapshots from an API deployed before backdrops. */
  backdrop_path?: string | null;
};

/** Enough to open a details view for an option or history entry. */
export type MediaKey = { media_type: MediaType; tmdb_id: number };

/** What the client sends with option:add — the server re-fetches the rest. */
export type MediaPick = {
  media_type: MediaType;
  tmdb_id: number;
  lang: string;
};

/** A TMDB search result row from the API proxy. */
export type MediaSummary = {
  tmdb_id: number;
  media_type: MediaType;
  title: string;
  original_title: string;
  year: string | null;
  poster_path: string | null;
};

/** Full on-demand details from the API proxy. */
export type MediaDetailsData = MediaSummary & {
  overview: string;
  vote_average: number | null;
  runtime: number | null;
  seasons: number | null;
  episodes: number | null;
  genres: string[];
};

/** One Does the Dog Die topic with its community vote totals. */
export type MediaWarning = {
  topic_id: number;
  name: string;
  category: string;
  yes: number;
  no: number;
  comments: number;
};

/** Sexual-content warnings for a title, from the Does the Dog Die proxy. */
export type MediaWarningsData = {
  /** false when DDD has no entry for this title. */
  found: boolean;
  /** DDD page of the title. */
  url: string | null;
  /** Answered topics, most "yes" votes first. */
  topics: MediaWarning[];
};

/** A user's comment on a film, keyed like the tierlist (`movie:123`). */
export type MediaComment = {
  id: string;
  media_key: string;
  author: string;
  body: string;
  created_at: string;
  /** Last edit time; null if never edited. */
  edited_at: string | null;
};

/** Every film's comments, by media key, oldest first. */
export type CommentsByMedia = Record<string, MediaComment[]>;

/** One YTS release of a film. */
export type YtsTorrent = {
  quality: string;
  type: string;
  video_codec: string;
  size: string;
  seeds: number;
  peers: number;
};

/** YTS availability for a movie, from the API's YTS proxy. */
export type YtsAvailabilityData = {
  /** false when YTS has no release (or TMDB has no IMDb id). */
  found: boolean;
  /** YTS movie page. */
  url: string | null;
  torrents: YtsTorrent[];
};

export type Option = MediaRef & {
  id: string;
  author: string;
  color: string | null;
  text: string;
  created_at: string;
};

export type WheelState = {
  options: Option[];
  max_picks: number;
  winner_id: string | null;
  spin_turns: number | null;
  spun_at: string | null;
};

export type HistoryEntry = MediaRef & {
  id: string;
  title: string;
  author: string | null;
  drawn_at: string;
  created_at: string;
};

/** Admin form for registering a past roulette; `drawn_at: null` = unknown date. */
export type HistoryAddInput = {
  /** Empty with `media` set = let the server use the canonical TMDB title. */
  title: string;
  author: string | null;
  drawn_at: string | null;
  media: MediaPick | null;
};

export type Presence = { name: string; color: string | null };

/** Server acknowledgement of an identify attempt. */
export type Identity = {
  ok: boolean;
  name: string;
  admin: boolean;
  /** Sent when the server just issued (or accepted a typed) key for the name. */
  key?: string;
  /** Why an identify failed: name_taken, reserved_name, wrong_password, rate_limited. */
  reason?: string;
};

export type TierName = "S" | "A" | "B" | "C" | "D";

/** A rankable film, deduped from history (rewatches share a TMDB key). */
export type TierItem = {
  key: string;
  title: string;
  media_type: MediaType | null;
  tmdb_id: number | null;
  media_year: string | null;
  poster_path: string | null;
};

export type TierPlacement = { key: string; tier: TierName; position: number };

/** Server tierlist snapshot: items + aggregated general + everyone's lists. */
export type TierlistState = {
  items: TierItem[];
  general: Record<TierName, string[]>;
  submissions: Record<string, TierPlacement[]>;
};

/** One frame of the general-tierlist timeline: who changed it, into what. */
export type TierlistSnapshot = {
  id: string;
  author: string;
  general: Record<TierName, string[]>;
  created_at: string;
  hidden: boolean;
};

export const DEFAULT_TIERLIST: TierlistState = {
  items: [],
  general: { S: [], A: [], B: [], C: [], D: [] },
  submissions: {},
};

export const DEFAULT_WHEEL: WheelState = {
  options: [],
  max_picks: 1,
  winner_id: null,
  spin_turns: null,
  spun_at: null,
};
