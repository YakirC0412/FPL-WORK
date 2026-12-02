// Picture helpers: shrinking uploads, and cutting a player out of their photo in the browser.

/** Reads an uploaded image and shrinks it so a draft stays small enough to save. */
export function readImage(file: File, max = 1200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Image could not be loaded"));
      image.onload = () => {
        const scale = Math.min(1, max / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png", 0.94));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

type ModelBundle = { model: any; processor: any; RawImage: any };
let modelPromise: Promise<ModelBundle> | null = null;

const TOOLKIT = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.2.0";

async function loadModel(report: (message: string) => void): Promise<ModelBundle> {
  if (modelPromise) return modelPromise;
  modelPromise = (async () => {
    report("Loading AI…");
    const toolkit = await import(/* @vite-ignore */ TOOLKIT);
    const { env, AutoModel, AutoProcessor, RawImage } = toolkit;
    env.allowLocalModels = false;
    if (env.backends?.onnx?.wasm) env.backends.onnx.wasm.proxy = false;
    const progress_callback = (progress: { status?: string; progress?: number }) => {
      if (progress?.status === "progress" && Number.isFinite(progress.progress)) report(`Loading ${Math.round(progress.progress as number)}%`);
    };
    let device = (navigator as unknown as { gpu?: unknown }).gpu ? "webgpu" : "wasm";
    let model;
    try { model = await AutoModel.from_pretrained("Xenova/modnet", { device, progress_callback }); }
    catch (error) {
      if (device !== "webgpu") throw error;
      device = "wasm";
      report("Loading fallback…");
      model = await AutoModel.from_pretrained("Xenova/modnet", { device, progress_callback });
    }
    const processor = await AutoProcessor.from_pretrained("Xenova/modnet", { progress_callback });
    return { model, processor, RawImage };
  })().catch(error => { modelPromise = null; throw error; });
  return modelPromise;
}

/** Returns the photo with a transparent background. The first run downloads the AI model; nothing is uploaded. */
export async function removeBackground(source: string, report: (message: string) => void): Promise<string> {
  const { model, processor, RawImage } = await loadModel(report);
  report("Cutting out player…");
  const blob = await fetch(source).then(response => response.blob());
  const image = await RawImage.fromBlob(blob);
  const { pixel_values } = await processor(image);
  const { output } = await model({ input: pixel_values });
  const mask = (await RawImage.fromTensor(output[0].mul(255).to("uint8")).resize(image.width, image.height)).data as Uint8Array;
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is unavailable");
  context.drawImage(image.toCanvas(), 0, 0);
  const pixels = context.getImageData(0, 0, image.width, image.height);
  for (let pixel = 0; pixel < mask.length; pixel++) pixels.data[4 * pixel + 3] = mask[pixel] ?? 255;
  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL("image/png");
}
