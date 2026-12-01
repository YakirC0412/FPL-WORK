import {
  forwardRef, useId, useRef, useState,
  type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes
} from "react";
import { Icon, type IconName } from "../icons/Icon";
import "./controls.css";

const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(" ");

/* ---------- Buttons ---------- */

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "default" | "compact";
  icon?: IconName;
  /** Shows progress and blocks repeat clicks; the label stays so the button keeps its width. */
  loading?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "default", icon, loading, className, children, disabled, type = "button", ...rest }, ref
) {
  return (
    <button
      ref={ref} type={type} className={cx("fs-button", `fs-button--${variant}`, size === "compact" && "fs-button--compact", className)}
      disabled={disabled} aria-disabled={loading || undefined} aria-busy={loading || undefined}
      data-loading={loading || undefined} {...rest}
      onClick={event => { if (loading) { event.preventDefault(); return; } rest.onClick?.(event); }}
    >
      {loading ? <span className="fs-spinner" aria-hidden="true" /> : icon ? <Icon name={icon} size={18} /> : null}
      <span>{children}</span>
    </button>
  );
});

type IconButtonProps = Omit<ButtonProps, "children" | "icon"> & { icon: IconName; label: string };

/** Icon-only button. The label is required: it is the accessible name and the tooltip. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon, label, variant = "ghost", size = "default", className, type = "button", ...rest }, ref
) {
  return (
    <button ref={ref} type={type} aria-label={label} title={label}
      className={cx("fs-button", "fs-icon-button", `fs-button--${variant}`, size === "compact" && "fs-button--compact", className)} {...rest}>
      <Icon name={icon} size={20} />
    </button>
  );
});

/* ---------- Fields ---------- */

type FieldFrameProps = { id: string; label: string; hint?: string; error?: string; children: ReactNode; optional?: boolean };

function FieldFrame({ id, label, hint, error, children, optional }: FieldFrameProps) {
  return (
    <div className="fs-field" data-invalid={error ? "true" : undefined}>
      <label className="fs-field__label" htmlFor={id}>{label}{optional && <span className="fs-field__optional"> (optional)</span>}</label>
      {children}
      {hint && !error && <p className="fs-field__hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="fs-field__error" id={`${id}-error`} role="alert"><Icon name="alert" size={16} />{error}</p>}
    </div>
  );
}

const describedBy = (id: string, hint?: string, error?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & { label: string; hint?: string; error?: string; optional?: boolean; id?: string };

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField({ label, hint, error, optional, id, className, ...rest }, ref) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <FieldFrame id={fieldId} label={label} hint={hint} error={error} optional={optional}>
      <input ref={ref} id={fieldId} className={cx("fs-input", className)} aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error)} dir="auto" {...rest} />
    </FieldFrame>
  );
});

/** Numbers use a text keypad on phones (inputMode) so values like 36.7 are easy to type. */
export const NumberField = forwardRef<HTMLInputElement, TextFieldProps>(function NumberField({ label, hint, error, optional, id, className, ...rest }, ref) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <FieldFrame id={fieldId} label={label} hint={hint} error={error} optional={optional}>
      <input ref={ref} id={fieldId} className={cx("fs-input", "fs-input--number", className)} type="text" inputMode="decimal"
        aria-invalid={error ? true : undefined} aria-describedby={describedBy(fieldId, hint, error)} data-numeric {...rest} />
    </FieldFrame>
  );
});

type TextAreaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & { label: string; hint?: string; error?: string; optional?: boolean; id?: string };

/** Longer text. With `maxLength` it shows how much of the limit is used. */
export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea({ label, hint, error, optional, id, className, maxLength, value, ...rest }, ref) {
  const generated = useId();
  const fieldId = id ?? generated;
  const used = typeof value === "string" ? value.length : undefined;
  const counter = maxLength && used !== undefined ? `${used}/${maxLength}` : undefined;
  return (
    <FieldFrame id={fieldId} label={label} hint={[hint, counter].filter(Boolean).join(" · ") || undefined} error={error} optional={optional}>
      <textarea ref={ref} id={fieldId} className={cx("fs-input", "fs-textarea", className)} aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint || counter, error)} dir="auto" maxLength={maxLength} value={value} {...rest} />
    </FieldFrame>
  );
});

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & { label: string; hint?: string; error?: string; id?: string };

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ label, hint, error, id, className, children, ...rest }, ref) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <FieldFrame id={fieldId} label={label} hint={hint} error={error}>
      <span className="fs-select">
        <select ref={ref} id={fieldId} className={cx("fs-input", className)} aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, hint, error)} {...rest}>{children}</select>
        <Icon name="chevronDown" size={18} />
      </span>
    </FieldFrame>
  );
});

/* ---------- Switch ---------- */

type SwitchProps = { label: string; description?: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean };

export function Switch({ label, description, checked, onChange, disabled }: SwitchProps) {
  const id = useId();
  return (
    <div className="fs-switch">
      <div>
        <label className="fs-switch__label" htmlFor={id}>{label}</label>
        {description && <p className="fs-field__hint" id={`${id}-d`}>{description}</p>}
      </div>
      <button id={id} type="button" role="switch" aria-checked={checked} aria-describedby={description ? `${id}-d` : undefined}
        disabled={disabled} className="fs-switch__track" onClick={() => onChange(!checked)}>
        <span className="fs-switch__thumb" />
      </button>
    </div>
  );
}

/* ---------- Segmented control (a radio group that looks like tabs) ---------- */

type SegmentedProps<T extends string> = {
  label: string; value: T; onChange: (value: T) => void;
  options: ReadonlyArray<{ value: T; label: string; icon?: IconName }>;
  hideLabel?: boolean;
};

export function SegmentedControl<T extends string>({ label, value, onChange, options, hideLabel }: SegmentedProps<T>) {
  const group = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const move = (index: number) => {
    const next = options[(index + options.length) % options.length];
    if (!next) return;
    onChange(next.value);
    refs.current[(index + options.length) % options.length]?.focus();
  };
  return (
    <div className="fs-field">
      <span className={hideLabel ? "visually-hidden" : "fs-field__label"} id={`${group}-l`}>{label}</span>
      <div className="fs-segmented" role="radiogroup" aria-labelledby={`${group}-l`}>
        {options.map((option, index) => {
          const selected = option.value === value;
          return (
            <button key={option.value} type="button" role="radio" aria-checked={selected} tabIndex={selected ? 0 : -1}
              ref={node => { refs.current[index] = node; }} className="fs-segmented__option"
              onClick={() => onChange(option.value)}
              onKeyDown={event => {
                if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); move(index + 1); }
                if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); move(index - 1); }
              }}>
              {option.icon && <Icon name={option.icon} size={16} />}{option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- File drop ---------- */

type FileDropProps = {
  label: string; accept: string; hint?: string; onFile: (file: File) => void;
  /** Largest file accepted, in megabytes. */
  maxMegabytes?: number; onReject?: (reason: string) => void;
};

export function FileDrop({ label, accept, hint, onFile, maxMegabytes = 8, onReject }: FileDropProps) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const take = (file?: File) => {
    if (!file) return;
    if (file.size > maxMegabytes * 1024 * 1024) { onReject?.(`That file is larger than ${maxMegabytes} MB.`); return; }
    onFile(file);
  };
  return (
    <div className="fs-filedrop" data-over={over || undefined}
      onDragOver={event => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={event => { event.preventDefault(); setOver(false); take(event.dataTransfer.files[0]); }}>
      <Icon name="upload" size={22} />
      <div>
        <Button size="compact" icon="folder" onClick={() => input.current?.click()}>{label}</Button>
        <p className="fs-field__hint">{hint ?? "Or drop a file here."}</p>
      </div>
      <input ref={input} type="file" accept={accept} className="visually-hidden" tabIndex={-1} aria-hidden="true"
        onChange={event => { take(event.target.files?.[0]); event.target.value = ""; }} />
    </div>
  );
}
