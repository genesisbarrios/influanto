// Drawing and encoding for the GIF Maker (app/GIF-Maker). Everything runs in
// the browser: frames are drawn on a canvas and encoded with gifenc, so the
// live preview and the downloaded GIF come from the same renderFrame().
import { GIFEncoder, quantize, applyPalette } from "gifenc";

export type Effect =
  | "none" | "spin" | "flip" | "rock" | "tilt"
  | "rotate" | "swing" | "pulse" | "bounce" | "float" | "shake" | "wobble";

export const EFFECTS: { key: Effect; label: string; group: "3D" | "2D" | "" }[] = [
  { key: "none", label: "None", group: "" },
  { key: "spin", label: "360° Spin", group: "3D" },
  { key: "flip", label: "Coin Flip", group: "3D" },
  { key: "rock", label: "Rock (side to side)", group: "3D" },
  { key: "tilt", label: "Tilt (up and down)", group: "3D" },
  { key: "rotate", label: "Rotate", group: "2D" },
  { key: "swing", label: "Swing", group: "2D" },
  { key: "pulse", label: "Pulse", group: "2D" },
  { key: "bounce", label: "Bounce", group: "2D" },
  { key: "float", label: "Float", group: "2D" },
  { key: "shake", label: "Shake", group: "2D" },
  { key: "wobble", label: "Wobble", group: "2D" },
];

export type Filter = "none" | "grayscale" | "sepia" | "invert";
export type BackSide = "mirror" | "readable";

export interface RenderOpts {
  effect: Effect;
  depth: number;        // 1 (strong perspective) .. 5 (flat)
  background: string;   // css color
  transparent: boolean;
  filter: Filter;
  caption: string;
  captionPos: "top" | "bottom";
  backSide: BackSide;
  fit: "contain" | "cover";
}

type Src = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement | ImageBitmap;

export function sourceSize(src: Src): { w: number; h: number } {
  const v = src as HTMLVideoElement;
  if (typeof v.videoWidth === "number" && v.videoWidth) return { w: v.videoWidth, h: v.videoHeight };
  const i = src as HTMLImageElement;
  if (typeof i.naturalWidth === "number" && i.naturalWidth) return { w: i.naturalWidth, h: i.naturalHeight };
  return { w: Number(src.width) || 1, h: Number(src.height) || 1 };
}

// How much of the frame the picture fills, so motion never clips at the edges
function padFor(effect: Effect, W: number, H: number, cw: number, ch: number): number {
  switch (effect) {
    case "none": return 1;
    case "spin": case "flip": case "rock": case "tilt": return 0.8;
    case "rotate": return Math.min(W, H) / Math.hypot(cw, ch);
    case "swing": return 0.72;
    case "pulse": return 0.86;
    case "bounce": case "float": return 0.84;
    case "shake": return 0.9;
    case "wobble": return 0.86;
  }
}

// Draws one picture rotated in 3D around the vertical (axis "y") or horizontal
// (axis "x") axis with perspective, as thin strips that each get their own scale.
function draw3D(
  ctx: CanvasRenderingContext2D, front: Src, back: Src | null, backSide: BackSide,
  axis: "x" | "y", theta: number, cx: number, cy: number, cw: number, ch: number, f: number
) {
  const cos = Math.cos(theta), sin = Math.sin(theta);
  const facingBack = cos < 0;
  const img = facingBack && back ? back : front;
  const { w: sw, h: sh } = sourceSize(img);
  // On the back side the strips naturally appear mirrored; "readable" (and a
  // separate back image) flips the source so text reads correctly.
  const flipSrc = facingBack && (back !== null || backSide === "readable");
  const along = axis === "y" ? cw : ch;           // length along the rotating direction
  const across = axis === "y" ? ch : cw;
  const srcAlong = axis === "y" ? sw : sh;
  const n = Math.max(2, Math.min(600, Math.ceil(along)));
  const proj = (u: number) => {
    const z = u * sin;
    const s = f / (f + z);
    return { p: u * cos * s, s };
  };
  for (let j = 0; j < n; j++) {
    const a0 = j / n, a1 = (j + 1) / n;
    const u0 = (a0 - 0.5) * along, u1 = (a1 - 0.5) * along;
    const P0 = proj(u0), P1 = proj(u1);
    const lo = Math.min(P0.p, P1.p), hi = Math.max(P0.p, P1.p);
    const size = hi - lo;
    if (size < 0.01) continue;
    const s = (P0.s + P1.s) / 2;
    const srcStart = (flipSrc ? 1 - a1 : a0) * srcAlong;
    const srcLen = srcAlong / n;
    const len = across * s;
    if (axis === "y") {
      ctx.drawImage(img, srcStart, 0, srcLen, sh, cx + lo, cy - len / 2, size + 0.7, len);
    } else {
      ctx.drawImage(img, 0, srcStart, sw, srcLen, cx - len / 2, cy + lo, len, size + 0.7);
    }
  }
}

function fitRect(src: Src, W: number, H: number, fit: "contain" | "cover") {
  const { w, h } = sourceSize(src);
  const k = fit === "cover" ? Math.max(W / w, H / h) : Math.min(W / w, H / h);
  return { cw: w * k, ch: h * k };
}

/** Draws frame at loop phase p (0..1) of `src` onto ctx (size W x H). */
export function renderFrame(
  ctx: CanvasRenderingContext2D, W: number, H: number, src: Src, back: Src | null, p: number, o: RenderOpts, alpha = 1
) {
  if (alpha >= 1) {
    ctx.clearRect(0, 0, W, H);
    if (!o.transparent) { ctx.fillStyle = o.background; ctx.fillRect(0, 0, W, H); }
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingQuality = "high";
  const base = fitRect(src, W, H, o.fit);
  const pad = padFor(o.effect, W, H, base.cw, base.ch);
  const cw = base.cw * pad, ch = base.ch * pad;
  const cx = W / 2, cy = H / 2;
  const TAU = Math.PI * 2;
  const f = Math.max(W, H) * o.depth;
  const flat = (fn?: () => void) => {
    ctx.save();
    ctx.translate(cx, cy);
    fn?.();
    ctx.drawImage(src, -cw / 2, -ch / 2, cw, ch);
    ctx.restore();
  };
  if (o.fit === "cover" && o.effect === "none") {
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  }
  switch (o.effect) {
    case "none": flat(); break;
    case "spin": draw3D(ctx, src, back, o.backSide, "y", TAU * p, cx, cy, cw, ch, f); break;
    case "flip": draw3D(ctx, src, back, o.backSide, "x", TAU * p, cx, cy, cw, ch, f); break;
    case "rock": draw3D(ctx, src, null, o.backSide, "y", 0.55 * Math.sin(TAU * p), cx, cy, cw, ch, f); break;
    case "tilt": draw3D(ctx, src, null, o.backSide, "x", 0.55 * Math.sin(TAU * p), cx, cy, cw, ch, f); break;
    case "rotate": flat(() => ctx.rotate(TAU * p)); break;
    case "swing":
      ctx.save();
      ctx.translate(cx, cy - ch / 2 - H * 0.04);
      ctx.rotate(0.35 * Math.sin(TAU * p));
      ctx.drawImage(src, -cw / 2, H * 0.04, cw, ch);
      ctx.restore();
      break;
    case "pulse": flat(() => { const k = 1 + 0.12 * Math.sin(TAU * p); ctx.scale(k, k); }); break;
    case "bounce": flat(() => ctx.translate(0, H * 0.07 - Math.abs(Math.sin(Math.PI * p)) * H * 0.14)); break;
    case "float": flat(() => ctx.translate(0, Math.sin(TAU * p) * H * 0.07)); break;
    case "shake": flat(() => ctx.translate(Math.sin(TAU * 4 * p) * W * 0.04, 0)); break;
    case "wobble": flat(() => { const k = 0.08 * Math.sin(TAU * 2 * p); ctx.scale(1 + k, 1 - k); }); break;
  }
  ctx.restore();
}

/** Filter + caption, applied after all layers of a frame are drawn. */
export function finishFrame(ctx: CanvasRenderingContext2D, W: number, H: number, o: RenderOpts) {
  if (o.filter !== "none") {
    const img = ctx.getImageData(0, 0, W, H);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (o.filter === "grayscale") {
        const y = 0.299 * r + 0.587 * g + 0.114 * b;
        d[i] = d[i + 1] = d[i + 2] = y;
      } else if (o.filter === "sepia") {
        d[i] = Math.min(255, 0.393 * r + 0.769 * g + 0.189 * b);
        d[i + 1] = Math.min(255, 0.349 * r + 0.686 * g + 0.168 * b);
        d[i + 2] = Math.min(255, 0.272 * r + 0.534 * g + 0.131 * b);
      } else {
        d[i] = 255 - r; d[i + 1] = 255 - g; d[i + 2] = 255 - b;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const text = o.caption.trim();
  if (text) {
    let size = Math.round(Math.min(W, H) * 0.1);
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = o.captionPos === "top" ? "top" : "bottom";
    const setFont = () => { ctx.font = `900 ${size}px Impact, "Arial Black", sans-serif`; };
    setFont();
    while (size > 10 && ctx.measureText(text).width > W * 0.92) { size -= 2; setFont(); }
    const y = o.captionPos === "top" ? H * 0.04 : H * 0.96;
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(2, size / 7);
    ctx.strokeStyle = "#000";
    ctx.fillStyle = "#fff";
    ctx.strokeText(text, W / 2, y);
    ctx.fillText(text, W / 2, y);
    ctx.restore();
  }
}

/** A frame to encode: draw it onto ctx, the encoder reads the pixels. */
export type FrameDraw = (ctx: CanvasRenderingContext2D, i: number) => void | Promise<void>;

export async function encodeGif(
  W: number, H: number, count: number, delayMs: number, transparent: boolean,
  draw: FrameDraw, onProgress?: (done: number) => void, signal?: { cancelled: boolean }
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const gif = GIFEncoder();
  // Browsers play GIF delays under 20ms at 100ms, so never go below 20ms
  const delay = Math.max(20, Math.round(delayMs / 10) * 10);
  for (let i = 0; i < count; i++) {
    if (signal?.cancelled) throw new Error("cancelled");
    await draw(ctx, i);
    const { data } = ctx.getImageData(0, 0, W, H);
    if (transparent) {
      const palette = quantize(data, 256, { format: "rgba4444", oneBitAlpha: true });
      const index = applyPalette(data, palette, "rgba4444");
      const t = palette.findIndex((c) => c[3] === 0);
      gif.writeFrame(index, W, H, { palette, delay, transparent: t >= 0, transparentIndex: Math.max(0, t), dispose: 2 });
    } else {
      const palette = quantize(data, 256);
      const index = applyPalette(data, palette);
      gif.writeFrame(index, W, H, { palette, delay });
    }
    onProgress?.(i + 1);
    if (i % 2 === 1) await new Promise((r) => setTimeout(r, 0)); // keep the page responsive
  }
  gif.finish();
  return new Blob([gif.bytes()], { type: "image/gif" });
}

/** Seek a video and resolve once the frame at `t` is ready to draw. */
export function seekVideo(v: HTMLVideoElement, t: number): Promise<void> {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (done) return; done = true; v.removeEventListener("seeked", finish); clearTimeout(timer); resolve(); };
    const timer = setTimeout(finish, 3000);
    v.addEventListener("seeked", finish);
    v.currentTime = Math.min(Math.max(0, t), Math.max(0, (v.duration || t) - 0.001));
  });
}
