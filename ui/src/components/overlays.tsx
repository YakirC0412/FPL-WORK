import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode
} from "react";
import { Icon } from "../icons/Icon";
import { Button, IconButton } from "./controls";
import "./overlays.css";

/* ---------- Dialog and Drawer ----------
   Both use the browser's own <dialog>: focus stays inside, Escape closes, the page behind
   cannot be reached, focus returns to the button that opened it, and it sits in the top
   layer, so nothing can cover it or clip it. */

type SheetProps = {
  open: boolean; onClose: () => void; title: string; children: ReactNode;
  footer?: ReactNode; description?: string;
};

function useModal(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const closed = () => onClose();
    dialog.addEventListener("close", closed);
    return () => dialog.removeEventListener("close", closed);
  }, [onClose]);
  // A click on the dim area is a click on the dialog element itself, not on its content.
  const onBackdrop = (event: React.MouseEvent<HTMLDialogElement>) => { if (event.target === event.currentTarget) onClose(); };
  return { ref, onBackdrop };
}

export function Dialog({ open, onClose, title, description, children, footer }: SheetProps) {
  const { ref, onBackdrop } = useModal(open, onClose);
  const titleId = useRef(`dlg-${Math.random().toString(36).slice(2)}`).current;
  return (
    <dialog ref={ref} className="fs-dialog" aria-labelledby={titleId} aria-describedby={description ? `${titleId}-d` : undefined} onClick={onBackdrop}>
      <div className="fs-dialog__panel">
        <header className="fs-dialog__head">
          <h2 id={titleId}>{title}</h2>
          <IconButton icon="close" label="Close" size="compact" onClick={onClose} />
        </header>
        {description && <p className="fs-dialog__description" id={`${titleId}-d`}>{description}</p>}
        <div className="fs-dialog__body">{children}</div>
        {footer && <footer className="fs-dialog__foot">{footer}</footer>}
      </div>
    </dialog>
  );
}

type ConfirmProps = {
  open: boolean; title: string; children: ReactNode; confirmLabel: string; cancelLabel?: string;
  tone?: "default" | "danger"; onConfirm: () => void; onCancel: () => void;
};

/** For choices with consequences, such as replacing unsaved edits. Cancel is the safe, first choice. */
export function ConfirmDialog({ open, title, children, confirmLabel, cancelLabel = "Cancel", tone = "default", onConfirm, onCancel }: ConfirmProps) {
  return (
    <Dialog open={open} onClose={onCancel} title={title}
      footer={<>
        <Button autoFocus onClick={onCancel}>{cancelLabel}</Button>
        <Button variant={tone === "danger" ? "danger" : "primary"} onClick={onConfirm}>{confirmLabel}</Button>
      </>}>
      {children}
    </Dialog>
  );
}

export function Drawer({ open, onClose, title, children, footer, side = "right" }: SheetProps & { side?: "right" | "left" | "bottom" }) {
  const { ref, onBackdrop } = useModal(open, onClose);
  const titleId = useRef(`drw-${Math.random().toString(36).slice(2)}`).current;
  return (
    <dialog ref={ref} className={`fs-drawer fs-drawer--${side}`} aria-labelledby={titleId} onClick={onBackdrop}>
      <div className="fs-drawer__panel">
        <header className="fs-dialog__head">
          <h2 id={titleId}>{title}</h2>
          <IconButton icon="close" label="Close" size="compact" onClick={onClose} />
        </header>
        <div className="fs-drawer__body">{children}</div>
        {footer && <footer className="fs-dialog__foot">{footer}</footer>}
      </div>
    </dialog>
  );
}

/* ---------- Toasts ----------
   They live in the top layer too, and are re-raised whenever a new one arrives, so a toast
   is always visible, even above an open dialog. */

type ToastTone = "info" | "success" | "danger";
type ToastItem = { id: number; tone: ToastTone; message: string };
type ToastApi = { show: (message: string, tone?: ToastTone) => void };

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error("useToast must be used inside <ToastProvider>.");
  return api;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const region = useRef<HTMLDivElement>(null);
  const next = useRef(0);
  const timers = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    window.clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems(current => current.filter(item => item.id !== id));
  }, []);

  const show = useCallback((message: string, tone: ToastTone = "info") => {
    const id = ++next.current;
    setItems(current => [...current.slice(-3), { id, tone, message }]);
    // Errors wait longer: they carry something to read and act on.
    timers.current.set(id, window.setTimeout(() => dismiss(id), tone === "danger" ? 8000 : 4000));
  }, [dismiss]);

  useEffect(() => {
    const element = region.current;
    if (!element) return;
    try {
      if (items.length) { if (element.matches(":popover-open")) element.hidePopover(); element.showPopover(); }
      else if (element.matches(":popover-open")) element.hidePopover();
    } catch { /* popover unsupported: the fixed position still shows it */ }
  }, [items]);

  const api = useMemo(() => ({ show }), [show]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div ref={region} popover="manual" className="fs-toasts" aria-label="Notifications">
        {items.map(item => (
          <div key={item.id} className={`fs-toast fs-toast--${item.tone}`} role={item.tone === "danger" ? "alert" : "status"}>
            <Icon name={item.tone === "danger" ? "alert" : item.tone === "success" ? "check" : "info"} size={18} />
            <span>{item.message}</span>
            <IconButton icon="close" label="Dismiss" size="compact" onClick={() => dismiss(item.id)} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
