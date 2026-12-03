"use client";

import React, { useEffect, useState } from "react";
import apiClient from "@/libs/api";
import SplitSheets from "./SplitSheets";
import Documents from "./Documents";
import LegalAgreements from "./LegalAgreements";
import { usesSplitSheets } from "@/libs/categories";

// "Split Sheets & PDF Signer": split sheets and legal agreements for music
// people (artists, producers, managers…), plus Documents (any PDF sent for
// e-signature) for everyone. People who only picked non-music roles just see
// Documents.
type Tab = "split" | "legal" | "docs";
export default function SplitSheetsAndDocuments() {
  const [music, setMusic] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("split");
  // an agreement just created in Legal Agreements, opened in the list below it
  const [created, setCreated] = useState<string | null>(null);

  useEffect(() => {
    apiClient.get("/get-user")
      .then((r: any) => setMusic(usesSplitSheets(r?.data?.category)))
      .catch(() => setMusic(true));
    try {
      const saved = localStorage.getItem("docs-tab");
      if (saved === "docs" || saved === "legal") setTab(saved);
    } catch { /* storage blocked */ }
  }, []);

  const pick = (t: Tab) => {
    setTab(t);
    setCreated(null);
    try { localStorage.setItem("docs-tab", t); } catch { /* storage blocked */ }
  };

  if (music === null) return <p className="text-sm text-gray-500 p-4">Loading…</p>;
  if (!music) return <Documents />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap px-4 pt-4 sm:p-0">
        <h1 className="text-2xl font-bold">Split Sheets &amp; PDF Signer</h1>
        <div className="ml-auto inline-flex rounded-full bg-white p-1 shadow-sm border border-gray-200 text-sm">
          {([["split", "Split Sheets"], ["legal", "Legal Agreements"], ["docs", "PDF Signer"]] as const).map(([k, label]) => (
            <button
              key={k}
              onClick={() => pick(k)}
              className={`px-3 py-1 rounded-full font-medium ${tab === k ? "bg-indigo-600 text-white" : "text-gray-600 hover:text-gray-900"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {tab === "split" ? (
        <SplitSheets />
      ) : tab === "legal" ? (
        <>
          <LegalAgreements onCreated={setCreated} />
          <Documents
            view="agreements"
            key={created || "agreements"}
            focusId={created || undefined}
            notice={created ? "Agreement created. Add the people who need to sign, then place the signature fields." : undefined}
          />
        </>
      ) : (
        <Documents view="signer" />
      )}
    </div>
  );
}
