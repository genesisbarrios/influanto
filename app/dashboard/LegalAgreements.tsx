"use client";

import React, { useEffect, useState } from "react";
import apiClient from "@/libs/api";
import posthog from "posthog-js";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faFileSignature } from "@fortawesome/free-solid-svg-icons";
import { AGREEMENT_TEMPLATES, AgreementTemplate, buildAgreementPdf } from "@/libs/agreementTemplates";
import { uploadDocumentPdf } from "@/libs/documentUpload";
import { openUpgrade } from "@/components/UpgradeModal";

// Legal Agreements (music accounts): pick an agreement, fill in the terms,
// and it's created as a document ready to send for signature.
export default function LegalAgreements({ onCreated }: { onCreated: (docId: string) => void }) {
  const [tpl, setTpl] = useState<AgreementTemplate | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [contacts, setContacts] = useState<{ id: string; name: string; role?: string }[]>([]);

  // Saved collaborator contacts, to fill in the parties' names
  useEffect(() => {
    apiClient.get("/collaborator-contacts").then((r: any) => setContacts(r.data ?? [])).catch(() => {});
  }, []);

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
      // Inputs hidden by the current choices don't go into the agreement.
      const shown = Object.fromEntries(tpl.inputs.filter((i) => !i.showIf || i.showIf.values.includes(values[i.showIf.key] || "")).map((i) => [i.key, values[i.key] || ""]));
      const { bytes, title } = await buildAgreementPdf(tpl, shown);
      const name = `${title.replace(/[\\/:*?"<>|]+/g, "").slice(0, 120)}.pdf`;
      const doc = await uploadDocumentPdf(new File([new Uint8Array(bytes)], name, { type: "application/pdf" }), title, "agreement");
      posthog.capture("agreement_created", { template: tpl.id });
      setTpl(null);
      onCreated(doc.id);
    } catch (e: any) {
      if (e?.upgrade) openUpgrade("documents", e.message);
      setError(e?.message || "Couldn't create the agreement");
    } finally {
      setBusy(false);
    }
  };

  const field = "mt-1 w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white font-normal";

  return (
    <div className="dash-page p-4 bg-white shadow rounded-md text-black">
      {!tpl ? (
        <>
          <h2 className="text-xl font-bold mb-1">Legal Agreements</h2>
          <p className="text-sm text-gray-500 mb-4">Pick an agreement and fill in the terms. It&apos;s saved to the PDF Signer, ready to send for e-signature.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {AGREEMENT_TEMPLATES.map((t) => (
              <button key={t.id} className="text-left border rounded-lg p-4 hover:border-indigo-500 hover:bg-gray-50 transition" onClick={() => choose(t)}>
                <div className="font-semibold flex items-center gap-2"><FontAwesomeIcon icon={faFileSignature} className="text-indigo-600" />{t.name}</div>
                <p className="text-sm text-gray-500 mt-1">{t.summary}</p>
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-4">Templates are a starting point, not legal advice. Have a lawyer review anything important.</p>
        </>
      ) : (
        <div className="max-w-xl">
          <div className="flex items-center gap-2 mb-1">
            <button className="text-gray-400 hover:text-gray-600" onClick={() => setTpl(null)} aria-label="Back to agreements"><FontAwesomeIcon icon={faArrowLeft} /></button>
            <h2 className="text-xl font-bold">{tpl.name}</h2>
          </div>
          <p className="text-sm text-gray-500 mb-4">Fill in the terms. Anything left blank becomes a line to fill in by hand.</p>
          <div className="space-y-3">
            {tpl.inputs.filter((i) => !i.showIf || i.showIf.values.includes(values[i.showIf.key] || "")).map((i) => (
              <label key={i.key} className="block text-sm font-medium">
                {i.label}
                {i.type === "textarea" ? (
                  <textarea className={field} rows={3} maxLength={1500} placeholder={i.placeholder} value={values[i.key] || ""} onChange={(e) => setValues((v) => ({ ...v, [i.key]: e.target.value }))} />
                ) : i.type === "select" ? (
                  <select className={field} value={values[i.key] || ""} onChange={(e) => setValues((v) => ({ ...v, [i.key]: e.target.value }))}>
                    {(i.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : i.contact ? (
                  <div className="flex gap-2">
                    <input
                      className={field}
                      maxLength={200}
                      placeholder={i.placeholder}
                      value={values[i.key] || ""}
                      onChange={(e) => setValues((v) => ({ ...v, [i.key]: e.target.value }))}
                    />
                    {contacts.length > 0 && (
                      <select
                        className="mt-1 px-2 py-2 border border-gray-300 rounded-md text-sm bg-white font-normal w-36 shrink-0"
                        aria-label={`Fill ${i.label} from contacts`}
                        value=""
                        onChange={(e) => { const c = contacts.find((x) => x.id === e.target.value); if (c) setValues((v) => ({ ...v, [i.key]: c.name })); }}
                      >
                        <option value="">From contacts</option>
                        {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}{c.role ? ` (${c.role})` : ""}</option>)}
                      </select>
                    )}
                  </div>
                ) : (
                  <input
                    className={field}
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
          </div>
          {error && <div className="alert alert-error text-sm mt-4">{error}</div>}
          <div className="flex justify-end gap-2 mt-5">
            <button className="btn btn-ghost btn-sm" onClick={() => setTpl(null)}>Back</button>
            <button className="btn btn-primary btn-sm" disabled={busy} onClick={create}>{busy ? "Creating…" : "Create agreement"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
