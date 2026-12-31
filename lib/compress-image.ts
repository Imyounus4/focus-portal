import type { ImageType } from "./recap";

const MAX_WIDTH = 1200;
/** Stops very long screenshots from getting too big. */
const MAX_HEIGHT = 2400;
const QUALITY = 0.7;
const TYPE: ImageType = "image/jpeg";

export type CompressedImage = {
  base64: string;
  mimeType: ImageType;
  /** For showing a preview. */
  dataUrl: string;
};

/** Shrinks a photo in the browser. Throws if it can't be opened. */
export async function compressImage(file: File): Promise<CompressedImage> {
  const url = URL.createObjectURL(file);
  try {
    // An <img> turns sideways phone photos the right way up.
    const image = new Image();
    image.src = url;
    await image.decode();

    const scale = Math.min(
      1,
      MAX_WIDTH / image.naturalWidth,
      MAX_HEIGHT / image.naturalHeight,
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available.");
    // JPEG has no transparency, and would turn it black.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL(TYPE, QUALITY);
    return {
      base64: dataUrl.slice(dataUrl.indexOf(",") + 1),
      mimeType: TYPE,
      dataUrl,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
