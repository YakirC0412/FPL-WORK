import { FitText } from "../../index";
import type { Player, StatType, Top3State } from "./model";
import { PALETTES } from "./model";
import "./top3-poster.css";

// Poster glyphs, drawn on a 24 px grid like the interface icons. "c" entries are circles.
const GLYPHS: Record<StatType, Array<string | { c: [number, number, number] }>> = {
  points: ["m12 2 3 6.1 6.7 1-4.9 4.7 1.2 6.7-6-3.2-6 3.2 1.2-6.7-4.9-4.7 6.7-1z"],
  goals: [{ c: [12, 12, 9] }, "m12 7 3 2.2-1.1 3.5h-3.8L9 9.2zM3.6 9l4 1m12.8-1-4 1M7 19l2-3m8 3-2-3"],
  assists: ["M4 12h12m-4-4 4 4-4 4", { c: [19, 12, 2] }],
  clean: ["M12 3 4.5 6v5c0 4.8 3.2 8.1 7.5 10 4.3-1.9 7.5-5.2 7.5-10V6z", "m8.5 12 2.2 2.2 4.8-5"],
  target: [{ c: [12, 12, 8] }, { c: [12, 12, 3] }, "M12 2v3m0 14v3M2 12h3m14 0h3"],
  shield: ["M12 3 4.5 6v5c0 4.8 3.2 8.1 7.5 10 4.3-1.9 7.5-5.2 7.5-10V6z"],
  fire: ["M12 22c4 0 7-2.8 7-7 0-3-1.8-5.7-5.2-8.8.1 2.4-1.2 4-2.8 4.8.2-3.6-1.6-6-3.1-7.5.2 4-3 6.2-3 11.5 0 4.2 3.1 7 7.1 7z"],
  trend: ["m3 17 6-6 4 4 7-8", "M15 7h5v5"],
  spark: ["m12 2 1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5z", "m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7z"]
};

function Glyph({ type }: { type: StatType }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {(GLYPHS[type] ?? GLYPHS.spark).map((part, index) =>
        typeof part === "string" ? <path key={index} d={part} /> : <circle key={index} cx={part.c[0]} cy={part.c[1]} r={part.c[2]} />)}
    </svg>
  );
}

const hasHebrew = (value: string) => /[֐-׿]/.test(value);
const reasonSize = (reason: string) => (reason.length > 165 ? "compact" : reason.length > 110 ? "medium" : "");

function Card({ player, index, onNameFit }: { player: Player; index: number; onNameFit: (index: number, truncated: boolean) => void }) {
  const rtl = hasHebrew(`${player.reasonTitle} ${player.reason}`);
  return (
    <section className="player-card">
      <div className="hero">
        <div className="rank">{index + 1}</div>
        {player.photo && <img className="player-photo" src={player.photo} alt="" />}
        <div className="quick-info">
          {player.crest ? <img className="crest" src={player.crest} alt="" /> : <div className="crest">{player.crestText || player.club.slice(0, 3)}</div>}
          <div className="mini-stat"><b>{player.ownership}</b><span>Ownership</span></div>
          <div className="mini-stat"><b>{player.price}</b><span>Price</span></div>
        </div>
        <div className="identity">
          <h2><FitText text={player.name} max={22} min={14} lines={2} onTruncate={truncated => onNameFit(index, truncated)} /></h2>
          <p>{player.club}</p>
        </div>
      </div>
      <div className={`reason ${rtl ? "rtl" : ""}`} dir={rtl ? "rtl" : "ltr"}>
        <div className="reason-label">{rtl ? "למה לבחור בו" : "Why this pick"}</div>
        <h3>{player.reasonTitle}</h3>
        <p className={`reason-text ${reasonSize(player.reason)}`} dir="auto">{player.reason}</p>
      </div>
      <div className="last-game">
        <div className="last-head">Last gameweek</div>
        <div className="stats">
          {player.stats.map((stat, i) => <div className="stat" key={i}><Glyph type={stat.type} /><b>{stat.value}</b><span>{stat.label}</span></div>)}
        </div>
      </div>
    </section>
  );
}

type Props = { state: Top3State; onNameFit: (index: number, truncated: boolean) => void };

/** The 1080 x 1350 poster. Everything on it comes from `state`; nothing here is interactive. */
export function Top3Poster({ state, onNameFit }: Props) {
  const palette = PALETTES[state.palette] ?? PALETTES.champions;
  const vars = { "--accent": palette.accent, "--accent2": palette.accent2, "--accent-rgb": palette.rgb } as React.CSSProperties;
  const [before, digit, after] = splitFirstThree(state.title);
  return (
    <article className="t3" style={vars} aria-label="Top 3 differentials graphic">
      <div className="stadium-lights" />
      <header className="poster-header">
        <img className="poster-logo" src={state.logo} alt="" />
        <div className="header-copy">
          <div className="kicker">{state.league}</div>
          <h1 className="poster-title display">{before}{digit && <em>{digit}</em>}{after}</h1>
          <div className="poster-subtitle">{state.subtitle}</div>
        </div>
        <div className="gw-round"><b>GW{state.gameweek}</b></div>
      </header>
      <div className="cards">{state.players.map((player, index) => <Card key={index} player={player} index={index} onNameFit={onNameFit} />)}</div>
      <footer className="poster-footer">
        <span>{state.league}</span><strong>Different choices. Bigger upside.</strong><span>GW {state.gameweek}</span>
      </footer>
    </article>
  );
}

/** The first "3" in the title is drawn in the accent colour, as before. */
function splitFirstThree(title: string): [string, string, string] {
  const at = title.indexOf("3");
  return at < 0 ? [title, "", ""] : [title.slice(0, at), "3", title.slice(at + 1)];
}
