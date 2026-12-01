import { toCanvas } from "html-to-image";
import { POSTER_HEIGHT, POSTER_WIDTH } from "./PosterFrame";

export const EXPORT_SCALE = 3;
export const EXPORT_WIDTH = POSTER_WIDTH * EXPORT_SCALE;   // 3240
export const EXPORT_HEIGHT = POSTER_HEIGHT * EXPORT_SCALE; // 4050

export type ExportEngine = "html-to-image" | "html2canvas";

type Html2Canvas = (element: HTMLElement, options: Record<string, unknown>) => Promise<HTMLCanvasElement>;

async function waitForAssets(root: HTMLElement) {
  await document.fonts?.ready;
  await Promise.all([...root.querySelectorAll("img")].map(image =>
    image.complete && image.naturalWidth
      ? image.decode().catch(() => undefined)
      : new Promise<void>(resolve => { image.addEventListener("load", () => resolve(), { once: true }); image.addEventListener("error", () => resolve(), { once: true }); })));
}

/**
 * Draws a copy of the poster at full size, off screen and unscaled, and returns it as a PNG.
 * The engine is a parameter because two libraries are being compared (see docs/EXPORT_TRIAL.md);
 * html2canvas is the one the current pages use and must be loaded separately.
 */
export async function exportPoster(poster: HTMLElement, engine: ExportEngine = "html-to-image"): Promise<Blob> {
  const mount = document.createElement("div");
  Object.assign(mount.style, { position: "fixed", left: "0", top: "0", width: `${POSTER_WIDTH}px`, height: `${POSTER_HEIGHT}px`, overflow: "hidden", pointerEvents: "none", zIndex: "-1", opacity: "0" }); // invisible while it renders; the libraries read the copy's own styles, not this wrapper's
  const copy = poster.cloneNode(true) as HTMLElement;
  Object.assign(copy.style, { position: "relative", transform: "none", width: `${POSTER_WIDTH}px`, height: `${POSTER_HEIGHT}px`, margin: "0" });
  mount.appendChild(copy);
  document.body.appendChild(mount);
  try {
    await waitForAssets(copy);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    let canvas: HTMLCanvasElement;
    if (engine === "html2canvas") {
      const html2canvas = (window as unknown as { html2canvas?: Html2Canvas }).html2canvas;
      if (!html2canvas) throw new Error("html2canvas is not loaded.");
      canvas = await html2canvas(copy, { width: POSTER_WIDTH, height: POSTER_HEIGHT, scale: EXPORT_SCALE, backgroundColor: null, useCORS: true, logging: false, scrollX: 0, scrollY: 0, windowWidth: POSTER_WIDTH, windowHeight: POSTER_HEIGHT });
    } else {
      canvas = await toCanvas(copy, { width: POSTER_WIDTH, height: POSTER_HEIGHT, pixelRatio: EXPORT_SCALE, cacheBust: false });
    }
    if (canvas.width !== EXPORT_WIDTH || canvas.height !== EXPORT_HEIGHT) {
      throw new Error(`Unexpected export size ${canvas.width} x ${canvas.height}; expected ${EXPORT_WIDTH} x ${EXPORT_HEIGHT}.`);
    }
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG encoding failed.")), "image/png"));
  } finally {
    mount.remove();
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Opens the phone's share sheet when it can share files; returns false when it cannot. */
export async function sharePoster(blob: Blob, filename: string, title: string): Promise<boolean> {
  const file = new File([blob], filename, { type: "image/png" });
  if (!navigator.canShare?.({ files: [file] })) return false;
  try { await navigator.share({ files: [file], title }); return true; }
  catch (error) { if ((error as DOMException).name === "AbortError") return true; throw error; }
}
