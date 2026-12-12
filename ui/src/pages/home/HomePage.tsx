import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Banner, Button, Icon, IconButton, Progress, TextField } from "../../index";
import { friendlyError, readGuest, signInGoogle, signInGuest, signOut, watchGoogle, type Session } from "./auth";
import {
  checkFplUpdating, checkLeague, forgetLeague, friendlyLeagueError, parseLeagueId, readCalendar, readRecent, rememberLeague, toolUrl,
  type Calendar, type LeagueSummary
} from "./studio";
import "./home.css";

const HERO = "./assets/brand/studio-hero.webp";
const GOOGLE = "./assets/brand/google-g.svg";

const formatDeadline = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

type Status = { tone: "ready" | "waiting"; label: string; note?: string };

/** Data opens once the gameweek's deadline has passed (until then FPL shows no teams). */
function dataStatus(calendar: Calendar | null): Status {
  const current = calendar?.current;
  if (!current) return { tone: "waiting", label: "Checking…" };
  return new Date(current.deadline).getTime() <= Date.now()
    ? { tone: "ready", label: `GW${current.id} ready` }
    : { tone: "waiting", label: `Opens GW${current.id}`, note: `Teams appear after the deadline: ${formatDeadline(current.deadline)}` };
}

/** Summary needs FPL's own "finished" and "checked" flags; otherwise the editor offers the last final gameweek. */
function summaryStatus(calendar: Calendar | null): Status {
  if (!calendar) return { tone: "waiting", label: "Checking…" };
  const { current, lastFinal } = calendar;
  if (current && current.finished && current.dataChecked) return { tone: "ready", label: `GW${current.id} final` };
  return lastFinal
    ? { tone: "waiting", label: `GW${lastFinal.id} is the latest final`, note: current ? `GW${current.id} is still waiting for FPL to confirm the results. You can build the recap for GW${lastFinal.id}.` : undefined }
    : { tone: "waiting", label: "Not final yet", note: "FPL has not confirmed any gameweek yet." };
}

type StepState = "active" | "done" | "locked";

type StepProps = { number: number; title: string; state: StepState; summary?: ReactNode; action?: ReactNode; children: ReactNode };

/** One step of the path. Locked steps are blurred and cannot be reached; the active one slides open; a finished one folds into a summary line. */
function Step({ number, title, state, summary, action, children }: StepProps) {
  const item = useRef<HTMLLIElement>(null);
  const previous = useRef(state);
  useEffect(() => {
    if (state === "active" && previous.current === "locked") {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.setTimeout(() => item.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" }), 250);
    }
    previous.current = state;
  }, [state]);
  return (
    <li ref={item} className="hm__step" data-state={state} aria-disabled={state === "locked" || undefined}>
      <div className="hm__head">
        <span className="hm__num" aria-hidden="true">{state === "done" ? <Icon name="check" size={16} /> : number}</span>
        <div className="hm__title">
          <h2>{title}</h2>
          {state === "done" && summary && <p className="hm__summary">{summary}</p>}
        </div>
        {state === "done" && action}
      </div>
      <div className="hm__body" aria-hidden={state !== "active"} inert={state !== "active"}>
        <div className="hm__body-inner">{children}</div>
      </div>
    </li>
  );
}

export function HomePage() {
  const [session, setSession] = useState<Session | null>(readGuest);
  const [googleAvailable, setGoogleAvailable] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState("");
  const [guestName, setGuestName] = useState("");

  const [leagueInput, setLeagueInput] = useState(() => new URLSearchParams(location.search).get("league") ?? "");
  const [leagueError, setLeagueError] = useState("");
  const [checking, setChecking] = useState(false);
  const [league, setLeague] = useState<LeagueSummary | null>(null);
  const [recent, setRecent] = useState<LeagueSummary[]>(readRecent);
  const [calendar, setCalendar] = useState<Calendar | null>(null);
  const [calendarError, setCalendarError] = useState(false);
  const leagueField = useRef<HTMLInputElement>(null);

  // FPL pauses league data for 30 to 60 minutes after a gameweek starts. Tell people before they hit an error,
  // keep checking, and say when it is back.
  const [fplUpdating, setFplUpdating] = useState(false);
  const [fplBack, setFplBack] = useState(false);
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  const [recheck, setRecheck] = useState(false);
  const everUpdating = useRef(false);
  const probe = useCallback(async () => {
    setRecheck(true);
    const updating = await checkFplUpdating();
    setRecheck(false);
    setCheckedAt(Date.now());
    if (updating === true) { everUpdating.current = true; setFplUpdating(true); setFplBack(false); }
    else if (updating === false) { if (everUpdating.current) setFplBack(true); setFplUpdating(false); }
  }, []);
  useEffect(() => {
    let stopped = false;
    const start = window.setInterval(() => {
      if (!window.FPLLiveData) return;
      window.clearInterval(start);
      if (!stopped) void probe();
    }, 100);
    return () => { stopped = true; window.clearInterval(start); };
  }, [probe]);
  useEffect(() => {
    if (!fplUpdating) return;
    const timer = window.setInterval(() => { void probe(); }, 60_000);
    return () => window.clearInterval(timer);
  }, [fplUpdating, probe]);

  // Google sessions are restored by Firebase; guests come from this browser session.
  useEffect(() => {
    let cancelled = false;
    void watchGoogle(next => { if (!cancelled && next) { setSession(next); setSignInError(""); } })
      .then(available => { if (!cancelled) setGoogleAvailable(available); });
    return () => { cancelled = true; };
  }, []);

  // The calendar is public and small, so it loads as soon as someone is signed in.
  useEffect(() => {
    if (!session || calendar || calendarError) return;
    const wait = window.setInterval(() => {
      if (!window.FPLLiveData) return;
      window.clearInterval(wait);
      readCalendar().then(setCalendar).catch(() => setCalendarError(true));
    }, 100);
    return () => window.clearInterval(wait);
  }, [session, calendar, calendarError]);

  const onGoogle = async () => {
    setSigningIn(true); setSignInError("");
    try { await signInGoogle(); } catch (error) { setSignInError(friendlyError(error)); } finally { setSigningIn(false); }
  };
  const onGuest = (event: FormEvent) => {
    event.preventDefault();
    try { setSession(signInGuest(guestName)); setSignInError(""); } catch (error) { setSignInError((error as Error).message); }
  };
  const onSignOut = async () => { await signOut(); setSession(null); setLeague(null); setCalendar(null); setGuestName(""); };

  const load = useCallback(async (raw: string) => {
    const id = parseLeagueId(raw);
    if (!id) { setLeagueError("Enter the League ID, or paste the address of your league's standings page."); leagueField.current?.focus(); return; }
    setLeagueError(""); setChecking(true);
    try {
      const found = await checkLeague(id);
      setLeague(found);
      setLeagueInput(String(found.id));
      setRecent(rememberLeague(found));
    } catch (error) {
      if ((error as { code?: string })?.code === "GAME_UPDATING") { everUpdating.current = true; setFplUpdating(true); setFplBack(false); setLeagueError(""); }
      else setLeagueError(friendlyLeagueError(error));
      leagueField.current?.focus();
    } finally { setChecking(false); }
  }, []);

  const onLeague = (event: FormEvent) => { event.preventDefault(); void load(leagueInput); };

  const data = dataStatus(calendar);
  const summary = summaryStatus(calendar);
  const state1: StepState = session ? "done" : "active";
  const state2: StepState = !session ? "locked" : league ? "done" : "active";
  const state3: StepState = league ? "active" : "locked";

  const tools = league ? [
    { key: "data", mark: "XI", title: "Gameweek Data", status: data, href: toolUrl("data", league.id), cta: "Open editor",
      text: data.note ?? "League XI, captain picks, transfers, chips and ownership, with Data Stories you can choose." },
    { key: "summary", mark: "GW", title: "Gameweek Summary", status: summary, href: toolUrl("summary", league.id), cta: "Open recap",
      text: summary.note ?? "The final podium, score recap, League XI and standout stories once FPL confirms the gameweek." }
  ] : [];

  return (
    <main className="hm">
      <header className="hm__hero">
        <img className="hm__logo" src={HERO} alt="FPL League Graphic Studio" width={1536} height={1024} />
        <p className="hm__tagline">Turn your FPL league <strong>data</strong> into polished graphics you can <strong>share</strong>.</p>
        <span className="hm__rule" aria-hidden="true" />
      </header>

      {fplUpdating && (
        <div className="hm__notice">
          <Banner tone="warning" title="FPL is updating the game"
            action={<Button size="compact" loading={recheck} onClick={() => void probe()}>Check now</Button>}>
            This happens after every gameweek starts and usually takes 30 to 60 minutes. League data cannot be loaded until it finishes.
            We check again every minute and will tell you here when it is back.{checkedAt ? ` Last checked ${new Date(checkedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}.` : ""}
          </Banner>
        </div>
      )}
      {!fplUpdating && fplBack && (
        <div className="hm__notice">
          <Banner tone="success" title="FPL is back">League data is available again. You can load your league now.</Banner>
        </div>
      )}

      <ol className="hm__steps">
        <Step number={1} title="Sign in" state={state1}
          summary={session ? `${session.name} · ${session.mode === "google" ? "Google account" : "Guest"}` : undefined}
          action={<Button size="compact" variant="ghost" onClick={() => void onSignOut()}>Sign out</Button>}>
          {googleAvailable && (
            <>
              <Button className="hm__wide" loading={signingIn} onClick={() => void onGoogle()}>
                <img src={GOOGLE} alt="" width={18} height={18} />Continue with Google
              </Button>
              <p className="hm__or"><span>or</span></p>
            </>
          )}
          <form className="hm__row" onSubmit={onGuest}>
            <TextField label="Your name" placeholder="Your name, to continue as a guest" maxLength={40} autoComplete="name" value={guestName}
              onChange={event => setGuestName(event.target.value)} />
            <Button type="submit" variant={googleAvailable ? "secondary" : "primary"}>Continue as guest</Button>
          </form>
          <p className="hm__note">Guests keep drafts in this browser only. Google keeps you signed in across visits.</p>
          {signInError && <Banner tone="danger">{signInError}</Banner>}
        </Step>

        <Step number={2} title="Your league" state={state2}
          summary={league ? `${league.name} · ${league.managers.toLocaleString("en-GB")} managers` : undefined}
          action={<Button size="compact" variant="ghost" onClick={() => { setLeague(null); window.setTimeout(() => leagueField.current?.focus(), 450); }}>Change</Button>}>
          <p className="hm__note">Enter the League ID from your FPL standings address, or paste the whole address.</p>
          <form className="hm__row" onSubmit={onLeague}>
            <TextField ref={leagueField} label="FPL League ID" inputMode="numeric" autoComplete="off" placeholder="For example 507749" value={leagueInput}
              onChange={event => setLeagueInput(event.target.value)} error={leagueError || undefined} />
            <Button type="submit" variant="primary" loading={checking}>Load league</Button>
          </form>
          {checking && <Progress label="Finding your league" />}
          {recent.length > 0 && (
            <div className="hm__recent">
              <h3>Recent leagues</h3>
              <ul>
                {recent.map(item => (
                  <li key={item.id}>
                    <button type="button" onClick={() => { setLeagueInput(String(item.id)); void load(String(item.id)); }}><strong>{item.name}</strong><span>League {item.id}</span></button>
                    <IconButton icon="close" label={`Remove ${item.name} from recent leagues`} size="compact" onClick={() => setRecent(forgetLeague(item.id))} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Step>

        <Step number={3} title="Choose your graphic" state={state3}>
          {calendarError && <Banner tone="warning">FPL's calendar could not be read, so the status badges are missing. Both editors still check it for you.</Banner>}
          <div className="hm__tools">
            {tools.map(tool => (
              <a key={tool.key} className="hm__tool" href={tool.href}>
                <span className="hm__mark" aria-hidden="true">{tool.mark}</span>
                <span className="hm__tool-text">
                  <strong>{tool.title}</strong>
                  <span>{tool.text}</span>
                  {!calendarError && <span className={`fs-badge fs-badge--${tool.status.tone}`}>{tool.status.label}</span>}
                </span>
                <span className="hm__cta">{tool.cta}<Icon name="chevronRight" size={16} /></span>
              </a>
            ))}
          </div>
        </Step>
      </ol>
    </main>
  );
}
