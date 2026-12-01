import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useBreakpoint } from "../hooks";
import { Icon, type IconName } from "../icons/Icon";
import { Button } from "./controls";
import { Drawer } from "./overlays";
import "./layout.css";

const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(" ");

/* ---------- App header ---------- */

export type ToolLink = { id: string; label: string; /** Used on phones, where the header is narrow. */ shortLabel?: string; href?: string; icon: IconName };

type HeaderProps = {
  logoSrc: string; productName: string; subtitle?: string;
  tools: ToolLink[]; currentTool: string; onToolChange?: (id: string) => void;
  actions?: ReactNode;
};

/** One header for every tool, with a visible tool switcher (the old pages had none). */
export function AppHeader({ logoSrc, productName, subtitle, tools, currentTool, onToolChange, actions }: HeaderProps) {
  return (
    <header className="fs-header">
      <div className="fs-header__brand">
        <img src={logoSrc} alt="" width={36} height={36} />
        <div><strong>{productName}</strong>{subtitle && <span>{subtitle}</span>}</div>
      </div>
      <nav className="fs-header__tools" aria-label="Tools">
        {tools.map(tool => (
          <a key={tool.id} href={tool.href ?? "#"} className="fs-header__tool" aria-current={tool.id === currentTool ? "page" : undefined}
            onClick={event => { if (onToolChange) { event.preventDefault(); onToolChange(tool.id); } }}>
            <Icon name={tool.icon} size={18} /><span className="fs-header__long">{tool.label}</span><span className="fs-header__short">{tool.shortLabel ?? tool.label}</span>
          </a>
        ))}
      </nav>
      <div className="fs-header__actions">{actions}</div>
    </header>
  );
}

/* ---------- Bottom navigation (phones) ---------- */

type BottomNavItem = { id: string; label: string; icon: IconName; primary?: boolean; current?: boolean; onSelect: () => void };

export function BottomNav({ items, label = "Main actions" }: { items: BottomNavItem[]; label?: string }) {
  return (
    <nav className="fs-bottomnav" aria-label={label}>
      {items.map(item => (
        <button key={item.id} type="button" className={cx("fs-bottomnav__item", item.primary && "fs-bottomnav__item--primary")}
          aria-current={item.current ? "page" : undefined} onClick={item.onSelect}>
          <Icon name={item.icon} size={22} /><span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

/* ---------- Section panel (accordion) ---------- */

type SectionProps = { title: string; summary?: string; children: ReactNode; open?: boolean; onToggle?: (open: boolean) => void; defaultOpen?: boolean };

export function SectionPanel({ title, summary, children, open, onToggle, defaultOpen = false }: SectionProps) {
  const id = useId();
  const [inner, setInner] = useState(defaultOpen);
  const expanded = open ?? inner;
  const toggle = () => { const next = !expanded; setInner(next); onToggle?.(next); };
  return (
    <section className="fs-section">
      <h3 className="fs-section__heading">
        <button type="button" id={`${id}-b`} className="fs-section__button" aria-expanded={expanded} aria-controls={`${id}-p`} onClick={toggle}>
          <span><span className="fs-section__title">{title}</span>{summary && <span className="fs-section__summary">{summary}</span>}</span>
          <Icon name="chevronDown" size={18} />
        </button>
      </h3>
      <div id={`${id}-p`} role="region" aria-labelledby={`${id}-b`} className="fs-section__panel" hidden={!expanded}>{children}</div>
    </section>
  );
}

/* ---------- Tool row ---------- */

type ToolRowProps = { icon: IconName; title: string; description: string; status?: { tone: "ready" | "waiting"; label: string }; onOpen?: () => void; href?: string; disabledReason?: string };

/** One choice in the tool chooser: what it makes, and whether it is ready right now. */
export function ToolRow({ icon, title, description, status, onOpen, href, disabledReason }: ToolRowProps) {
  const body = (
    <>
      <span className="fs-toolrow__icon"><Icon name={icon} size={22} /></span>
      <span className="fs-toolrow__text">
        <span className="fs-toolrow__title">{title}</span>
        <span className="fs-toolrow__desc">{disabledReason ?? description}</span>
      </span>
      {status && <span className={`fs-badge fs-badge--${status.tone}`}>{status.label}</span>}
      <Icon name="chevronRight" size={18} />
    </>
  );
  return href
    ? <a className="fs-toolrow" href={href}>{body}</a>
    : <button type="button" className="fs-toolrow" onClick={onOpen} disabled={Boolean(disabledReason)}>{body}</button>;
}

/* ---------- Theme picker ---------- */

export type ThemeOption = { id: string; label: string; swatch: string };

type ThemePickerProps = { label: string; value: string; onChange: (id: string) => void; themes: ThemeOption[] };

/** The five poster palettes as a radio group: arrow keys move, one tab stop. */
export function ThemePicker({ label, value, onChange, themes }: ThemePickerProps) {
  const labelId = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const move = (event: KeyboardEvent, index: number) => {
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const target = (index + step + themes.length) % themes.length;
    const theme = themes[target];
    if (theme) { onChange(theme.id); refs.current[target]?.focus(); }
  };
  return (
    <div className="fs-field">
      <span className="fs-field__label" id={labelId}>{label}</span>
      <div className="fs-themes" role="radiogroup" aria-labelledby={labelId}>
        {themes.map((theme, index) => (
          <button key={theme.id} type="button" role="radio" aria-checked={theme.id === value} tabIndex={theme.id === value ? 0 : -1}
            ref={node => { refs.current[index] = node; }} className="fs-theme" onClick={() => onChange(theme.id)} onKeyDown={event => move(event, index)}>
            <span className="fs-theme__swatch" style={{ background: theme.swatch }} />
            <span>{theme.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Editor shell ----------
   The page layout for every tool. The editor is always reachable and the poster is always
   one tap away, at every width. */

type ShellProps = {
  editor: ReactNode; preview: ReactNode;
  /** Export and share buttons; they stay in reach on phones. */
  actions: ReactNode;
  onOpenDrafts?: () => void;
  editorTitle?: string;
};

export function EditorShell({ editor, preview, actions, onOpenDrafts, editorTitle = "Edit" }: ShellProps) {
  const breakpoint = useBreakpoint();
  const [tab, setTab] = useState<"edit" | "preview">("preview");
  const [sheet, setSheet] = useState(false);

  if (breakpoint === "wide") {
    return (
      <div className="fs-shell fs-shell--wide">
        <aside className="fs-shell__editor" aria-label={editorTitle}>{editor}</aside>
        <main className="fs-shell__preview">
          <div className="fs-shell__toolbar">{onOpenDrafts && <Button icon="folder" size="compact" onClick={onOpenDrafts}>Drafts</Button>}{actions}</div>
          {preview}
        </main>
      </div>
    );
  }
  if (breakpoint === "medium") {
    return (
      <div className="fs-shell fs-shell--medium">
        <main className="fs-shell__preview">
          <div className="fs-shell__toolbar">
            <Button icon="edit" onClick={() => setSheet(true)}>{editorTitle}</Button>
            {onOpenDrafts && <Button icon="folder" onClick={onOpenDrafts}>Drafts</Button>}
            {actions}
          </div>
          {preview}
        </main>
        <Drawer open={sheet} onClose={() => setSheet(false)} title={editorTitle}>{editor}</Drawer>
      </div>
    );
  }
  return (
    <div className="fs-shell fs-shell--compact">
      <main className="fs-shell__preview" hidden={tab !== "preview"}>{preview}</main>
      <section className="fs-shell__editor" hidden={tab !== "edit"} aria-label={editorTitle}>{editor}</section>
      <div className="fs-shell__bar">
        <BottomNav items={[
          { id: "edit", label: editorTitle, icon: "edit", current: tab === "edit", onSelect: () => setTab("edit") },
          { id: "preview", label: "Preview", icon: "eye", current: tab === "preview", onSelect: () => setTab("preview") },
          ...(onOpenDrafts ? [{ id: "drafts", label: "Drafts", icon: "folder" as const, onSelect: onOpenDrafts }] : [])
        ]} />
        <div className="fs-shell__bar-actions">{actions}</div>
      </div>
    </div>
  );
}
