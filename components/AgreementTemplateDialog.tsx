"use client";

import React, { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark, faArrowLeft, faFileSignature } from "@fortawesome/free-solid-svg-icons";
import { AGREEMENT_TEMPLATES, AgreementTemplate, buildAgreementPdf } from "@/libs/agreementTemplates";

// Pick a ready-made agreement, fill in its terms, and hand back a PDF file
// for the normal upload flow.
export default function AgreementTemplateDialog({ onClose, onCreate }: { onClose: () => void; onCreate: (file: File, title: string) => Promise<boolean> }) {
  const [tpl, setTpl] = useState<AgreementTemplate | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const choose = (t: AgreementTemplate) => {
    setTpl(t);
    setValues(Object.fromEntries(t.inputs.map((i) => [i.key, i.default || ""])));
    setError("");
  };

  const create = async () => {
    if (!tpl) return;
    setBusy(true);
    setError("");
    try {
      const { bytes, title } = await buildAgreementPdf(tpl, values);
      const name = `${title.replace(/[\\/:*?"<>|]+/g, "").slice(0, 120)}.pdf`;
      const ok = await onCreate(new File([bytes as BlobPart], name, { type: "application/pdf" }), title);
      if (ok) onClose();
    } catch (e: any) {
      setError(e?.message || "Couldn't create the agreement");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col text-black" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b flex items-start justify-between gap-2">
          <div className="min-w-0 flex items-center gap-2">
            {tpl && (
              <button className="text-gray-400 hover:text-gray-600" onClick={() => setTpl(null)} aria-label="Back"><FontAwesomeIcon icon={faArrowLeft} /></button>
            )}
            <h3 className="text-lg font-semibold truncate">{tpl ? tpl.name : "Start from a template"}</h3>
          </div>
          <button className="text-gray-400 hover:text-gray-600" onClick={onClose} aria-label="Close"><FontAwesomeIcon icon={faXmark} /></button>
        </div>

        {!tpl ? (
          <div className="p-5 overflow-y-auto space-y-3">
            {AGREEMENT_TEMPLATES.map((t) => (
              <button key={t.id} className="w-full text-left border rounded-lg p-4 hover:border-primary hover:bg-gray-50 transition" onClick={() => choose(t)}>
                <div className="font-semibold flex items-center gap-2"><FontAwesomeIcon icon={faFileSignature} className="text-primary" />{t.name}</div>
                <p className="text-sm text-gray-500 mt-1">{t.summary}</p>
              </button>
            ))}
            <p className="text-xs text-gray-400">Templates are a starting point, not legal advice. Have a lawyer review anything important.</p>
          </div>
        ) : (
          <>
            <div className="p-5 overflow-y-auto space-y-3">
              <p className="text-sm text-gray-500">Fill in the terms. Anything left blank becomes a line to fill in by hand.</p>
              {tpl.inputs.map((i) => (
                <label key={i.key} className="block text-sm font-medium">
                  {i.label}
                  {i.type === "textarea" ? (
                    <textarea
                      className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white font-normal"
                      rows={3}
                      maxLength={1500}
                      placeholder={i.placeholder}
                      value={values[i.key] || ""}
                      onChange={(e) => setValues((v) => ({ ...v, [i.key]: e.target.value }))}
                    />
                  ) : (
                    <input
                      className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white font-normal"
                      type={i.type === "date" ? "date" : i.type === "number" ? "number" : "text"}
                      min={i.type === "number" ? 0 : undefined}
                      step={i.type === "number" ? "any" : undefined}
                      maxLength={200}
                      placeholder={i.placeholder}
                      value={values[i.key] || ""}
                      onChange={(e) => setValues((v) => ({ ...v, [i.key]: e.target.value }))}
                    />
                  )}
                </label>
              ))}
              {error && <div className="alert alert-error text-sm">{error}</div>}
            </div>
            <div className="px-5 py-4 border-t flex justify-end gap-2">
              <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
              <button className="btn btn-primary btn-sm" disabled={busy} onClick={create}>{busy ? "Creating…" : "Create document"}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
