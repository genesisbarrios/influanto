"use client";
import React, { useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSignature, faFont, faTrash, faPen } from "@fortawesome/free-solid-svg-icons";
import PdfFieldPages from "@/components/PdfFieldPages";
import { DrawingSvg } from "@/components/DocMarks";
import { DEFAULT_SIZE, DocField, FieldType, INK_COLORS, MAX_FIELD_TEXT, MAX_STROKE_POINTS } from "@/libs/documentFields";

export const SIGNER_COLORS = ["#4f46e5", "#db2777", "#059669", "#d97706", "#0891b2", "#7c3aed", "#dc2626", "#65a30d", "#2563eb", "#c026d3"];
const ME_COLOR = "#6b7280";

type Person = { name: string; email: string };

/**
 * Place signature and text fields on the pages and assign each to a signer
 * (text fields can also be "me": the sender types it now), and draw on the
 * pages with a pen (the sender's own marks).
 */
export default function DocumentFieldEditor({
  blob,
  signers,
  fields,
  onChange,
}: {
  blob: Blob;
  signers: Person[];
  fields: DocField[];
  onChange: (f: DocField[]) => void;
}) {
  const [tool, setTool] = useState<FieldType | null>(null);
  const [assignee, setAssignee] = useState(signers[0]?.email.toLowerCase() || "me");
  const [ink, setInk] = useState(INK_COLORS[0]);
  // the stroke being drawn right now, in page fractions
  const [stroke, setStroke] = useState<{ page: number; pts: number[] } | null>(null);
  const strokeRef = useRef<{ page: number; pts: number[]; rect: DOMRect } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const drag = useRef<{ id: string; mode: "move" | "resize"; sx: number; sy: number; start: DocField; pw: number; ph: number } | null>(null);
  const latest = useRef(fields);
  latest.current = fields;

  const colorOf = (a: string) => {
    if (a === "me") return ME_COLOR;
    const i = signers.findIndex((s) => s.email.toLowerCase() === a);
    return SIGNER_COLORS[(i < 0 ? 0 : i) % SIGNER_COLORS.length];
  };
  const nameOf = (a: string) => (a === "me" ? "You" : signers.find((s) => s.email.toLowerCase() === a)?.name || a);
  const update = (id: string, patch: Partial<DocField>) => onChange(latest.current.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const remove = (id: string) => { onChange(latest.current.filter((f) => f.id !== id)); setSelected(null); };

  const add = (page: number, x: number, y: number) => {
    if (!tool || tool === "drawing") { setSelected(null); return; }
    const size = DEFAULT_SIZE[tool];
    const who = tool === "signature" && assignee === "me" ? signers[0]?.email.toLowerCase() || "" : assignee;
    if (!who) return;
    const f: DocField = {
      id: Math.random().toString(36).slice(2, 10),
      type: tool,
      page,
      w: size.w,
      h: size.h,
      x: Math.min(Math.max(0, x - size.w / 2), 1 - size.w),
      y: Math.min(Math.max(0, y - size.h / 2), 1 - size.h),
      assignee: who,
      ...(who === "me" ? { value: "" } : {}),
    };
    onChange([...latest.current, f]);
    setSelected(f.id);
    setTool(null);
  };

  const startDrag = (e: React.PointerEvent, f: DocField, mode: "move" | "resize") => {
    e.stopPropagation();
    const page = (e.currentTarget as HTMLElement).closest("[data-page]") as HTMLElement | null;
    if (!page) return;
    const r = page.getBoundingClientRect();
    drag.current = { id: f.id, mode, sx: e.clientX, sy: e.clientY, start: f, pw: r.width, ph: r.height };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelected(f.id);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.sx) / d.pw, dy = (e.clientY - d.sy) / d.ph;
    const s = d.start;
    if (d.mode === "move") {
      update(d.id, { x: Math.min(Math.max(0, s.x + dx), 1 - s.w), y: Math.min(Math.max(0, s.y + dy), 1 - s.h) });
    } else {
      const min = s.type === "drawing" ? 0.004 : 0.04;
      update(d.id, { w: Math.min(Math.max(min, s.w + dx), 1 - s.x), h: Math.min(Math.max(s.type === "drawing" ? 0.004 : 0.02, s.h + dy), 1 - s.y) });
    }
  };
  const endDrag = () => { drag.current = null; };

  // pen: each stroke becomes a drawing (movable, resizable, removable)
  const penDown = (e: React.PointerEvent, page: number) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const p = [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height];
    strokeRef.current = { page, pts: p, rect };
    setStroke({ page, pts: p });
    setSelected(null);
  };
  const penMove = (e: React.PointerEvent) => {
    const s = strokeRef.current;
    if (!s) return;
    const x = Math.min(1, Math.max(0, (e.clientX - s.rect.left) / s.rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - s.rect.top) / s.rect.height));
    const lx = s.pts[s.pts.length - 2], ly = s.pts[s.pts.length - 1];
    if (Math.hypot(x - lx, y - ly) < 0.002) return;
    s.pts = [...s.pts, x, y];
    setStroke({ page: s.page, pts: s.pts });
  };
  const penUp = () => {
    const s = strokeRef.current;
    strokeRef.current = null;
    setStroke(null);
    if (!s) return;
    let pts = s.pts.length >= 4 ? s.pts : [...s.pts, s.pts[0] + 0.001, s.pts[1] + 0.001]; // a dot
    // keep long strokes under the limit by dropping every other point
    while (pts.length > MAX_STROKE_POINTS * 2) pts = pts.filter((_, i) => Math.floor(i / 2) % 2 === 0 || i >= pts.length - 2);
    const xs = pts.filter((_, i) => i % 2 === 0), ys = pts.filter((_, i) => i % 2 === 1);
    const x0 = Math.min(...xs), y0 = Math.min(...ys);
    const w = Math.max(0.004, Math.max(...xs) - x0), h = Math.max(0.004, Math.max(...ys) - y0);
    const rel = pts.map((v, i) => Math.round((i % 2 === 0 ? (v - x0) / w : (v - y0) / h) * 10000) / 10000);
    const f: DocField = { id: Math.random().toString(36).slice(2, 10), type: "drawing", page: s.page, x: x0, y: y0, w, h, assignee: "me", pts: rel, color: ink };
    onChange([...latest.current, f]);
  };

  const sel = fields.find((f) => f.id === selected) || null;

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2 pb-3 border-b">
        <label className="text-xs font-medium flex items-center gap-1.5">
          For
          <select className="select select-bordered select-xs bg-white" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            {signers.map((s) => (
              <option key={s.email} value={s.email.toLowerCase()}>{s.name || s.email}</option>
            ))}
            <option value="me">Me (fill in now)</option>
          </select>
        </label>
        <span className="inline-block w-3 h-3 rounded-full" style={{ background: colorOf(assignee) }} />
        <button
          className={`btn btn-xs ${tool === "signature" ? "btn-primary" : "btn-outline"}`}
          disabled={!signers.length}
          title={!signers.length ? "Add signers first (Send for signature) to place signature fields" : assignee === "me" ? "Signature fields are for signers: it goes to the first signer, change it after placing" : ""}
          onClick={() => setTool(tool === "signature" ? null : "signature")}
        >
          <FontAwesomeIcon icon={faSignature} /> Signature
        </button>
        <button className={`btn btn-xs ${tool === "text" ? "btn-primary" : "btn-outline"}`} onClick={() => setTool(tool === "text" ? null : "text")}>
          <FontAwesomeIcon icon={faFont} /> Text
        </button>
        <button className={`btn btn-xs ${tool === "drawing" ? "btn-primary" : "btn-outline"}`} onClick={() => { setTool(tool === "drawing" ? null : "drawing"); setSelected(null); }}>
          <FontAwesomeIcon icon={faPen} /> Draw
        </button>
        {tool === "drawing" && (
          <span className="flex items-center gap-1">
            {INK_COLORS.map((c) => (
              <button
                key={c}
                aria-label={`Ink ${c}`}
                className={`w-5 h-5 rounded-full border-2 ${ink === c ? "border-gray-800" : "border-white"} shadow`}
                style={{ background: c }}
                onClick={() => setInk(c)}
              />
            ))}
          </span>
        )}
        <span className="text-xs text-gray-500">
          {tool === "drawing"
            ? "Draw on the page. Click Draw again when you're done."
            : tool
              ? "Click on the page where it goes."
              : `${fields.length} item${fields.length === 1 ? "" : "s"}. Drag to move, pull the corner to resize.`}
        </span>
      </div>

      {/* the selected field */}
      {sel && (
        <div className="flex flex-wrap items-center gap-2 py-2 border-b text-xs">
          <span className="font-medium">{sel.type === "signature" ? "Signature field" : sel.type === "drawing" ? "Drawing" : "Text field"}</span>
          {sel.type === "drawing" ? (
            <span className="flex items-center gap-1">
              {INK_COLORS.map((c) => (
                <button
                  key={c}
                  aria-label={`Ink ${c}`}
                  className={`w-5 h-5 rounded-full border-2 ${sel.color === c ? "border-gray-800" : "border-white"} shadow`}
                  style={{ background: c }}
                  onClick={() => update(sel.id, { color: c })}
                />
              ))}
            </span>
          ) : (
          <select
            className="select select-bordered select-xs bg-white"
            value={sel.assignee}
            onChange={(e) => update(sel.id, { assignee: e.target.value, value: e.target.value === "me" ? sel.value || "" : undefined })}
          >
            {signers.map((s) => (
              <option key={s.email} value={s.email.toLowerCase()}>{s.name || s.email}</option>
            ))}
            {sel.type === "text" && <option value="me">Me (fill in now)</option>}
          </select>
          )}
          {sel.type === "text" && sel.assignee === "me" && (
            <input
              className="input input-bordered input-xs bg-white flex-1 min-w-[10rem]"
              placeholder="Type the text"
              maxLength={MAX_FIELD_TEXT}
              value={sel.value || ""}
              onChange={(e) => update(sel.id, { value: e.target.value })}
              autoFocus
            />
          )}
          {sel.type === "text" && sel.assignee !== "me" && (
            <input
              className="input input-bordered input-xs bg-white flex-1 min-w-[10rem]"
              placeholder="Label, e.g. Address (optional)"
              maxLength={60}
              value={sel.label || ""}
              onChange={(e) => update(sel.id, { label: e.target.value })}
            />
          )}
          <button className="btn btn-xs btn-ghost text-red-500" onClick={() => remove(sel.id)}><FontAwesomeIcon icon={faTrash} /> Remove</button>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto bg-gray-100 p-3 mt-2 rounded-lg" onPointerMove={onMove} onPointerUp={endDrag} onPointerCancel={endDrag}>
        <PdfFieldPages
          blob={blob}
          className={tool ? "cursor-crosshair" : ""}
          onPageClick={add}
          overlay={(page) => (
            <div data-page={page} className="absolute inset-0 pointer-events-none">
              {fields.filter((f) => f.page === page).map((f) => {
                const c = colorOf(f.assignee);
                const on = f.id === selected;
                if (f.type === "drawing") {
                  return (
                    <div
                      key={f.id}
                      className="absolute pointer-events-auto cursor-move touch-none"
                      style={{
                        left: `${f.x * 100}%`, top: `${f.y * 100}%`, width: `${f.w * 100}%`, height: `${f.h * 100}%`,
                        outline: on ? `2px solid ${c}` : undefined, outlineOffset: 2,
                      }}
                      onPointerDown={(e) => startDrag(e, f, "move")}
                      onClick={(e) => { e.stopPropagation(); setSelected(f.id); }}
                    >
                      <DrawingSvg f={f} />
                      {on && (
                        <span className="absolute -right-1 -bottom-1 w-3 h-3 cursor-nwse-resize" style={{ background: c }} onPointerDown={(e) => startDrag(e, f, "resize")} />
                      )}
                    </div>
                  );
                }
                return (
                  <div
                    key={f.id}
                    className="absolute pointer-events-auto cursor-move rounded-sm flex items-center px-1 overflow-hidden touch-none"
                    style={{
                      left: `${f.x * 100}%`, top: `${f.y * 100}%`, width: `${f.w * 100}%`, height: `${f.h * 100}%`,
                      background: `${c}22`, border: `${on ? 2 : 1}px ${on ? "solid" : "dashed"} ${c}`, color: c,
                    }}
                    onPointerDown={(e) => startDrag(e, f, "move")}
                    onClick={(e) => { e.stopPropagation(); setSelected(f.id); }}
                  >
                    <span className="text-[10px] sm:text-xs font-semibold truncate leading-tight">
                      {f.type === "signature"
                        ? `✍ ${nameOf(f.assignee)}`
                        : f.assignee === "me"
                          ? f.value || "Your text"
                          : `${f.label || "Text"} · ${nameOf(f.assignee)}`}
                    </span>
                    <span
                      className="absolute right-0 bottom-0 w-3 h-3 cursor-nwse-resize"
                      style={{ background: c }}
                      onPointerDown={(e) => startDrag(e, f, "resize")}
                    />
                  </div>
                );
              })}
              {/* pen: a layer over the page that takes the strokes */}
              {tool === "drawing" && (
                <div
                  className="absolute inset-0 pointer-events-auto cursor-crosshair touch-none"
                  onPointerDown={(e) => penDown(e, page)}
                  onPointerMove={penMove}
                  onPointerUp={penUp}
                  onPointerCancel={penUp}
                  onClick={(e) => e.stopPropagation()}
                />
              )}
              {stroke?.page === page && (
                <svg viewBox="0 0 1 1" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
                  <polyline
                    points={stroke.pts.reduce<string[]>((a, v, i) => (i % 2 ? (a[a.length - 1] += `,${v}`, a) : [...a, `${v}`]), []).join(" ")}
                    fill="none" stroke={ink} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
                  />
                </svg>
              )}
            </div>
          )}
        />
      </div>
    </div>
  );
}
