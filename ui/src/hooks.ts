import { useEffect, useState } from "react";

export type Breakpoint = "compact" | "medium" | "wide";

// Same limits as --bp-medium and --bp-wide in tokens.css.
const MEDIUM = 900;
const WIDE = 1280;

function read(): Breakpoint {
  const width = window.innerWidth;
  return width >= WIDE ? "wide" : width >= MEDIUM ? "medium" : "compact";
}

/**
 * compact: under 900 px (phones), one column with Edit and Preview tabs.
 * medium: 900 to 1279 px (tablets, small laptops), preview with the editor in a side sheet.
 * wide: 1280 px and up, editor and preview side by side.
 */
export function useBreakpoint(): Breakpoint {
  const [breakpoint, setBreakpoint] = useState<Breakpoint>(read);
  useEffect(() => {
    const queries = [`(min-width: ${MEDIUM}px)`, `(min-width: ${WIDE}px)`].map(query => window.matchMedia(query));
    const update = () => setBreakpoint(read());
    queries.forEach(query => query.addEventListener("change", update));
    return () => queries.forEach(query => query.removeEventListener("change", update));
  }, []);
  return breakpoint;
}
