import { useEffect, useMemo, useRef, useState } from "react";
import {
  AppHeader, Banner, BottomNav, Button, Combobox, ConfirmDialog, Dialog, Drawer, EditorShell, EmptyState, ErrorState,
  FileDrop, FitText, IconButton, NumberField, PosterFrame, Progress, SectionPanel, SegmentedControl, Select, Skeleton, Switch,
  TextField, ThemePicker, ToolRow, downloadBlob, exportPoster, useToast, type ComboOption, type PosterTheme, type ThemeOption
} from "../index";
import "./gallery.css";

const THEMES: Array<ThemeOption & { id: PosterTheme }> = [
  { id: "champions", label: "Champ", swatch: "linear-gradient(135deg,#07162d,#d2b354,#eef2f7)" },
  { id: "plain", label: "Plain", swatch: "linear-gradient(135deg,#101824,#080d14,#030609)" },
  { id: "silver", label: "Silver", swatch: "linear-gradient(135deg,#252d38,#aeb8c6,#f5f7fa)" },
  { id: "ice", label: "Ice Blue", swatch: "linear-gradient(135deg,#08273a,#58c7f3,#dff7ff)" },
  { id: "emerald", label: "Emerald", swatch: "linear-gradient(135deg,#071e19,#35da94,#d9ffec)" }
];

const PLAYERS: ComboOption[] = [
  { id: "1", label: "Calvert-Lewin", meta: "NEW" }, { id: "2", label: "Haaland", meta: "MCI" },
  { id: "3", label: "N.Jackson", meta: "CHE" }, { id: "4", label: "Calafiori", meta: "ARS" }, { id: "5", label: "Muharemović", meta: "SOU" }
];

const NAMES = ["Max", "Maximilian Featherstonehaugh", "אביחי בן-אברהם הלוי", "Bartholomew Montgomery-Smythe The Third"];
const TOOLS = [
  { id: "data", label: "Gameweek Data", shortLabel: "Data", icon: "pitch" as const },
  { id: "summary", label: "Gameweek Summary", shortLabel: "Summary", icon: "trophy" as const },
  { id: "top3", label: "Top 3", icon: "spark" as const }
];
const LOGO = `${import.meta.env.BASE_URL}assets/brand/fpl-studio-logo.png`;

const TABS = ["foundations", "components", "editor", "poster"] as const;
type Tab = (typeof TABS)[number];
const tabFromHash = (): Tab => (TABS.find(tab => location.hash === `#/${tab}`) ?? "foundations");

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="gx-section"><h2>{title}</h2><div className="gx-row">{children}</div></section>;
}

export function Gallery() {
  const [tab, setTab] = useState<Tab>(tabFromHash);
  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  return (
    <>
      <AppHeader logoSrc={LOGO} productName="FPL Studio" subtitle="Design system" tools={TOOLS} currentTool="data" />
      <nav className="gx-tabs" aria-label="Gallery sections">
        {TABS.map(name => <a key={name} href={`#/${name}`} aria-current={tab === name ? "page" : undefined}>{name}</a>)}
      </nav>
      {tab === "foundations" && <Foundations />}
      {tab === "components" && <Components />}
      {tab === "editor" && <EditorDemo />}
      {tab === "poster" && <PosterDemo />}
    </>
  );
}

const SWATCHES = ["bg", "chrome", "surface", "surface-raised", "surface-hover", "line", "line-strong", "text", "text-muted", "text-subtle", "accent", "accent-hover", "success", "warning", "danger", "info"];

function Foundations() {
  return (
    <main className="gx-page">
      <Section title="Colour">
        {SWATCHES.map(name => (
          <div className="gx-swatch" key={name}><span style={{ background: `var(--color-${name})` }} /><code>--color-{name}</code></div>
        ))}
      </Section>
      <Section title="Type (fixed scale, one family)">
        <div className="gx-type">
          <p style={{ fontSize: "var(--text-2xl)", fontWeight: 600 }}>Gameweek 12 summary — 1.75rem</p>
          <p style={{ fontSize: "var(--text-xl)", fontWeight: 600 }}>Captain returns — 1.375rem</p>
          <p style={{ fontSize: "var(--text-lg)", fontWeight: 600 }}>Section title — 1.125rem</p>
          <p style={{ fontSize: "var(--text-md)" }}>Form input and key body text, 1rem. Players can be edited at any time.</p>
          <p style={{ fontSize: "var(--text-sm)" }}>Default interface text, 0.875rem. Calvert-Lewin 36.7% · De Cuyper 11.7%</p>
          <p style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>Smallest text, 0.75rem, for hints and metadata only.</p>
          <p data-numeric style={{ fontSize: "var(--text-md)" }}>1,234.5 · 98.7% · 0.0% (numbers line up)</p>
          <p dir="auto" style={{ fontSize: "var(--text-md)" }}>אביחי בן-אברהם הלוי — Hebrew follows its own direction</p>
        </div>
      </Section>
      <Section title="Space, radius, depth">
        {[1, 2, 3, 4, 5, 6].map(step => <div key={step} className="gx-space"><span style={{ width: `var(--space-${step})`, height: `var(--space-${step})` }} /><code>space-{step}</code></div>)}
        {["sm", "md", "lg"].map(name => <div key={name} className="gx-radius" style={{ borderRadius: `var(--radius-${name})` }}>{name}</div>)}
        <div className="gx-radius" style={{ boxShadow: "var(--shadow-raised)" }}>raised</div>
        <div className="gx-radius" style={{ boxShadow: "var(--shadow-overlay)" }}>overlay</div>
      </Section>
      <Section title="Focus (press Tab)">
        <Button>First</Button><Button variant="primary">Second</Button><TextField label="Third" placeholder="Focus shows here" />
      </Section>
    </main>
  );
}

function Components() {
  const toast = useToast();
  const [text, setText] = useState("Calv");
  const [picked, setPicked] = useState("");
  const [on, setOn] = useState(true);
  const [view, setView] = useState<"split" | "poster">("split");
  const [theme, setTheme] = useState<PosterTheme>("champions");
  const [dialog, setDialog] = useState<"none" | "plain" | "confirm" | "drawer">("none");
  const [open, setOpen] = useState(["a"]);
  const options = useMemo(() => PLAYERS.filter(p => p.label.toLowerCase().includes(text.trim().toLowerCase())), [text]);
  const [progress, setProgress] = useState(35);
  return (
    <main className="gx-page">
      <Section title="Buttons">
        <Button variant="primary" icon="download">Download PNG</Button>
        <Button icon="share">Share</Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="danger" icon="trash">Delete draft</Button>
        <Button variant="primary" loading>Rendering</Button>
        <Button disabled>Disabled</Button>
        <Button size="compact">Compact</Button>
        <IconButton icon="close" label="Close" />
        <IconButton icon="refresh" label="Refresh data" variant="secondary" />
      </Section>
      <Section title="Fields">
        <div className="gx-col">
          <TextField label="League name" defaultValue="FPL Champions League" hint="Shown at the top of the poster." />
          <TextField label="Manager" defaultValue="אביחי בן-אברהם הלוי" />
          <TextField label="League ID" defaultValue="12a" error="League IDs are numbers only." />
          <NumberField label="Ownership %" defaultValue="36.7" />
          <Select label="Formation" defaultValue="3-4-3"><option>3-4-3</option><option>3-5-2</option><option>4-4-2</option></Select>
          <TextField label="Disabled" disabled defaultValue="Locked" />
        </div>
        <div className="gx-col">
          <Combobox label="Player" value={text} onChange={setText} options={options} onSelect={option => { setText(option.label); setPicked(option.label); }} hint={picked ? `Chosen: ${picked}` : "Type to search players."} />
          <Switch label="Show chip usage" description="Appears under Popular Transfers." checked={on} onChange={setOn} />
          <SegmentedControl label="View" value={view} onChange={setView} options={[{ value: "split", label: "Split" }, { value: "poster", label: "Poster only" }]} />
          <ThemePicker label="Poster palette" value={theme} onChange={id => setTheme(id as PosterTheme)} themes={THEMES} />
          <FileDrop label="Choose logo" accept="image/png,image/jpeg,image/webp" hint="PNG, JPG or WebP up to 8 MB." onFile={file => toast.show(`Picked ${file.name}`, "success")} onReject={reason => toast.show(reason, "danger")} />
        </div>
      </Section>
      <Section title="Feedback">
        <div className="gx-col">
          <Progress label="Loading manager data" value={progress} />
          <Button size="compact" onClick={() => setProgress(value => (value >= 100 ? 5 : value + 20))}>Advance progress</Button>
          <Progress label="Finding league" />
          <Skeleton lines={3} />
          <Banner tone="info" title="Gameweek 13 starts soon">Data loads after the deadline.</Banner>
          <Banner tone="success">Gameweek 12 loaded: 60 managers.</Banner>
          <Banner tone="warning" title="Unsaved changes">Save a draft before refreshing.</Banner>
          <Banner tone="danger" title="Could not reach FPL" action={<Button size="compact" icon="refresh">Retry</Button>}>Check your connection and try again.</Banner>
        </div>
        <div className="gx-col gx-boxed">
          <EmptyState title="No saved drafts yet" action={<Button size="compact" variant="primary">Save draft</Button>}>Save one to continue where you left off, on this device.</EmptyState>
          <ErrorState title="Gameweek 13 is not finished yet" onRetry={() => toast.show("Checking again…")}>FPL has not confirmed the final results.</ErrorState>
        </div>
      </Section>
      <Section title="Overlays and toasts">
        <Button onClick={() => setDialog("plain")}>Open dialog</Button>
        <Button onClick={() => setDialog("confirm")}>Confirm replace</Button>
        <Button onClick={() => setDialog("drawer")}>Open drawer</Button>
        <Button onClick={() => toast.show("Draft saved", "success")}>Success toast</Button>
        <Button onClick={() => toast.show("Download failed. Refresh and try again.", "danger")}>Error toast</Button>
        <Dialog open={dialog === "plain"} onClose={() => setDialog("none")} title="Choose a palette" footer={<Button variant="primary" onClick={() => { toast.show("Palette chosen", "success"); setDialog("none"); }}>Use palette</Button>}>
          <ThemePicker label="Poster palette" value={theme} onChange={id => setTheme(id as PosterTheme)} themes={THEMES} />
          <Combobox label="Player search inside a dialog" value={text} onChange={setText} options={options} onSelect={option => setText(option.label)} />
        </Dialog>
        <ConfirmDialog open={dialog === "confirm"} onCancel={() => setDialog("none")} onConfirm={() => { setDialog("none"); toast.show("Replaced with fresh FPL data", "success"); }} title="Replace your changes?" confirmLabel="Replace with FPL data" tone="danger">
          You have unsaved changes to Gameweek 12. Loading fresh data replaces them.
        </ConfirmDialog>
        <Drawer open={dialog === "drawer"} onClose={() => setDialog("none")} title="Saved drafts">
          <EmptyState title="No saved drafts yet">Drafts you save appear here.</EmptyState>
        </Drawer>
      </Section>
      <Section title="Section panel and tool chooser">
        <div className="gx-col">
          <SectionPanel title="Brand & setup" summary="League name, logo, palette" open={open.includes("a")} onToggle={isOpen => setOpen(isOpen ? ["a"] : [])}>
            <TextField label="League name" defaultValue="FPL Champions League" />
          </SectionPanel>
          <SectionPanel title="League XI" summary="11 players" defaultOpen={false}><p>Players appear here.</p></SectionPanel>
        </div>
        <div className="gx-col">
          <ToolRow icon="pitch" title="Gameweek Data" description="League XI, captains, transfers and ownership." status={{ tone: "ready", label: "GW12 ready" }} />
          <ToolRow icon="trophy" title="Gameweek Summary" description="Podium, scores and standout stories." status={{ tone: "waiting", label: "Waiting for FPL" }} />
          <ToolRow icon="spark" title="Top 3 Differentials" description="Three low-owned picks you write yourself." disabledReason="Coming back soon" />
        </div>
      </Section>
      <Section title="Bottom navigation (phones)">
        <div className="gx-col gx-boxed"><BottomNav items={[
          { id: "e", label: "Edit", icon: "edit", onSelect: () => undefined },
          { id: "p", label: "Preview", icon: "eye", current: true, onSelect: () => undefined },
          { id: "d", label: "Drafts", icon: "folder", onSelect: () => undefined }
        ]} /></div>
      </Section>
    </main>
  );
}

function SamplePoster({ names, onTruncate }: { names: string[]; onTruncate?: (index: number, truncated: boolean) => void }) {
  return (
    <div className="gx-sample">
      <img src={LOGO} alt="" width={120} height={120} />
      <h3 style={{ fontFamily: "var(--font-poster)", fontSize: 72, margin: "24px 0 8px", color: "var(--poster-accent)" }}>GAMEWEEK 12</h3>
      <div className="gx-sample__rows">
        {names.map((name, index) => (
          <div key={index} className="gx-sample__row">
            <span className="gx-sample__rank">{index + 1}</span>
            <div className="gx-sample__name"><FitText text={name} max={44} min={24} onTruncate={value => onTruncate?.(index, value)} /></div>
            <span className="gx-sample__pts">{1212 - index * 40}<small> pts</small></span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PosterDemo() {
  const toast = useToast();
  const [theme, setTheme] = useState<PosterTheme>("champions");
  const [custom, setCustom] = useState("Aleksandrina Vandersteenhoven-Papadopoulos");
  const [truncated, setTruncated] = useState<Record<number, boolean>>({});
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const names = [...NAMES, custom];
  return (
    <main className="gx-page gx-poster">
      <div className="gx-col">
        <ThemePicker label="Poster palette" value={theme} onChange={id => setTheme(id as PosterTheme)} themes={THEMES} />
        <TextField label="Try a manager name" value={custom} onChange={event => setCustom(event.target.value)} hint="Shrinks first, then wraps to two lines, then is cut and reported." />
        {Object.values(truncated).some(Boolean) && <Banner tone="warning" title="A name is cut off">Shorten it, or it ends with “…” on the poster.</Banner>}
        <Button variant="primary" icon="download" loading={busy} onClick={async () => {
          if (!ref.current) return;
          setBusy(true);
          try { downloadBlob(await exportPoster(ref.current), "poster-sample.png"); toast.show("Exported 3240 × 4050", "success"); }
          catch (error) { toast.show((error as Error).message, "danger"); }
          finally { setBusy(false); }
        }}>Export PNG</Button>
      </div>
      <PosterFrame theme={theme} posterRef={ref} label="Sample poster"><SamplePoster names={names} onTruncate={(index, value) => setTruncated(current => (current[index] === value ? current : { ...current, [index]: value }))} /></PosterFrame>
    </main>
  );
}

function EditorDemo() {
  const [theme, setTheme] = useState<PosterTheme>("champions");
  const [drafts, setDrafts] = useState(false);
  const toast = useToast();
  return (
    <>
      <EditorShell
        onOpenDrafts={() => setDrafts(true)}
        actions={<><Button icon="share">Share</Button><Button variant="primary" icon="download" onClick={() => toast.show("Exported 3240 × 4050", "success")}>Download PNG</Button></>}
        editor={<>
          <SectionPanel title="Brand & setup" summary="League name, palette" defaultOpen>
            <TextField label="League name" defaultValue="FPL Champions League" />
            <ThemePicker label="Poster palette" value={theme} onChange={id => setTheme(id as PosterTheme)} themes={THEMES} />
          </SectionPanel>
          <SectionPanel title="League XI" summary="11 players"><NumberField label="Owned %" defaultValue="85" /></SectionPanel>
          <SectionPanel title="Captain picks" summary="6 rows"><NumberField label="Calvert-Lewin %" defaultValue="36.7" /></SectionPanel>
        </>}
        preview={<PosterFrame theme={theme} label="Preview"><SamplePoster names={NAMES} /></PosterFrame>}
      />
      <Drawer open={drafts} onClose={() => setDrafts(false)} title="Saved drafts"><EmptyState title="No saved drafts yet">Resize the window: under 900 px you get tabs and a bottom bar, 900 to 1279 px a side sheet, wider a split view.</EmptyState></Drawer>
    </>
  );
}
