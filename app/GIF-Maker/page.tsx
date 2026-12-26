"use client";
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ToolSeo from "@/components/ToolSeo";
import ToolJoinSidebar, { useShowJoinSidebar, toolPaneClass } from "@/components/ToolJoinSidebar";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowUpFromBracket, faDownload, faArrowUp, faArrowDown, faXmark } from "@fortawesome/free-solid-svg-icons";
import {
  EFFECTS, renderFrame, finishFrame, encodeGif, seekVideo, sourceSize,
  type Effect, type Filter, type BackSide, type RenderOpts,
} from "@/libs/gifMaker";

// Free GIF maker: turn a picture (with 3D spin, flip, rock and other
// animations), several pictures, or a video clip into a GIF. Frames are drawn
// and encoded in the browser (libs/gifMaker.ts), so nothing is uploaded.

type Mode = "image" | "images" | "video";
type Pic = { id: number; img: HTMLImageElement; url: string; name: string };
type Result = { url: string; bytes: number; w: number; h: number; frames: number };

const MAX_FRAMES = 300;
const MAX_CLIP = 20; // seconds
const SLIDE_FPS = 12;

const fmtSize = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`);

function loadImage(file: File): Promise<Pic> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ id: Math.random(), img, url, name: file.name });
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}

const Label = ({ children }: { children: React.ReactNode }) => <label className="block text-xs font-semibold text-gray-600 mb-1">{children}</label>;

export default function GifMaker() {
  const showSidebar = useShowJoinSidebar();
  const [mode, setMode] = useState<Mode>("image");
  const [pic, setPic] = useState<Pic | null>(null);
  const [backPic, setBackPic] = useState<Pic | null>(null);
  const [pics, setPics] = useState<Pic[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoDur, setVideoDur] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(3);

  // Settings
  const [effect, setEffect] = useState<Effect>("spin");
  const [depth, setDepth] = useState(2.5);
  const [size, setSize] = useState(360);
  const [frames, setFrames] = useState(36);
  const [seconds, setSeconds] = useState(2);
  const [reverse, setReverse] = useState(false);
  const [background, setBackground] = useState("#ffffff");
  const [transparent, setTransparent] = useState(false);
  const [filter, setFilter] = useState<Filter>("none");
  const [caption, setCaption] = useState("");
  const [captionPos, setCaptionPos] = useState<"top" | "bottom">("bottom");
  const [backSide, setBackSide] = useState<BackSide>("mirror");
  const [fit, setFit] = useState<"contain" | "cover">("contain");
  const [hold, setHold] = useState(1);
  const [crossfade, setCrossfade] = useState(true);
  const [fps, setFps] = useState(12);
  const [speed, setSpeed] = useState(1);
  const [boomerang, setBoomerang] = useState(false);

  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const backRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const busyRef = useRef(false);
  const cancelRef = useRef({ cancelled: false });

  const opts: RenderOpts = useMemo(
    () => ({ effect, depth, background, transparent, filter, caption, captionPos, backSide, fit }),
    [effect, depth, background, transparent, filter, caption, captionPos, backSide, fit]
  );

  // Output size follows the first picture / the video's shape
  const dims = useMemo(() => {
    let w = 1, h = 1;
    if (mode === "image" && pic) ({ w, h } = sourceSize(pic.img));
    else if (mode === "images" && pics[0]) ({ w, h } = sourceSize(pics[0].img));
    else if (mode === "video" && videoReady && videoRef.current) ({ w, h } = sourceSize(videoRef.current));
    const W = size;
    const H = Math.max(16, Math.round((size * h) / w / 2) * 2);
    return { W, H };
  }, [mode, pic, pics, videoReady, size]);

  const hasSource = (mode === "image" && !!pic) || (mode === "images" && pics.length > 0) || (mode === "video" && videoReady);

  // ── Files ──────────────────────────────────────────────────────────────────
  const addFiles = useCallback(async (list: FileList | null | undefined, target: Mode = mode) => {
    if (!list?.length) return;
    setError("");
    const files = Array.from(list);
    const video = files.find((f) => f.type.startsWith("video/") || /\.(mp4|mov|m4v|webm)$/i.test(f.name));
    if (video) {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      setVideoReady(false);
      setVideoUrl(URL.createObjectURL(video));
      setMode("video");
      setEffect("none");
      setBackground("#000000");
      return;
    }
    const images = files.filter((f) => f.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|avif|bmp)$/i.test(f.name));
    if (!images.length) { setError("That file type isn't supported. Use a PNG, JPG, WebP or a video."); return; }
    try {
      const loaded = await Promise.all(images.map(loadImage));
      if (target === "images" || loaded.length > 1) {
        setPics((ps) => [...ps, ...loaded]);
        if (target !== "images") { setMode("images"); setEffect("none"); }
      } else {
        if (pic) URL.revokeObjectURL(pic.url);
        setPic(loaded[0]);
        setMode("image");
      }
    } catch {
      setError("One of those images couldn't be opened.");
    }
  }, [mode, pic, videoUrl]);

  const addBack = async (list: FileList | null) => {
    if (!list?.[0]) return;
    try {
      const p = await loadImage(list[0]);
      if (backPic) URL.revokeObjectURL(backPic.url);
      setBackPic(p);
    } catch { setError("That back image couldn't be opened."); }
  };

  const movePic = (i: number, d: number) => setPics((ps) => {
    const j = i + d;
    if (j < 0 || j >= ps.length) return ps;
    const next = [...ps];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });
  const removePic = (i: number) => setPics((ps) => { URL.revokeObjectURL(ps[i].url); return ps.filter((_, k) => k !== i); });

  useEffect(() => () => {
    // free object URLs when leaving the page
    [pic, backPic, ...pics].forEach((p) => p && URL.revokeObjectURL(p.url));
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (result) URL.revokeObjectURL(result.url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onVideoMeta = () => {
    const v = videoRef.current;
    if (!v) return;
    const ready = (d: number) => {
      setVideoDur(d);
      setStart(0);
      setEnd(Math.min(d || 3, 4));
      setVideoReady(true);
    };
    if (Number.isFinite(v.duration) && v.duration > 0) { ready(v.duration); return; }
    // Some WebM files (screen and browser recordings) don't store their length:
    // seeking far past the end makes the browser work it out.
    const onChange = () => {
      if (!Number.isFinite(v.duration)) return;
      v.removeEventListener("durationchange", onChange);
      v.currentTime = 0;
      ready(v.duration);
    };
    v.addEventListener("durationchange", onChange);
    v.currentTime = 1e7;
  };

  // ── Live preview ───────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas || !hasSource) return;
    const { W, H } = dims;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const v = videoRef.current;
    if (mode === "video" && v) {
      v.muted = true;
      v.playbackRate = speed;
      v.currentTime = start;
      v.play().catch(() => {});
    }
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (busyRef.current) return;
      const t = now - t0;
      if (mode === "image" && pic) {
        let p = (t / (seconds * 1000)) % 1;
        if (reverse) p = 1 - p;
        renderFrame(ctx, W, H, pic.img, backPic?.img ?? null, p, opts);
      } else if (mode === "images" && pics.length) {
        const holdMs = hold * 1000;
        const total = holdMs * pics.length;
        const tt = t % total;
        const idx = Math.min(pics.length - 1, Math.floor(tt / holdMs));
        const local = (tt % holdMs) / holdMs;
        const cur = pics[idx];
        if (!cur) return;
        renderFrame(ctx, W, H, cur.img, null, local, opts);
        if (crossfade && pics.length > 1 && local > 0.75) {
          renderFrame(ctx, W, H, pics[(idx + 1) % pics.length].img, null, 0, opts, (local - 0.75) / 0.25);
        }
      } else if (mode === "video" && v) {
        if (v.currentTime >= end || v.currentTime < start - 0.05) { v.currentTime = start; }
        if (v.paused) v.play().catch(() => {});
        const p = Math.min(1, Math.max(0, (v.currentTime - start) / Math.max(0.1, end - start)));
        renderFrame(ctx, W, H, v, null, p, opts);
      }
      finishFrame(ctx, W, H, opts);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); if (v) v.pause(); };
  }, [hasSource, dims, mode, pic, backPic, pics, opts, seconds, reverse, hold, crossfade, start, end, speed]);

  // ── Estimates ──────────────────────────────────────────────────────────────
  const clip = Math.max(0.1, end - start);
  const videoCount = Math.round(clip * fps);
  const slidePer = effect === "none" && !crossfade ? 1 : Math.max(2, Math.round(hold * SLIDE_FPS));
  const frameCount =
    mode === "image" ? frames
    : mode === "images" ? pics.length * slidePer
    : boomerang ? Math.max(1, videoCount * 2 - 2) : videoCount;
  const tooMany = frameCount > MAX_FRAMES || (mode === "video" && clip > MAX_CLIP);

  // ── Make the GIF ───────────────────────────────────────────────────────────
  const make = async () => {
    if (!hasSource || tooMany) return;
    setError("");
    setBusy(true); busyRef.current = true;
    setProgress(0);
    cancelRef.current = { cancelled: false };
    const { W, H } = dims;
    try {
      let blob: Blob;
      if (mode === "image" && pic) {
        blob = await encodeGif(W, H, frames, (seconds * 1000) / frames, transparent, (ctx, i) => {
          const p = reverse ? ((frames - i) % frames) / frames : i / frames;
          renderFrame(ctx, W, H, pic.img, backPic?.img ?? null, p, opts);
          finishFrame(ctx, W, H, opts);
        }, setProgress, cancelRef.current);
      } else if (mode === "images") {
        const per = slidePer;
        const delay = per === 1 ? hold * 1000 : (hold * 1000) / per;
        blob = await encodeGif(W, H, pics.length * per, delay, transparent, (ctx, i) => {
          const idx = Math.min(pics.length - 1, Math.floor(i / per));
          const local = per === 1 ? 0 : (i % per) / per;
          renderFrame(ctx, W, H, pics[idx].img, null, local, opts);
          if (crossfade && pics.length > 1 && per > 1 && local > 0.75) {
            renderFrame(ctx, W, H, pics[(idx + 1) % pics.length].img, null, 0, opts, (local - 0.75) / 0.25);
          }
          finishFrame(ctx, W, H, opts);
        }, setProgress, cancelRef.current);
      } else {
        const v = videoRef.current!;
        v.pause();
        // Grab the clip's frames once, then build the sequence from them
        const n = Math.max(1, videoCount);
        const shots: HTMLCanvasElement[] = [];
        for (let k = 0; k < n; k++) {
          if (cancelRef.current.cancelled) throw new Error("cancelled");
          await seekVideo(v, start + k / fps);
          const c = document.createElement("canvas");
          c.width = W; c.height = H;
          c.getContext("2d")!.drawImage(v, 0, 0, W, H);
          shots.push(c);
          setProgress(Math.round((k + 1) / 2));
        }
        let seq = shots.map((_, k) => k);
        if (reverse) seq.reverse();
        if (boomerang && n > 2) seq = [...seq, ...seq.slice(1, -1).reverse()];
        const delay = 1000 / fps / speed;
        blob = await encodeGif(W, H, seq.length, delay, transparent, (ctx, i) => {
          renderFrame(ctx, W, H, shots[seq[i]], null, i / seq.length, opts);
          finishFrame(ctx, W, H, opts);
        }, (d) => setProgress(Math.round(n / 2) + d), cancelRef.current);
      }
      if (result) URL.revokeObjectURL(result.url);
      setResult({ url: URL.createObjectURL(blob), bytes: blob.size, w: W, h: H, frames: frameCount });
    } catch (e: any) {
      if (e?.message !== "cancelled") setError("Something went wrong making the GIF. Try a smaller size or fewer frames.");
    } finally {
      setBusy(false); busyRef.current = false;
    }
  };

  const progressTotal = mode === "video" ? Math.round(Math.max(1, videoCount) / 2) + frameCount : frameCount;
  const is3D = ["spin", "flip", "rock", "tilt"].includes(effect);

  // ── UI ─────────────────────────────────────────────────────────────────────
  const tab = (m: Mode, label: string) => (
    <button type="button" onClick={() => { setMode(m); setError(""); if (m !== "image" && effect === "spin") setEffect("none"); if (m === "image" && effect === "none") setEffect("spin"); }}
      className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${mode === m ? "bg-blue-600 text-white" : "bg-white text-gray-700 border border-gray-200 hover:border-blue-400"}`}>
      {label}
    </button>
  );

  const accept = mode === "video" ? "video/*,.mp4,.mov,.m4v,.webm" : "image/*";
  const dropHint = mode === "image" ? "PNG, JPG or WebP · one picture" : mode === "images" ? "PNG, JPG or WebP · several at once is fine" : "MP4, MOV or WebM";

  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <div id="gif-maker-bg" style={{ display: "flex", flexDirection: "column", minHeight: "80vh", width: "100%" }}>
        <div className={toolPaneClass(showSidebar, "p-4 sm:p-8")} style={{ background: "#f9fafb", color: "#181b20" }}>
          <div className="max-w-5xl mx-auto">
            <h1 className="text-3xl font-bold mb-2 text-center">Free GIF Maker</h1>
            <p className="text-center text-gray-600 mb-6">
              Turn a picture, several pictures or a video into a GIF. Make covers, logos and photos spin, flip and rock in 3D, add a
              caption, and download. Everything happens in your browser, so nothing is uploaded.
            </p>

            <div className="flex flex-wrap justify-center gap-2 mb-4">
              {tab("image", "Image to GIF")}
              {tab("images", "Images to GIF")}
              {tab("video", "Video to GIF")}
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => fileRef.current?.click()}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileRef.current?.click(); }}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
              className={`rounded-xl border-2 border-dashed p-5 text-center cursor-pointer transition-colors ${dragging ? "border-blue-500 bg-blue-50" : "border-gray-300 bg-white hover:border-blue-400"}`}
            >
              <FontAwesomeIcon icon={faArrowUpFromBracket} className="text-2xl text-blue-600 mb-2" />
              <p className="font-semibold">
                {mode === "video" ? "Drop a video here, or click to upload" : mode === "images" ? "Drop pictures here, or click to add" : "Drop a picture here, or click to upload"}
              </p>
              <p className="text-xs text-gray-500 mt-1">{dropHint}</p>
              <input ref={fileRef} type="file" multiple={mode === "images"} accept={accept} className="hidden"
                onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            </div>

            {error && <p className="text-red-600 text-sm text-center mt-3">{error}</p>}

            {mode === "video" && videoUrl && (
              // Hidden source for the preview and the frame grabs
              <video ref={videoRef} src={videoUrl} onLoadedMetadata={onVideoMeta} muted playsInline preload="auto" className="hidden" />
            )}

            {hasSource && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                {/* Preview */}
                <div>
                  <div className="rounded-xl border border-gray-200 p-3 flex items-center justify-center"
                    style={transparent ? { backgroundImage: "repeating-conic-gradient(#e5e7eb 0% 25%, #fff 0% 50%)", backgroundSize: "20px 20px" } : { background: "#fff" }}>
                    <canvas ref={previewRef} style={{ maxWidth: "100%", height: "auto", display: "block" }} />
                  </div>
                  <p className="text-xs text-gray-500 text-center mt-2">
                    Live preview · {dims.W}×{dims.H} · {frameCount} frames
                  </p>

                  {mode === "images" && (
                    <ul className="mt-4 space-y-2">
                      {pics.map((p, i) => (
                        <li key={p.id} className="flex items-center gap-3 bg-white border border-gray-200 rounded-lg p-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.url} alt="" className="w-10 h-10 object-cover rounded" />
                          <span className="text-sm truncate flex-1">{i + 1}. {p.name}</span>
                          <button type="button" className="btn btn-xs btn-ghost" onClick={() => movePic(i, -1)} disabled={i === 0} aria-label="Move up"><FontAwesomeIcon icon={faArrowUp} /></button>
                          <button type="button" className="btn btn-xs btn-ghost" onClick={() => movePic(i, 1)} disabled={i === pics.length - 1} aria-label="Move down"><FontAwesomeIcon icon={faArrowDown} /></button>
                          <button type="button" className="btn btn-xs btn-ghost text-red-500" onClick={() => removePic(i)} aria-label="Remove"><FontAwesomeIcon icon={faXmark} /></button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Controls */}
                <div className="space-y-4 bg-white border border-gray-200 rounded-xl p-4">
                  <div>
                    <Label>Animation</Label>
                    <select className="select select-bordered select-sm w-full" value={effect} onChange={(e) => setEffect(e.target.value as Effect)}>
                      {(["", "3D", "2D"] as const).map((g) => (
                        <optgroup key={g || "none"} label={g ? `${g} effects` : "No effect"}>
                          {EFFECTS.filter((x) => x.group === g).map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  {is3D && (
                    <div>
                      <Label>3D depth: {depth <= 1.5 ? "strong" : depth >= 4 ? "subtle" : "normal"}</Label>
                      <input type="range" min={1} max={5} step={0.25} value={depth} onChange={(e) => setDepth(+e.target.value)} className="range range-xs range-primary" />
                    </div>
                  )}

                  {mode === "image" && (effect === "spin" || effect === "flip") && (
                    <div className="space-y-2">
                      <Label>Back side</Label>
                      <div className="flex flex-wrap items-center gap-2">
                        {!backPic && (
                          <select className="select select-bordered select-sm" value={backSide} onChange={(e) => setBackSide(e.target.value as BackSide)}>
                            <option value="mirror">Mirrored (like a card)</option>
                            <option value="readable">Same picture, readable</option>
                          </select>
                        )}
                        {backPic
                          ? <button type="button" className="btn btn-sm btn-outline text-red-500 border-red-300" onClick={() => { URL.revokeObjectURL(backPic.url); setBackPic(null); }}>− Remove back image</button>
                          : <button type="button" className="btn btn-sm btn-outline" onClick={() => backRef.current?.click()}>+ Different back image</button>}
                        <input ref={backRef} type="file" accept="image/*" className="hidden" onChange={(e) => { addBack(e.target.files); e.target.value = ""; }} />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Width: {size}px</Label>
                      <input type="range" min={120} max={720} step={20} value={size} onChange={(e) => setSize(+e.target.value)} className="range range-xs range-primary" />
                    </div>
                    {mode === "image" && (
                      <div>
                        <Label>Frames: {frames}</Label>
                        <input type="range" min={8} max={120} step={2} value={frames} onChange={(e) => setFrames(+e.target.value)} className="range range-xs range-primary" />
                      </div>
                    )}
                    {mode === "image" && (
                      <div>
                        <Label>Loop length: {seconds}s</Label>
                        <input type="range" min={0.5} max={6} step={0.25} value={seconds} onChange={(e) => setSeconds(+e.target.value)} className="range range-xs range-primary" />
                      </div>
                    )}
                    {mode === "images" && (
                      <div>
                        <Label>Each picture: {hold}s</Label>
                        <input type="range" min={0.2} max={4} step={0.1} value={hold} onChange={(e) => setHold(+e.target.value)} className="range range-xs range-primary" />
                      </div>
                    )}
                    {mode === "video" && (
                      <>
                        <div>
                          <Label>Frames per second: {fps}</Label>
                          <input type="range" min={5} max={25} step={1} value={fps} onChange={(e) => setFps(+e.target.value)} className="range range-xs range-primary" />
                        </div>
                        <div>
                          <Label>Speed: {speed}×</Label>
                          <input type="range" min={0.25} max={3} step={0.25} value={speed} onChange={(e) => setSpeed(+e.target.value)} className="range range-xs range-primary" />
                        </div>
                      </>
                    )}
                  </div>

                  {mode === "video" && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Start: {start.toFixed(1)}s</Label>
                        <input type="range" min={0} max={Math.max(0.1, videoDur - 0.1)} step={0.1} value={start}
                          onChange={(e) => { const s = +e.target.value; setStart(s); if (end <= s) setEnd(Math.min(videoDur, s + 0.5)); }} className="range range-xs range-primary" />
                      </div>
                      <div>
                        <Label>End: {end.toFixed(1)}s</Label>
                        <input type="range" min={0.1} max={Math.max(0.1, videoDur)} step={0.1} value={end}
                          onChange={(e) => { const x = +e.target.value; setEnd(Math.max(x, start + 0.1)); }} className="range range-xs range-primary" />
                      </div>
                      <p className="col-span-2 text-[11px] text-gray-500 -mt-1">Clip: {clip.toFixed(1)}s of {videoDur.toFixed(1)}s (up to {MAX_CLIP}s)</p>
                    </div>
                  )}

                  {mode === "images" && (
                    <div className="flex flex-wrap gap-4">
                      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="checkbox checkbox-sm" checked={crossfade} onChange={(e) => setCrossfade(e.target.checked)} /> Crossfade</label>
                      <label className="flex items-center gap-2 text-sm">
                        Fit
                        <select className="select select-bordered select-xs" value={fit} onChange={(e) => setFit(e.target.value as "contain" | "cover")}>
                          <option value="contain">Whole picture</option>
                          <option value="cover">Fill the frame</option>
                        </select>
                      </label>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-4">
                    {mode !== "images" && (
                      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="checkbox checkbox-sm" checked={reverse} onChange={(e) => setReverse(e.target.checked)} /> Reverse</label>
                    )}
                    {mode === "video" && (
                      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="checkbox checkbox-sm" checked={boomerang} onChange={(e) => setBoomerang(e.target.checked)} /> Boomerang</label>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Background</Label>
                      <div className="flex items-center gap-2">
                        <input type="color" value={background} disabled={transparent} onChange={(e) => setBackground(e.target.value)} className="w-9 h-8 rounded border border-gray-200 disabled:opacity-40" />
                        <label className="flex items-center gap-1 text-sm"><input type="checkbox" className="checkbox checkbox-xs" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} /> Transparent</label>
                      </div>
                    </div>
                    <div>
                      <Label>Filter</Label>
                      <select className="select select-bordered select-sm w-full" value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
                        <option value="none">None</option>
                        <option value="grayscale">Black &amp; white</option>
                        <option value="sepia">Sepia</option>
                        <option value="invert">Invert</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <Label>Caption (optional)</Label>
                    <div className="flex gap-2">
                      <input className="input input-bordered input-sm flex-1" maxLength={60} placeholder="e.g. NEW SINGLE OUT NOW" value={caption} onChange={(e) => setCaption(e.target.value)} />
                      <select className="select select-bordered select-sm" value={captionPos} onChange={(e) => setCaptionPos(e.target.value as "top" | "bottom")}>
                        <option value="bottom">Bottom</option>
                        <option value="top">Top</option>
                      </select>
                    </div>
                  </div>

                  {tooMany && (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2">
                      {mode === "video" && clip > MAX_CLIP
                        ? `Pick a clip of ${MAX_CLIP} seconds or less.`
                        : `That's ${frameCount} frames. Keep it under ${MAX_FRAMES}: lower the frames per second, shorten the clip or use fewer pictures.`}
                    </p>
                  )}

                  {busy ? (
                    <div>
                      <progress className="progress progress-primary w-full" value={progress} max={progressTotal} />
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs text-gray-500">Making your GIF… {Math.min(100, Math.round((progress / progressTotal) * 100))}%</span>
                        <button type="button" className="btn btn-xs" onClick={() => { cancelRef.current.cancelled = true; }}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <button type="button" className="btn btn-primary w-full" disabled={tooMany} onClick={make}>Make GIF</button>
                  )}
                </div>
              </div>
            )}

            {result && (
              <div className="mt-6 bg-white border border-gray-200 rounded-xl p-4 text-center">
                <h2 className="font-semibold mb-3">Your GIF</h2>
                <div className="inline-block rounded-lg p-2"
                  style={transparent ? { backgroundImage: "repeating-conic-gradient(#e5e7eb 0% 25%, #fff 0% 50%)", backgroundSize: "20px 20px" } : undefined}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={result.url} alt="Your GIF" style={{ maxWidth: "100%", height: "auto" }} />
                </div>
                <p className="text-xs text-gray-500 mt-2">{result.w}×{result.h} · {result.frames} frames · {fmtSize(result.bytes)}</p>
                <a href={result.url} download="influanto.gif" className="btn btn-primary btn-sm mt-3">
                  <FontAwesomeIcon icon={faDownload} /> Download GIF
                </a>
                {result.bytes > 15e6 && <p className="text-xs text-amber-700 mt-2">Over 15 MB: some apps won&apos;t accept it. Try a smaller width or fewer frames.</p>}
              </div>
            )}

            <div className="mt-8 text-sm text-gray-600 space-y-2 leading-relaxed">
              <h2 className="text-lg font-semibold text-gray-800">Make your cover art move</h2>
              <p>
                A spinning or flipping cover is an easy way to announce a release on Instagram stories, X, Discord and in your newsletter.
                Drop in your artwork, pick a 3D animation like 360° Spin or Coin Flip, add a caption such as &quot;OUT NOW&quot; and download.
                For a clean logo spin, turn on a transparent background.
              </p>
            </div>
          </div>
        </div>
        <ToolJoinSidebar show={showSidebar} />
      </div>
      <style>{`
        #gif-maker-bg { background: #638bcf !important; }
        @media (min-width: 640px) { #gif-maker-bg { flex-direction: row !important; } }
      `}</style>
      <ToolSeo slug="GIF-Maker" />
      <Footer />
    </>
  );
}
