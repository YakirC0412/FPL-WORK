import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Banner, Button, IconButton, Progress, TextField, ToolRow } from "../../index";
import { friendlyError, readGuest, signInGoogle, signInGuest, signOut, watchGoogle, type Session } from "./auth";
import {
  checkLeague, forgetLeague, friendlyLeagueError, parseLeagueId, readCalendar, readRecent, rememberLeague, toolUrl,
  type Calendar, type LeagueSummary
} from "./studio";
import "./home.css";

const LOGO = "./assets/brand/fpl-studio-logo.png";
const GOOGLE = "./assets/brand/google-g.svg";

const formatDeadline = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Data opens once the gameweek's deadline has passed (until then FPL shows no teams). */
function dataStatus(calendar: Calendar | null) {
  const current = calendar?.current;
  if (!current) return { tone: "waiting" as const, label: "Checking…", note: undefined };
  const started = new Date(current.deadline).getTime() <= Date.now();
  return started
    ? { tone: "ready" as const, label: `GW${current.id} ready`, note: undefined }
    : { tone: "waiting" as const, label: `Opens GW${current.id}`, note: `Teams appear after the deadline: ${formatDeadline(current.deadline)}` };
}

/** Summary needs FPL's own "finished" and "checked" flags; otherwise the editor offers the last final gameweek. */
function summaryStatus(calendar: Calendar | null) {
  if (!calendar) return { tone: "waiting" as const, label: "Checking…", note: undefined };
  const { current, lastFinal } = calendar;
  if (current && current.finished && current.dataChecked) return { tone: "ready" as const, label: `GW${current.id} final`, note: undefined };
  return lastFinal
    ? { tone: "waiting" as const, label: `GW${lastFinal.id} is the latest final`, note: current ? `GW${current.id} is still waiting for FPL to confirm the results. You can build the recap for GW${lastFinal.id}.` : undefined }
    : { tone: "waiting" as const, label: "Not final yet", note: "FPL has not confirmed any gameweek yet." };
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
  const onSignOut = async () => { await signOut(); setSession(null); setLeague(null); setCalendar(null); };

  const load = useCallback(async (raw: string) => {
    const id = parseLeagueId(raw);
    if (!id) { setLeagueError("Enter the League ID, or paste the address of your league's standings page."); leagueField.current?.focus(); return; }
    setLeagueError(""); setChecking(true);
    try {
      const found = await checkLeague(id);
      setLeague(found);
      setLeagueInput(String(found.id));
      setRecent(rememberLeague(found));
    } catch (error) { setLeagueError(friendlyLeagueError(error)); leagueField.current?.focus(); } finally { setChecking(false); }
  }, []);

  const onLeague = (event: FormEvent) => { event.preventDefault(); void load(leagueInput); };

  const data = dataStatus(calendar);
  const summary = summaryStatus(calendar);

  return (
    <div className="hm">
      <header className="hm__bar">
        <div className="hm__brand"><img src={LOGO} alt="" width={36} height={36} /><strong>FPL League Graphics Studio</strong></div>
        {session && (
          <div className="hm__who">
            <span><span className="visually-hidden">Signed in as </span>{session.name}<small>{session.mode === "google" ? "Google" : "Guest"}</small></span>
            <Button size="compact" variant="ghost" onClick={() => void onSignOut()}>Sign out</Button>
          </div>
        )}
      </header>

      <main className="hm__main">
        <section className="hm__hero">
          <p className="hm__eyebrow">Weekly FPL graphics for your league</p>
          <h1>Turn your league into share-ready posters</h1>
          <p>Connect a league with its FPL League ID, check the numbers, and export a picture for the group chat in a few minutes.</p>
        </section>

        <ol className="hm__steps">
          {/* Step 1 */}
          <li className="hm__step" data-state={session ? "done" : "active"}>
            <h2><span className="hm__num" aria-hidden="true">1</span>Sign in</h2>
            {session ? (
              <p className="hm__done">
                {session.mode === "google" ? "Signed in with Google." : "Continuing as a guest."} {session.mode === "guest" && "Drafts stay in this browser, so download a backup before switching devices."}
              </p>
            ) : (
              <>
                <p className="hm__hint">Use Google to keep the same account across devices, or continue with just a name.</p>
                {googleAvailable && (
                  <Button className="hm__google" loading={signingIn} onClick={() => void onGoogle()}>
                    <img src={GOOGLE} alt="" width={18} height={18} />Continue with Google
                  </Button>
                )}
                <form className="hm__guest" onSubmit={onGuest}>
                  <TextField label="Or continue as a guest" placeholder="Your name" maxLength={40} autoComplete="name" value={guestName}
                    onChange={event => setGuestName(event.target.value)} hint="Guests keep drafts in this browser only." />
                  <Button type="submit" variant={googleAvailable ? "secondary" : "primary"}>Continue as guest</Button>
                </form>
                {signInError && <Banner tone="danger">{signInError}</Banner>}
              </>
            )}
          </li>

          {/* Step 2 */}
          <li className="hm__step" data-state={!session ? "locked" : league ? "done" : "active"} aria-disabled={!session || undefined}>
            <h2><span className="hm__num" aria-hidden="true">2</span>Your league</h2>
            {!session ? <p className="hm__hint">Sign in first.</p> : league ? (
              <div className="hm__league">
                <div><strong>{league.name}</strong><span>League {league.id} · {league.managers.toLocaleString("en-GB")} managers</span></div>
                <Button size="compact" onClick={() => { setLeague(null); window.setTimeout(() => leagueField.current?.focus(), 0); }}>Change</Button>
              </div>
            ) : (
              <>
                <form className="hm__loader" onSubmit={onLeague}>
                  <TextField ref={leagueField} label="FPL League ID" inputMode="numeric" autoComplete="off" placeholder="For example 507749" value={leagueInput}
                    onChange={event => setLeagueInput(event.target.value)} error={leagueError || undefined}
                    hint="Found in the address of your league's standings page. You can paste the whole address." />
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
              </>
            )}
          </li>

          {/* Step 3 */}
          <li className="hm__step" data-state={league ? "active" : "locked"} aria-disabled={!league || undefined}>
            <h2><span className="hm__num" aria-hidden="true">3</span>Choose a graphic</h2>
            {!league ? <p className="hm__hint">Load a league to see what is ready.</p> : (
              <>
                {calendarError && <Banner tone="warning">FPL's calendar could not be read, so the status badges are missing. Both editors still check it for you.</Banner>}
                <div className="hm__tools">
                  <ToolRow icon="pitch" title="Gameweek Data" href={toolUrl("data", league.id)}
                    description={data.note ?? "League XI, captains, transfers, chips and ownership, with stories you can choose."}
                    status={calendarError ? undefined : data} />
                  <ToolRow icon="trophy" title="Gameweek Summary" href={toolUrl("summary", league.id)}
                    description={summary.note ?? "The podium, scores, League XI, captain returns and standout stories once FPL confirms the gameweek."}
                    status={calendarError ? undefined : summary} />
                </div>
              </>
            )}
          </li>
        </ol>
      </main>
    </div>
  );
}
