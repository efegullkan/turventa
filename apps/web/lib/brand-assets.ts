/** Client-side helpers for the demo form's logo: shrink an uploaded image to a
 * size that is cheap to store and serve, and suggest a palette from it. */

const MAX_LOGO_WIDTH = 512;
const MAX_SVG_BYTES = 200_000;
const MAX_DATA_URL_LENGTH = 380_000;

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Dosya okunamadı."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Görsel açılamadı."));
    image.src = src;
  });
}

/** PNG/JPG/WebP are redrawn at most 512px wide (transparency kept as PNG); SVG is kept as is. */
export async function prepareLogo(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) {
    throw new Error("Logo PNG, JPG, WebP veya SVG olmalıdır.");
  }
  if (file.type === "image/svg+xml") {
    if (file.size > MAX_SVG_BYTES) throw new Error("SVG dosyası 200 KB'tan küçük olmalıdır.");
    return readAsDataUrl(file);
  }

  const image = await loadImage(await readAsDataUrl(file));
  for (const width of [MAX_LOGO_WIDTH, 360, 240]) {
    const scale = Math.min(1, width / image.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Görsel işlenemedi.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/png");
    if (dataUrl.length <= MAX_DATA_URL_LENGTH) return dataUrl;
  }
  throw new Error("Logo çok büyük; daha küçük bir dosya deneyin.");
}

/* ── colour suggestion ────────────────────────────────────────────── */

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const toHex = (value: number) =>
    Math.round((value + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export interface SuggestedColors {
  primary: string;
  secondary: string;
  accent: string;
}

/** The logo's most prominent saturated colour becomes the primary; the secondary is
 * a deep shade of it and the accent a lighter neighbour. Null for a grey/white-only logo. */
export async function suggestColorsFromLogo(dataUrl: string): Promise<SuggestedColors | null> {
  const image = await loadImage(dataUrl);
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0, size, size);
  const { data } = context.getImageData(0, 0, size, size);

  const buckets = Array.from({ length: 12 }, () => ({ weight: 0, h: 0, s: 0, l: 0 }));
  for (let index = 0; index < data.length; index += 4) {
    if (data[index + 3] < 200) continue;
    const [h, s, l] = rgbToHsl(data[index], data[index + 1], data[index + 2]);
    if (s < 0.22 || l < 0.12 || l > 0.9) continue;
    const bucket = buckets[Math.floor(h / 30) % 12];
    const weight = s;
    bucket.weight += weight;
    bucket.h += h * weight;
    bucket.s += s * weight;
    bucket.l += l * weight;
  }
  const ranked = buckets.filter((bucket) => bucket.weight > 0).sort((a, b) => b.weight - a.weight);
  if (ranked.length === 0) return null;

  const top = ranked[0];
  const hue = top.h / top.weight;
  const sat = Math.min(0.85, Math.max(0.45, top.s / top.weight));
  const light = Math.min(0.5, Math.max(0.38, top.l / top.weight));
  const second = ranked[1];
  const accentHue = second ? second.h / second.weight : (hue + 35) % 360;
  return {
    primary: hslToHex(hue, sat, light),
    secondary: hslToHex(hue, Math.min(0.6, sat), 0.14),
    accent: hslToHex(accentHue, 0.85, 0.62),
  };
}
