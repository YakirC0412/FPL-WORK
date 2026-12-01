import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AppHeader, Banner, Button, ConfirmDialog, Dialog, Drawer, EditorShell, EmptyState, IconButton, PosterFrame, SectionPanel,
  Select, TextArea, TextField, ThemePicker, downloadBlob, exportPoster, sharePoster, useToast, type ThemeOption
} from "../../index";
import { Top3Poster } from "./Top3Poster";
import { readImage, removeBackground } from "./images";
import {
  ASSETS, DEFAULT_STATE, PALETTES, REASON_LIMIT, STAT_CHOICES, clone, normalizeState,
  type PaletteId, type Player, type Stat, type Top3State
} from "./model";
import { loadWorking, readDrafts, removeDraft, saveWorking, writeDraft, type Drafts } from "./storage";
import "./top3-page.css";

const LOGO = `${ASSETS}brand/fpl-studio-logo.png`;
const TOOLS = [
  { id: "data", label: "Gameweek Data", shortLabel: "Data", href: "./gameweek-data-v2.html", icon: "pitch" as const },
  { id: "summary", label: "Gameweek Summary", shortLabel: "Summary", href: "./gameweek-recap-v2.html", icon: "trophy" as const },
  { id: "top3", label: "Top 3 Differentials", shortLabel: "Top 3", href: "./top-3-differentials.html", icon: "spark" as const }
];
const THEMES: ThemeOption[] = (Object.entries(PALETTES) as Array<[PaletteId, (typeof PALETTES)[PaletteId]]>)
  .map(([id, palette]) => ({ id, label: palette.label, swatch: palette.swatch }));

const sameState = (a: Top3State, b: Top3State) => JSON.stringify(a) === JSON.stringify(b);

type Problem = { id: string; text: string };

function GameweekField({ value, onCommit }: { value: number; onCommit: (value: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  return (
    <TextField label="Gameweek" inputMode="numeric" value={text} maxLength={2}
      onChange={event => {
        const digits = event.target.value.replace(/\D/g, "");
        setText(digits);
        const number = Number(digits);
        if (digits && number >= 1) onCommit(Math.min(99, number));
      }}
      onBlur={() => setText(String(value))} />
  );
}

function UploadButton({ label, onFile, disabled }: { label: string; onFile: (file: File) => void; disabled?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button size="compact" icon="upload" disabled={disabled} onClick={() => input.current?.click()}>{label}</Button>
      <input ref={input} type="file" accept="image/*" hidden
        onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) onFile(file); }} />
    </>
  );
}

export function Top3Page() {
  const toast = useToast();
  const [state, setState] = useState<Top3State>(loadWorking);
  const [drafts, setDrafts] = useState<Drafts>({});
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [openSection, setOpenSection] = useState("brand");
  const [stored, setStored] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [truncated, setTruncated] = useState<Record<number, boolean>>({});
  const [problems, setProblems] = useState<Problem[] | null>(null);
  const [confirm, setConfirm] = useState<null | { kind: "reset" } | { kind: "load"; gameweek: string } | { kind: "delete"; gameweek: string }>(null);
  const [cutout, setCutout] = useState<null | { index: number; message: string }>(null);
  const posterRef = useRef<HTMLDivElement>(null);

  // Work is kept in this browser as you type.
  useEffect(() => { setStored(saveWorking(state)); }, [state]);
  useEffect(() => { void readDrafts().then(setDrafts); }, []);
  useEffect(() => { document.documentElement.lang = "en"; }, []);

  const unsaved = useMemo(() => !sameState(state, drafts[String(state.gameweek)] ?? DEFAULT_STATE), [state, drafts]);
  const hasDraft = String(state.gameweek) in drafts;

  const patch = useCallback((change: Partial<Top3State>) => setState(current => ({ ...current, ...change })), []);
  const patchPlayer = useCallback((index: number, change: Partial<Player>) =>
    setState(current => ({ ...current, players: current.players.map((player, i) => (i === index ? { ...player, ...change } : player)) })), []);
  const patchStat = useCallback((index: number, statIndex: number, change: Partial<Stat>) =>
    setState(current => ({
      ...current,
      players: current.players.map((player, i) => i !== index ? player : { ...player, stats: player.stats.map((stat, s) => (s === statIndex ? { ...stat, ...change } : stat)) })
    })), []);
  const onNameFit = useCallback((index: number, isTruncated: boolean) =>
    setTruncated(current => (current[index] === isTruncated ? current : { ...current, [index]: isTruncated })), []);

  /* ---------- pictures ---------- */

  const upload = async (file: File, apply: (data: string) => void, success: string) => {
    try { apply(await readImage(file, 1400)); toast.show(success, "success"); }
    catch { toast.show("That image could not be loaded. Try a JPG or PNG.", "danger"); }
  };

  const cutOut = async (index: number) => {
    const player = state.players[index];
    if (!player?.photo || cutout) return;
    setCutout({ index, message: "Loading AI…" });
    toast.show("Preparing background removal. The first run downloads the AI model.");
    try {
      const data = await removeBackground(player.photoOriginal || player.photo, message => setCutout({ index, message }));
      patchPlayer(index, { photo: data, photoOriginal: player.photoOriginal || player.photo });
      toast.show("Background removed.", "success");
    } catch (error) {
      console.error("Background removal failed", error);
      toast.show("Background removal failed. Try a clearer photo or another browser.", "danger");
    } finally { setCutout(null); }
  };

  /* ---------- drafts ---------- */

  const saveDraft = async () => {
    setSaving(true);
    try {
      await writeDraft(state);
      setDrafts(await readDrafts());
      toast.show(`Gameweek ${state.gameweek} draft saved.`, "success");
    } catch {
      toast.show("The draft could not be saved. Open the site through its published or local address and try again.", "danger");
    } finally { setSaving(false); }
  };

  const loadDraft = (gameweek: string) => {
    const draft = drafts[gameweek];
    if (!draft) return;
    setState(normalizeState(clone(draft)));
    setDraftsOpen(false);
    toast.show(`Gameweek ${gameweek} loaded.`, "success");
  };

  const askLoad = (gameweek: string) => (unsaved ? setConfirm({ kind: "load", gameweek }) : loadDraft(gameweek));

  const deleteDraft = async (gameweek: string) => {
    await removeDraft(gameweek);
    setDrafts(await readDrafts());
    toast.show(`Gameweek ${gameweek} draft deleted.`);
  };

  /* ---------- export ---------- */

  const checkBeforeExport = (): Problem[] => {
    const found: Problem[] = [];
    state.players.forEach((player, index) => {
      const label = player.name.trim() || `Player ${index + 1}`;
      if (!player.name.trim()) found.push({ id: `name-${index}`, text: `Player ${index + 1} has no name.` });
      if (!player.photo) found.push({ id: `photo-${index}`, text: `${label} has no photo.` });
      if (!player.reason.trim()) found.push({ id: `reason-${index}`, text: `${label} has no "Why this pick" text.` });
      if (truncated[index]) found.push({ id: `fit-${index}`, text: `${label}'s name is too long and is cut off on the poster.` });
    });
    return found;
  };

  const filename = `Gameweek_${state.gameweek}_Top_3_Differentials.png`;

  const render = async (): Promise<Blob> => {
    const poster = posterRef.current;
    if (!poster) throw new Error("The poster is not ready.");
    // html2canvas is the engine proven on the current site; html-to-image is the fallback until a phone check.
    const engine = (window as unknown as { html2canvas?: unknown }).html2canvas ? "html2canvas" : "html-to-image";
    return exportPoster(poster, engine);
  };

  const runExport = async (mode: "download" | "share") => {
    setProblems(null);
    setExporting(true);
    try {
      const blob = await render();
      if (mode === "share" && await sharePoster(blob, filename, `Gameweek ${state.gameweek} Top 3 Differentials`)) return;
      downloadBlob(blob, filename);
      toast.show(`PNG saved: ${filename}`, "success");
    } catch (error) {
      console.error(error);
      toast.show("The picture could not be made. Open the published or local address and try again.", "danger");
    } finally { setExporting(false); }
  };

  const startExport = (mode: "download" | "share") => {
    const found = checkBeforeExport();
    if (found.length) { setProblems(found); setPendingMode(mode); } else void runExport(mode);
  };
  const [pendingMode, setPendingMode] = useState<"download" | "share">("download");
  const canShare = typeof navigator.canShare === "function";

  /* ---------- editor ---------- */

  const section = (id: string) => ({ open: openSection === id, onToggle: (open: boolean) => setOpenSection(open ? id : "") });

  const editor = (
    <div className="t3e">
      <header className="t3e__head">
        <h2>Gameweek {state.gameweek}</h2>
        <p>Rank three recommendations, explain the picks and add their latest numbers.</p>
      </header>

      <SectionPanel title="Brand & headline" summary={`${state.league} · ${PALETTES[state.palette].label}`} {...section("brand")}>
        <TextField label="League name" value={state.league} onChange={event => patch({ league: event.target.value })} />
        <GameweekField value={state.gameweek} onCommit={gameweek => patch({ gameweek })} />
        <TextField label="Main title" value={state.title} onChange={event => patch({ title: event.target.value })} />
        <TextField label="Subtitle" value={state.subtitle} onChange={event => patch({ subtitle: event.target.value })} />
        <div className="t3e__row">
          <img className="t3e__logo" src={state.logo} alt="" width={48} height={48} />
          <UploadButton label="Replace league logo" onFile={file => void upload(file, data => patch({ logo: data }), "League logo updated.")} />
        </div>
        <ThemePicker label="Poster palette" value={state.palette} onChange={id => patch({ palette: id as PaletteId })} themes={THEMES} />
      </SectionPanel>

      {state.players.map((player, index) => {
        const busy = cutout?.index === index;
        const processed = Boolean(player.photoOriginal) && player.photo !== player.photoOriginal;
        return (
          <SectionPanel key={index} title={`${index + 1} · ${player.name || `Player ${index + 1}`}`} summary={player.club} {...section(`player${index}`)}>
            <TextField label="Player name" value={player.name} onChange={event => patchPlayer(index, { name: event.target.value })}
              error={truncated[index] ? "This name is too long and is cut off on the poster. Shorten it." : undefined} />
            <TextField label="Club" value={player.club} onChange={event => patchPlayer(index, { club: event.target.value })} />
            <div className="t3e__pair">
              <TextField label="Ownership" value={player.ownership} onChange={event => patchPlayer(index, { ownership: event.target.value })} />
              <TextField label="Price" value={player.price} onChange={event => patchPlayer(index, { price: event.target.value })} />
            </div>
            <TextField label="Crest initials" maxLength={3} value={player.crestText} onChange={event => patchPlayer(index, { crestText: event.target.value })} hint="Shown in the club badge when no crest is uploaded." />

            <div className="t3e__group">
              <span className="fs-field__label">Pictures</span>
              <div className="t3e__row">
                {player.photo ? <img className="t3e__thumb" src={player.photo} alt="" width={48} height={48} /> : <span className="t3e__thumb t3e__thumb--empty" aria-hidden="true" />}
                <UploadButton label="Replace player photo" disabled={busy} onFile={file => void upload(file, data => patchPlayer(index, { photo: data, photoOriginal: data }), "Player photo updated.")} />
                <UploadButton label="Replace club crest" onFile={file => void upload(file, data => patchPlayer(index, { crest: data }), "Club crest updated.")} />
              </div>
              <div className="t3e__row">
                <Button size="compact" loading={busy} disabled={!player.photo || processed || Boolean(cutout)} onClick={() => void cutOut(index)}>
                  {busy ? cutout?.message ?? "Working…" : "Remove background"}
                </Button>
                <Button size="compact" variant="ghost" icon="refresh" disabled={!processed || Boolean(cutout)}
                  onClick={() => { patchPlayer(index, { photo: player.photoOriginal }); toast.show("Original photo restored."); }}>Restore original</Button>
              </div>
              <p className="fs-field__hint">Works with JPG, PNG and WebP. Cutting out a background happens in your browser and nothing is uploaded.</p>
            </div>

            <TextField label="Section heading" value={player.reasonTitle} onChange={event => patchPlayer(index, { reasonTitle: event.target.value })} />
            <TextArea label="Why this pick" maxLength={REASON_LIMIT} value={player.reason} onChange={event => patchPlayer(index, { reason: event.target.value })} />

            <fieldset className="t3e__stats">
              <legend>Last gameweek</legend>
              <TextField label="Points" value={player.stats[0]?.value ?? ""} onChange={event => patchStat(index, 0, { value: event.target.value })} />
              {[1, 2, 3].map(statIndex => {
                const stat = player.stats[statIndex];
                if (!stat) return null;
                const choices = STAT_CHOICES[statIndex] ?? [];
                return (
                  <div className="t3e__stat" key={statIndex}>
                    <Select label="Stat type" value={stat.type}
                      onChange={event => {
                        const choice = choices.find(item => item.type === event.target.value);
                        if (choice) patchStat(index, statIndex, { type: choice.type });
                      }}>
                      {choices.map(choice => <option key={choice.type} value={choice.type}>{choice.label}</option>)}
                    </Select>
                    <TextField label="Value" value={stat.value} onChange={event => patchStat(index, statIndex, { value: event.target.value })} />
                    <TextField label="Display label" value={stat.label} onChange={event => patchStat(index, statIndex, { label: event.target.value })} />
                  </div>
                );
              })}
            </fieldset>
          </SectionPanel>
        );
      })}

      <footer className="t3e__foot">
        <p className="t3e__status" role="status">
          {!stored ? "This browser would not keep your changes. Use Save draft."
            : unsaved ? "Changes are kept on this device. Save a draft to keep this gameweek."
            : hasDraft ? `Gameweek ${state.gameweek} draft is up to date.`
            : "Nothing saved as a draft yet. Your edits are kept on this device."}
        </p>
        <div className="t3e__foot-actions">
          <Button variant="primary" icon="check" loading={saving} onClick={() => void saveDraft()}>{hasDraft ? "Save edit" : "Save draft"}</Button>
          <Button variant="ghost" icon="refresh" onClick={() => setConfirm({ kind: "reset" })}>Reset demo</Button>
        </div>
      </footer>
    </div>
  );

  const preview = (
    <div className="t3p">
      <div className="t3p__head">
        <div><h1>Top 3 Differentials</h1><p>Every field updates the poster instantly. Exports at 3240 × 4050 px.</p></div>
      </div>
      <PosterFrame theme="champions" posterRef={posterRef} label="Top 3 differentials poster preview">
        <Top3Poster state={state} onNameFit={onNameFit} />
      </PosterFrame>
    </div>
  );

  const actions = (
    <>
      <Button variant="primary" icon="download" loading={exporting} onClick={() => startExport("download")}>Download PNG</Button>
      {canShare && <Button icon="share" disabled={exporting} onClick={() => startExport("share")}>Share</Button>}
    </>
  );

  const draftList = Object.entries(drafts).sort((a, b) => Number(b[0]) - Number(a[0]));

  return (
    <>
      <AppHeader logoSrc={LOGO} productName="FPL League Graphics Studio" subtitle="Top 3 Differentials" tools={TOOLS} currentTool="top3"
        actions={<IconButton icon="home" label="Home" onClick={() => { location.href = "../index.html"; }} />} />
      <EditorShell editor={editor} preview={preview} actions={actions} onOpenDrafts={() => setDraftsOpen(true)} editorTitle="Edit" />

      <Drawer open={draftsOpen} onClose={() => setDraftsOpen(false)} title="Saved gameweeks"
        footer={<Button variant="primary" icon="check" loading={saving} onClick={() => void saveDraft()}>{hasDraft ? "Save edit" : "Save current as draft"}</Button>}>
        <p className="t3d__note">One editable Top 3 list per gameweek. Save once, then update the same draft.</p>
        {draftList.length === 0
          ? <EmptyState title="No saved gameweeks yet">Use “Save draft” to keep this gameweek.</EmptyState>
          : <ul className="t3d__list">
              {draftList.map(([gameweek, draft]) => (
                <li key={gameweek} className="t3d__item" data-current={Number(gameweek) === state.gameweek || undefined}>
                  <button type="button" className="t3d__open" onClick={() => askLoad(gameweek)}>
                    <strong>Gameweek {gameweek}</strong>
                    <span>{draft.players.map(player => player.name).join(" · ")}</span>
                  </button>
                  <IconButton icon="trash" label={`Delete gameweek ${gameweek} draft`} size="compact" onClick={() => setConfirm({ kind: "delete", gameweek })} />
                </li>
              ))}
            </ul>}
      </Drawer>

      <Dialog open={problems !== null} onClose={() => setProblems(null)} title="Check before exporting"
        description="These may look wrong on the poster."
        footer={<>
          <Button autoFocus onClick={() => setProblems(null)}>Keep editing</Button>
          <Button variant="primary" icon="download" onClick={() => void runExport(pendingMode)}>Export anyway</Button>
        </>}>
        <ul className="t3d__problems">{problems?.map(problem => <li key={problem.id}>{problem.text}</li>)}</ul>
      </Dialog>

      <ConfirmDialog open={confirm?.kind === "reset"} title="Reset to the demo?" confirmLabel="Reset" tone="danger" onCancel={() => setConfirm(null)}
        onConfirm={() => { setState(clone(DEFAULT_STATE)); setConfirm(null); toast.show("Demo restored."); }}>
        This replaces what you are editing with the example poster. Saved drafts are not touched.
      </ConfirmDialog>
      <ConfirmDialog open={confirm?.kind === "load"} title="Replace what you are editing?" confirmLabel="Load draft" onCancel={() => setConfirm(null)}
        onConfirm={() => { if (confirm?.kind === "load") loadDraft(confirm.gameweek); setConfirm(null); }}>
        You have changes that are not saved as a draft. Loading gameweek {confirm?.kind === "load" ? confirm.gameweek : ""} replaces them.
      </ConfirmDialog>
      <ConfirmDialog open={confirm?.kind === "delete"} title="Delete this draft?" confirmLabel="Delete draft" tone="danger" onCancel={() => setConfirm(null)}
        onConfirm={() => { if (confirm?.kind === "delete") void deleteDraft(confirm.gameweek); setConfirm(null); }}>
        Gameweek {confirm?.kind === "delete" ? confirm.gameweek : ""} will be removed from this browser. This cannot be undone.
      </ConfirmDialog>
      {!stored && <div className="t3-banner"><Banner tone="warning" title="Changes are not being kept">This browser blocked storage. Save a draft before closing the page.</Banner></div>}
    </>
  );
}
