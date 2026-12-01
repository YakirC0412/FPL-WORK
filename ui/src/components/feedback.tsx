import type { ReactNode } from "react";
import { Icon, type IconName } from "../icons/Icon";
import { Button } from "./controls";
import "./feedback.css";

/** A bar for a loading step. `value` is 0 to 100; omit it when the length is unknown. */
export function Progress({ label, value }: { label: string; value?: number }) {
  return (
    <div className="fs-progress">
      <div className="fs-progress__head">
        <span>{label}</span>{value !== undefined && <span data-numeric>{Math.round(value)}%</span>}
      </div>
      <div className="fs-progress__track" role="progressbar" aria-label={label}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={value === undefined ? undefined : Math.round(value)}>
        <div className="fs-progress__bar" data-indeterminate={value === undefined || undefined} style={value === undefined ? undefined : { width: `${value}%` }} />
      </div>
    </div>
  );
}

/** Placeholder shapes while real content loads. Hidden from screen readers; announce loading elsewhere. */
export function Skeleton({ lines = 3, height = "1rem" }: { lines?: number; height?: string }) {
  return (
    <div className="fs-skeleton" aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => <span key={index} style={{ height, width: index === lines - 1 && lines > 1 ? "60%" : "100%" }} />)}
    </div>
  );
}

type MessageProps = { title: string; children?: ReactNode; icon?: IconName; action?: ReactNode };

/** Teaches what to do next instead of saying "nothing here". */
export function EmptyState({ title, children, icon = "folder", action }: MessageProps) {
  return (
    <div className="fs-empty">
      <Icon name={icon} size={28} />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

/** Names the problem and the way out. */
export function ErrorState({ title, children, onRetry, retryLabel = "Try again" }: Omit<MessageProps, "icon" | "action"> & { onRetry?: () => void; retryLabel?: string }) {
  return (
    <div className="fs-empty fs-empty--error" role="alert">
      <Icon name="alert" size={28} />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {onRetry && <Button icon="refresh" onClick={onRetry}>{retryLabel}</Button>}
    </div>
  );
}

type BannerProps = { tone: "info" | "success" | "warning" | "danger"; title?: string; children: ReactNode; action?: ReactNode };
const BANNER_ICON: Record<BannerProps["tone"], IconName> = { info: "info", success: "check", warning: "alert", danger: "alert" };

/** An inline notice that stays in the flow of the page. */
export function Banner({ tone, title, children, action }: BannerProps) {
  return (
    <div className={`fs-banner fs-banner--${tone}`} role={tone === "danger" || tone === "warning" ? "alert" : "status"}>
      <Icon name={BANNER_ICON[tone]} size={20} />
      <div className="fs-banner__body">{title && <strong>{title}</strong>}<span>{children}</span></div>
      {action}
    </div>
  );
}
