import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import "./controls.css";

export type ComboOption = { id: string; label: string; meta?: string };

type ComboboxProps = {
  label: string;
  value: string;
  onChange: (text: string) => void;
  /** Already filtered by the caller, so the caller decides how matching works. */
  options: ComboOption[];
  onSelect: (option: ComboOption) => void;
  hint?: string;
  placeholder?: string;
  /** Shown when the text matches nothing. */
  emptyText?: string;
};

/**
 * Searchable text field following the WAI-ARIA combobox pattern (the player picker).
 * The list opens in the browser's top layer, so it is never clipped by a scrolling
 * editor panel or hidden behind a dialog.
 */
export function Combobox({ label, value, onChange, options, onSelect, hint, placeholder, emptyText = "No match" }: ComboboxProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [box, setBox] = useState({ left: 0, top: 0, width: 0 });
  const showList = open && value.trim().length > 0;

  useEffect(() => setActive(0), [value, options.length]);

  // Follow the input while the page scrolls or resizes.
  useLayoutEffect(() => {
    if (!showList) { try { list.current?.hidePopover(); } catch { /* already hidden */ } return; }
    const place = () => {
      const rect = input.current?.getBoundingClientRect();
      if (rect) setBox({ left: rect.left, top: rect.bottom + 4, width: rect.width });
    };
    place();
    try { if (!list.current?.matches(":popover-open")) list.current?.showPopover(); } catch { /* popover unsupported: falls back to fixed */ }
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => { window.removeEventListener("scroll", place, true); window.removeEventListener("resize", place); };
  }, [showList, options.length]);

  const choose = (option: ComboOption) => { onSelect(option); setOpen(false); };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); setActive(index => Math.min(options.length - 1, index + 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive(index => Math.max(0, index - 1)); }
    else if (event.key === "Enter" && showList && options[active]) { event.preventDefault(); choose(options[active]); }
    else if (event.key === "Escape" && showList) { event.preventDefault(); event.stopPropagation(); setOpen(false); }
  };

  const activeId = showList && options[active] ? `${id}-o${active}` : undefined;

  return (
    <div className="fs-field">
      <label className="fs-field__label" htmlFor={id}>{label}</label>
      <input
        ref={input} id={id} className="fs-input" type="text" role="combobox" autoComplete="off" spellCheck={false} dir="auto"
        aria-expanded={showList} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={activeId}
        aria-describedby={hint ? `${id}-hint` : undefined} placeholder={placeholder} value={value}
        onChange={event => { onChange(event.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={onKeyDown}
      />
      {hint && <p className="fs-field__hint" id={`${id}-hint`}>{hint}</p>}
      <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} popover="manual" className="fs-combo__list"
        style={{ left: box.left, top: box.top, width: box.width }} hidden={!showList}>
        {options.length === 0 && <li className="fs-combo__empty" role="presentation">{emptyText}</li>}
        {options.map((option, index) => (
          <li key={option.id} id={`${id}-o${index}`} role="option" aria-selected={index === active} className="fs-combo__option"
            data-active={index === active || undefined} onMouseDown={event => { event.preventDefault(); choose(option); }}
            onMouseMove={() => setActive(index)}>
            <span dir="auto">{option.label}</span>{option.meta && <span className="fs-combo__meta">{option.meta}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
