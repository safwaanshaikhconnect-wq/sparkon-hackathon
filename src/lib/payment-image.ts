import { REGISTRATION_CONFIG } from "./registration-config";
import type { PaymentProofInput } from "./registration-validation";

const MAX_DIMENSION = 1400;
const JPEG_QUALITY = 0.82;
const DIRECT_KEEP_MAX_BYTES = 350 * 1024;
const ALLOWED_EXT_RE = /\.(jpe?g|png)$/i;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image file."));
      }
    };
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("The selected file is not a valid image."));
    img.src = src;
  });
}

function estimateBase64Bytes(base64: string): number {
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

/**
 * Validates that the file is JPG or PNG (<= 5 MB), compresses large phone
 * screenshots in-browser via Canvas so Apps Script uploads stay fast, and
 * returns base64 + preview dataUrl.
 */
export async function processPaymentScreenshot(
  file: File
): Promise<PaymentProofInput> {
  const mimeLower = file.type.toLowerCase();
  const isJpg = mimeLower === "image/jpeg" || mimeLower === "image/jpg";
  const isPng = mimeLower === "image/png";

  if ((!isJpg && !isPng) || !ALLOWED_EXT_RE.test(file.name)) {
    throw new Error("Only JPG or PNG screenshots are allowed.");
  }

  if (file.size <= 0) {
    throw new Error("The selected image file is empty.");
  }

  if (file.size > REGISTRATION_CONFIG.maxPaymentFileBytes) {
    throw new Error("Screenshot must be 5 MB or smaller.");
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const normalizedMime: "image/jpeg" | "image/png" = isPng
    ? "image/png"
    : "image/jpeg";

  if (
    file.size <= DIRECT_KEEP_MAX_BYTES &&
    img.naturalWidth <= MAX_DIMENSION &&
    img.naturalHeight <= MAX_DIMENSION
  ) {
    const commaIdx = rawDataUrl.indexOf(",");
    const base64 = commaIdx >= 0 ? rawDataUrl.slice(commaIdx + 1) : rawDataUrl;
    return {
      fileName: file.name,
      mimeType: normalizedMime,
      base64,
      dataUrl: rawDataUrl,
      sizeBytes: file.size,
    };
  }

  const scale = Math.min(
    1,
    MAX_DIMENSION / Math.max(img.naturalWidth, img.naturalHeight, 1)
  );
  const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
  const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not process image in this browser.");
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const compressedDataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  const commaIdx = compressedDataUrl.indexOf(",");
  const base64 =
    commaIdx >= 0 ? compressedDataUrl.slice(commaIdx + 1) : compressedDataUrl;
  const sizeBytes = estimateBase64Bytes(base64);

  if (sizeBytes > 1.5 * 1024 * 1024) {
    throw new Error(
      "Screenshot is still too large after compression. Please crop or pick a smaller JPG/PNG."
    );
  }

  const baseName = file.name.replace(/\.[^.]+$/, "");
  return {
    fileName: `${baseName}.jpg`,
    mimeType: "image/jpeg",
    base64,
    dataUrl: compressedDataUrl,
    sizeBytes,
  };
}
