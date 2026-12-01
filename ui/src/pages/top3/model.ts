// What a Top 3 Differentials poster is made of, and its starting content.
// The saved shape is the same as the previous page, so drafts made there open here.

export type StatType = "points" | "goals" | "assists" | "clean" | "target" | "shield" | "fire" | "trend" | "spark";
export type Stat = { type: StatType; label: string; value: string };

export type Player = {
  rank: number;
  name: string;
  club: string;
  photo: string;
  /** The photo as uploaded, kept so a background cut-out can be undone. */
  photoOriginal: string;
  crest: string;
  crestText: string;
  ownership: string;
  price: string;
  reasonTitle: string;
  reason: string;
  stats: Stat[];
};

export type PaletteId = "champions" | "emerald" | "royal" | "crimson";

export type Top3State = {
  league: string;
  gameweek: number;
  title: string;
  subtitle: string;
  palette: PaletteId;
  logo: string;
  players: Player[];
};

export const PALETTES: Record<PaletteId, { label: string; accent: string; accent2: string; rgb: string; swatch: string }> = {
  champions: { label: "Champions", accent: "#d8ad4c", accent2: "#f2d98f", rgb: "216,173,76", swatch: "linear-gradient(135deg,#071c37,#d8ad4c)" },
  emerald: { label: "Emerald", accent: "#37dc91", accent2: "#b8ffe0", rgb: "55,220,145", swatch: "linear-gradient(135deg,#06261e,#37dc91)" },
  royal: { label: "Royal", accent: "#9278ff", accent2: "#dcd3ff", rgb: "146,120,255", swatch: "linear-gradient(135deg,#17113b,#9278ff)" },
  crimson: { label: "Crimson", accent: "#ff5e73", accent2: "#ffd0d7", rgb: "255,94,115", swatch: "linear-gradient(135deg,#310b16,#ff5e73)" }
};

export const STAT_CHOICES: Record<number, Array<{ type: StatType; label: string }>> = {
  1: [{ type: "goals", label: "Goals" }, { type: "assists", label: "Assists" }],
  2: [{ type: "assists", label: "Assists" }, { type: "clean", label: "Clean sheet" }],
  3: [{ type: "target", label: "Target" }, { type: "shield", label: "Shield" }, { type: "fire", label: "Flame" }, { type: "trend", label: "Trend" }, { type: "spark", label: "Spark" }]
};

export const REASON_LIMIT = 200;

// Pages live in /app/, so shared pictures sit one level up.
export const ASSETS = "../assets/";

const initials = (club: string) => club.split(/\s+/).map(word => word[0] ?? "").join("").slice(0, 3).toUpperCase();

function player(rank: number, name: string, club: string, file: string, ownership: string, price: string, reason: string, stats: Stat[]): Player {
  const photo = `${ASSETS}players/${file}.png`;
  return { rank, name, club, photo, photoOriginal: photo, crest: "", crestText: initials(club), ownership, price, reasonTitle: "The differential case", reason, stats };
}

export const DEFAULT_STATE: Top3State = {
  league: "FPL Champions League",
  gameweek: 3,
  title: "Top 3 Differentials",
  subtitle: "Three low-owned picks to consider for the next gameweek",
  palette: "champions",
  logo: `${ASSETS}brand/league-logo.jpg`,
  players: [
    player(1, "Mbeumo", "Manchester United", "Mbeumo", "8.3%", "£8.0m",
      "A direct, high-upside attacker with strong involvement around the box. His upcoming fixture offers the perfect window for managers looking to move ahead of the crowd.",
      [{ type: "points", label: "Points", value: "14" }, { type: "goals", label: "Goals", value: "2" }, { type: "assists", label: "Assists", value: "1" }, { type: "target", label: "DEFCON", value: "14" }]),
    player(2, "Tzolis", "Brighton", "Tzolis", "4.3%", "£6.5m",
      "He combines creativity with a real goal threat and is still overlooked by most managers. A smart route into an attack with improving fixtures.",
      [{ type: "points", label: "Points", value: "8" }, { type: "goals", label: "Goals", value: "1" }, { type: "clean", label: "Clean sheet", value: "1" }, { type: "trend", label: "Key passes", value: "4" }]),
    player(3, "Calafiori", "Arsenal", "Calafiori", "3.7%", "£5.6m",
      "Offers several routes to points: clean sheets, attacking returns and defensive contribution. His ownership keeps the upside genuinely differential.",
      [{ type: "points", label: "Points", value: "9" }, { type: "goals", label: "Goals", value: "1" }, { type: "clean", label: "Clean sheet", value: "1" }, { type: "shield", label: "DEFCON", value: "11" }])
  ]
};

export const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const text = (value: unknown, fallback: string) => (typeof value === "string" ? value : fallback);

/** Turns anything read from the browser (old drafts, imported files) into a complete, safe state. */
export function normalizeState(raw: unknown): Top3State {
  const base = clone(DEFAULT_STATE);
  if (!raw || typeof raw !== "object") return base;
  const source = raw as Partial<Top3State> & Record<string, unknown>;
  const gameweek = Number(source.gameweek);
  const palette = typeof source.palette === "string" && source.palette in PALETTES ? (source.palette as PaletteId) : base.palette;
  const players = base.players.map((fallback, index) => {
    const saved = (Array.isArray(source.players) ? source.players[index] : undefined) as Partial<Player> | undefined;
    if (!saved || typeof saved !== "object") return fallback;
    const stats = fallback.stats.map((stat, statIndex) => {
      const item = Array.isArray(saved.stats) ? saved.stats[statIndex] : undefined;
      if (!item || typeof item !== "object") return stat;
      const type = (item as Stat).type;
      return { type: type in STAT_ICON_NAMES ? type : stat.type, label: text((item as Stat).label, stat.label), value: String((item as Stat).value ?? stat.value) };
    });
    const photo = text(saved.photo, fallback.photo);
    return {
      rank: index + 1,
      name: text(saved.name, fallback.name), club: text(saved.club, fallback.club),
      photo, photoOriginal: text(saved.photoOriginal, photo),
      crest: text(saved.crest, ""), crestText: text(saved.crestText, fallback.crestText),
      ownership: text(saved.ownership, fallback.ownership), price: text(saved.price, fallback.price),
      reasonTitle: text(saved.reasonTitle, fallback.reasonTitle), reason: text(saved.reason, fallback.reason).slice(0, REASON_LIMIT),
      stats
    };
  });
  return {
    league: text(source.league, base.league),
    gameweek: Number.isFinite(gameweek) && gameweek >= 1 ? Math.min(99, Math.round(gameweek)) : base.gameweek,
    title: text(source.title, base.title), subtitle: text(source.subtitle, base.subtitle),
    palette, logo: text(source.logo, base.logo), players
  };
}

export const STAT_ICON_NAMES: Record<StatType, true> = { points: true, goals: true, assists: true, clean: true, target: true, shield: true, fire: true, trend: true, spark: true };
