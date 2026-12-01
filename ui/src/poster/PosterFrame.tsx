import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import "./poster.css";

export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1350;
export type PosterTheme = "champions" | "plain" | "silver" | "ice" | "emerald";

type PosterFrameProps = {
  theme: PosterTheme;
  children: ReactNode;
  /** The unscaled 1080 x 1350 element. Export reads this one. */
  posterRef?: Ref<HTMLDivElement>;
  label?: string;
};

/**
 * Shows a poster at any screen width. The poster is always laid out at its real size
 * (1080 x 1350) and only scaled for display, so what you preview is what is exported.
 */
export function PosterFrame({ theme, children, posterRef, label = "Poster preview" }: PosterFrameProps) {
  const outer = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);

  useLayoutEffect(() => {
    const element = outer.current;
    if (!element) return;
    const measure = () => setScale(Math.min(1, element.clientWidth / POSTER_WIDTH));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const style: CSSProperties = { width: POSTER_WIDTH, height: POSTER_HEIGHT, transform: `scale(${scale})` };
  return (
    <div ref={outer} className="fs-posterframe" role="img" aria-label={label}
      style={{ height: POSTER_HEIGHT * scale, maxWidth: POSTER_WIDTH }}>
      <div ref={posterRef} className="fs-poster" data-poster-theme={theme} style={style}>{children}</div>
    </div>
  );
}

type FitTextProps = {
  text: string;
  /** Largest and smallest font size in poster pixels (the 1080 px canvas). */
  max: number; min: number;
  /** Lines allowed once the text no longer fits on one line at the smallest size. */
  lines?: number;
  className?: string;
  /** Called when even the smallest size with all lines does not fit, so the editor can warn. */
  onTruncate?: (truncated: boolean) => void;
};

/**
 * Text that always fits its box: it shrinks first, then wraps onto a second line, and only
 * then is cut with an ellipsis (and reported). Long English and Hebrew names both work.
 */
export function FitText({ text, max, min, lines = 2, className, onTruncate }: FitTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const report = useRef(onTruncate);
  report.current = onTruncate;

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const parent = element.parentElement;
    const fit = () => {
      element.style.cssText = `display:block;max-width:100%;font-size:${max}px;white-space:nowrap;overflow:hidden;text-overflow:clip;`;
      let size = max;
      while (element.scrollWidth > element.clientWidth && size > min) { size -= 1; element.style.fontSize = `${size}px`; }
      let truncated = false;
      if (element.scrollWidth > element.clientWidth) {
        // Smallest size and still too wide: allow wrapping, at the larger size that fits the lines.
        element.style.whiteSpace = "normal";
        element.style.display = "-webkit-box";
        element.style.setProperty("-webkit-line-clamp", String(lines));
        element.style.setProperty("-webkit-box-orient", "vertical");
        element.style.textOverflow = "ellipsis";
        element.style.fontSize = `${min}px`;
        truncated = element.scrollHeight > element.clientHeight + 1;
      }
      report.current?.(truncated);
    };
    fit();
    const observer = new ResizeObserver(fit);
    if (parent) observer.observe(parent);
    document.fonts?.ready.then(fit);
    return () => observer.disconnect();
  }, [text, max, min, lines]);

  return <span ref={ref} className={className} dir="auto">{text}</span>;
}
