import type { SVGProps } from "react";

// One icon family: 24 px grid, 1.75 stroke, round joins. Drawn here so nothing depends on a library.
const PATHS = {
  edit: "M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Zm9.5-13.5 3 3",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Zm9.5 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  folder: "M3.5 7.5a2 2 0 0 1 2-2H10l2 2.5h6.5a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10Z",
  download: "M12 4v11m0 0 4-4m-4 4-4-4M5 19.5h14",
  share: "M12 15V4m0 0L8 8m4-4 4 4M6 12.5v5a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-5",
  check: "m5 12.5 4.5 4.5L19 7.5",
  close: "m6 6 12 12M18 6 6 18",
  chevronDown: "m6 9.5 6 6 6-6",
  chevronRight: "m9.5 6 6 6-6 6",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm5-1.5L20 20",
  alert: "M12 4 2.8 19.5h18.4L12 4Zm0 5.5v5m0 2.5v.01",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-9.5V16m0-7.5v.01",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.5 8a7.5 7.5 0 0 1 15 0",
  upload: "M12 16V5m0 0L8 9m4-4 4 4M5 19.5h14",
  refresh: "M20 11a8 8 0 0 0-14.3-4.5M4 4v3.5h3.5M4 13a8 8 0 0 0 14.3 4.5M20 20v-3.5h-3.5",
  trash: "M5 7h14M10 7V4.5h4V7m-7 0 .8 12a1.5 1.5 0 0 0 1.5 1.4h5.4a1.5 1.5 0 0 0 1.5-1.4L17 7",
  home: "M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1v-8Z",
  list: "M8.5 7H20M8.5 12H20M8.5 17H20M4.5 7v.01M4.5 12v.01M4.5 17v.01",
  trophy: "M8 4.5h8v5a4 4 0 0 1-8 0v-5Zm0 1.5H4.5v1.5A3 3 0 0 0 8 10.5M16 6h3.5v1.5a3 3 0 0 1-3.5 3M12 13.5V17m-3.5 3.5h7M10 17h4v3.5h-4V17Z",
  pitch: "M3.5 5.5h17v13h-17v-13ZM12 5.5v13M3.5 9.5H6v5H3.5m17-5H18v5h2.5M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  spark: "M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.5l-1.9-5.7L4.5 11l5.6-1.9L12 3.5Z"
} as const;

export type IconName = keyof typeof PATHS;

type IconProps = Omit<SVGProps<SVGSVGElement>, "name"> & { name: IconName; size?: number; title?: string };

/** Decorative by default (hidden from screen readers); pass `title` when the icon stands alone. */
export function Icon({ name, size = 20, title, ...rest }: IconProps) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"
      role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title} focusable="false" {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
