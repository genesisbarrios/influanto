import { PDFDocument, PDFFont, StandardFonts, rgb } from "pdf-lib";

// Ready-made agreements for the Legal Agreements tab (music accounts). The creator fills in the key
// terms, we build a PDF in the browser, and it goes through the normal upload
// path (then signers + signature fields as with any other PDF).

export type TemplateInput = {
  key: string;
  label: string;
  placeholder?: string;
  type?: "text" | "textarea" | "date" | "number" | "select";
  options?: string[];
  default?: string;
  hint?: string;
  /** Only show (and use) this input when another input has one of these values. */
  showIf?: { key: string; values: string[] };
  /** A person's name that can be filled in from saved contacts. */
  contact?: boolean;
};

type Section = { heading: string; body: string[] };

export type AgreementTemplate = {
  id: string;
  name: string;
  summary: string;
  inputs: TemplateInput[];
  build: (v: Record<string, string>) => { title: string; intro: string; sections: Section[]; parties: { role: string; name: string }[] };
};

const BLANK = "____________________";
const val = (v: Record<string, string>, k: string) => (v[k] || "").trim() || BLANK;
const money = (v: Record<string, string>, k: string) => {
  const s = (v[k] || "").trim().replace(/^\$/, "");
  return s ? `$${s}` : `$${BLANK}`;
};
const pct = (v: Record<string, string>, k: string) => {
  const s = (v[k] || "").trim().replace(/%$/, "");
  return s ? `${s}%` : `____%`;
};
const today = () => new Date().toISOString().slice(0, 10);
const prettyDate = (s: string) => {
  const d = new Date(`${s}T12:00:00`);
  return isNaN(d.getTime()) ? s : d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
};
const dateVal = (v: Record<string, string>, k: string) => ((v[k] || "").trim() ? prettyDate(v[k].trim()) : BLANK);

const EXCLUSIVE = "Exclusive License";
const NON_EXCLUSIVE = "Non-Exclusive Beat License";
const NON_EXCLUSIVE_UNLIMITED = "Non-Exclusive Unlimited Streams";

// Work for Hire: the kind of work changes the fields and the rights wording.
const WFH_SONGWRITING = "Songwriting";
const WFH_BEATS = "Beats / production";
const WFH_SESSION = "Session performance (vocals / instruments)";
const WFH_OTHER = "Other (describe it)";
const WRITING_SCOPES = ["Lyrics and melody (topline)", "Lyrics only", "Melody only", "Full song (lyrics, melody and music)"];
const BEAT_FILES = ["WAV", "WAV + trackout stems", "WAV + stems + project files"];
const scopeText = (scope?: string) => {
  switch (scope) {
    case "Lyrics only": return "the lyrics";
    case "Melody only": return "the vocal melody (topline)";
    case "Full song (lyrics, melody and music)": return "the complete song, including lyrics, melody and music";
    default: return "the lyrics and vocal melody (topline)";
  }
};

// Producer Agreement: the Artist loses the rights if the Master(s) aren't released in time.
const releaseDeadline = (v: Record<string, string>) => {
  const y = (v.releaseYears || "").trim();
  const years = y ? `${y} ${y === "1" ? "year" : "years"}` : `${BLANK} years`;
  return `Release Deadline. If the Artist does not commercially release the Master(s) within ${years} of the Effective Date, the rights granted to the Artist in the instrumental under this Agreement end automatically and revert to the Producer. After that, the Artist may not release, distribute or otherwise exploit any recording that uses the instrumental without a new written agreement with the Producer, and the Producer may license or sell the instrumental to others. The Fee is not refunded if the rights revert.`;
};

// Producer Agreement section 6: what the Artist gets, by license type.
const licenseSection = (v: Record<string, string>): Section => {
  const license = v.license || EXCLUSIVE;
  if (license === EXCLUSIVE) {
    return { heading: "6. Exclusive License and Ownership", body: [`This is an exclusive license. Upon full payment of the Fee, the Artist will own the sound recording copyright in the Master(s), subject to the Producer's royalty and publishing rights in this Agreement. The Producer keeps ownership of any pre-existing sounds, presets, drum kits and production elements, and may not license or sell the same instrumental to anyone else once the Fee is paid. Any earlier non-exclusive licenses of the instrumental to others remain in effect.`, releaseDeadline(v)] };
  }
  const cap = (v.streamCap || "").trim();
  const capNum = cap && !isNaN(Number(cap)) ? Number(cap).toLocaleString("en-US") : cap;
  const limit = license === NON_EXCLUSIVE_UNLIMITED
    ? `with no limit on the number of streams`
    : `up to a total of ${capNum || BLANK} streams of the Master(s), combined across all platforms (the "Stream Cap"). Once the Master(s) reach the Stream Cap, the Artist must get a new license or an upgrade from the Producer before continuing to distribute them`;
  return {
    heading: "6. Non-Exclusive License and Ownership",
    body: [`This is a non-exclusive license. Upon full payment of the Fee, the Producer grants the Artist the right to use the instrumental in the Master(s) and to release, distribute, stream and perform the Master(s) commercially, ${limit}. The Producer keeps ownership of the instrumental and may license or sell it to others. The Artist owns the recording of the Artist's own performance in the Master(s), but may not register the instrumental alone for Content ID or claim it as the Artist's own. If the Producer later sells exclusive rights to the instrumental, this license stays in effect on its terms.`, releaseDeadline(v)],
  };
};

export const AGREEMENT_TEMPLATES: AgreementTemplate[] = [
  {
    id: "producer",
    name: "Producer Agreement",
    summary: "A producer makes or provides the beat/production for an artist's song: exclusive or non-exclusive license, fee, royalty points, publishing split and credit.",
    inputs: [
      { key: "effectiveDate", label: "Effective date", type: "date", default: today() },
      { key: "producer", label: "Producer (legal name)", placeholder: "Jane Doe p/k/a DJ Jane", contact: true },
      { key: "artist", label: "Artist (legal name)", placeholder: "John Smith p/k/a Johnny", contact: true },
      { key: "songs", label: "Song title(s)", placeholder: "Song title" },
      { key: "license", label: "License", type: "select", options: [EXCLUSIVE, NON_EXCLUSIVE, NON_EXCLUSIVE_UNLIMITED], default: EXCLUSIVE },
      { key: "streamCap", label: "Stream cap (total streams allowed)", type: "number", placeholder: "100000", showIf: { key: "license", values: [NON_EXCLUSIVE] } },
      { key: "releaseYears", label: "Release deadline (years to release before rights are lost)", type: "number", placeholder: "2", default: "2" },
      { key: "fee", label: "Producer fee (USD)", type: "number", placeholder: "500" },
      { key: "points", label: "Producer royalty (% of master royalties)", type: "number", placeholder: "3" },
      { key: "publishing", label: "Producer share of publishing (%)", type: "number", placeholder: "50" },
      { key: "credit", label: "Producer credit", placeholder: "Produced by DJ Jane" },
      { key: "delivery", label: "Delivery date", type: "date" },
      { key: "state", label: "Governing law (state/country)", placeholder: "Florida, USA" },
    ],
    build: (v) => ({
      title: "Producer Agreement",
      intro: `This Producer Agreement (the "Agreement") is made as of ${dateVal(v, "effectiveDate")} (the "Effective Date") between ${val(v, "producer")} (the "Producer") and ${val(v, "artist")} (the "Artist"). The Producer and the Artist are each a "Party" and together the "Parties."`,
      sections: [
        { heading: "1. Services", body: [`The Producer will produce, or provide the production for, the following musical work(s): ${val(v, "songs")} (the "Master(s)"). Production includes the instrumental composition, arrangement and any production services the Parties agree on.`] },
        { heading: "2. Delivery", body: [`The Producer will deliver the final Master(s), including a full mix and the separate track stems in a standard high-quality format (WAV, 24-bit or better), on or before ${dateVal(v, "delivery")}, unless the Parties agree in writing to a different date.`] },
        { heading: "3. Producer Fee", body: [`The Artist will pay the Producer a fee of ${money(v, "fee")} (the "Fee"). Unless agreed otherwise in writing, the Fee is due in full before delivery of the final Master(s). The Fee is non-refundable and is not recoupable from the Producer's royalties.`] },
        { heading: "4. Producer Royalty", body: [`The Producer will receive a royalty of ${pct(v, "points")} of all net master royalties and income the Artist receives from the exploitation of the Master(s), including streaming, downloads, physical sales, sync licenses and other uses, from the first dollar earned. The Artist will add the Producer to the royalty splits for the Master(s) at ${pct(v, "points")} with the Artist's distributor or royalty split service, so the Producer's share is paid directly. For any income not paid through those splits, the Artist will account to the Producer at least twice a year with a statement and payment of any royalties due, and will provide reasonable access to records on request.`] },
        { heading: "5. Publishing", body: [`The Parties agree the Producer owns ${pct(v, "publishing")} of the musical composition(s) embodied in the Master(s) (the "Composition"), including writer's and publisher's shares, and the Artist and any other writers own the remainder. Each Party may register its share with its performing rights organization, publishing administrator and the Mechanical Licensing Collective.`] },
        licenseSection(v),
        { heading: "7. Credit", body: [`The Artist will credit the Producer as "${val(v, "credit")}" wherever credits for the Master(s) appear, including streaming services, physical packaging and video descriptions, where the platform allows. Unintentional failure to give credit is not a breach, provided the Artist corrects it within a reasonable time after notice.`] },
        { heading: "8. Samples", body: [`The Producer confirms the production is original, or that the Producer will identify any samples or third-party material in writing before delivery. The Party who added a sample is responsible for clearing it unless the Parties agree otherwise in writing.`] },
        { heading: "9. Name and Likeness", body: [`The Artist may use the Producer's name, approved likeness and biography to promote the Master(s). The Producer may use the Master(s) and the Artist's name to promote the Producer's services (for example, in a portfolio or reel) after the Master(s) are publicly released.`] },
        { heading: "10. Warranties", body: [`Each Party confirms it has the right to enter into this Agreement and that its contributions do not, to its knowledge, infringe the rights of any third party. Each Party will indemnify the other against claims arising from a breach of its own warranties.`] },
        { heading: "11. General", body: [`This Agreement is governed by the laws of ${val(v, "state")}. It is the entire agreement between the Parties about its subject and replaces any earlier understanding. Changes must be in writing and signed by both Parties. If any part is found unenforceable, the rest stays in effect. This Agreement may be signed electronically and in counterparts, each of which is an original.`] },
      ],
      parties: [
        { role: "Producer", name: (v.producer || "").trim() },
        { role: "Artist", name: (v.artist || "").trim() },
      ],
    }),
  },
  {
    id: "beat-license",
    name: "Beat License",
    summary: "License an existing beat to an artist (lease or exclusive): license type, stream cap, files delivered, fee, royalty, publishing split and credit.",
    inputs: [
      { key: "effectiveDate", label: "Effective date", type: "date", default: today() },
      { key: "producer", label: "Producer / licensor (legal name)", placeholder: "Jane Doe p/k/a DJ Jane", contact: true },
      { key: "artist", label: "Artist / licensee (legal name)", placeholder: "John Smith p/k/a Johnny", contact: true },
      { key: "beat", label: "Beat title", placeholder: "Beat title" },
      { key: "songs", label: "Artist's song title(s), if known", placeholder: "Song title" },
      { key: "license", label: "License", type: "select", options: [NON_EXCLUSIVE, NON_EXCLUSIVE_UNLIMITED, EXCLUSIVE], default: NON_EXCLUSIVE },
      { key: "streamCap", label: "Stream cap (total streams allowed)", type: "number", placeholder: "100000", showIf: { key: "license", values: [NON_EXCLUSIVE] } },
      { key: "files", label: "Files delivered", type: "select", options: ["MP3", "WAV", "WAV + trackout stems"], default: "WAV" },
      { key: "releaseYears", label: "Release deadline (years to release before rights are lost)", type: "number", placeholder: "2", default: "2" },
      { key: "fee", label: "License fee (USD)", type: "number", placeholder: "50" },
      { key: "points", label: "Producer royalty (% of master royalties)", type: "number", placeholder: "0" },
      { key: "publishing", label: "Producer share of publishing (%)", type: "number", placeholder: "50" },
      { key: "credit", label: "Producer credit", placeholder: "Prod. by DJ Jane" },
      { key: "state", label: "Governing law (state/country)", placeholder: "Florida, USA" },
    ],
    build: (v) => {
      const songs = (v.songs || "").trim();
      const files = v.files === "MP3" ? "an MP3 file" : v.files === "WAV + trackout stems" ? "a high-quality WAV file plus the separate trackout stems" : "a high-quality WAV file";
      return {
        title: "Beat License Agreement",
        intro: `This Beat License Agreement (the "Agreement") is made as of ${dateVal(v, "effectiveDate")} (the "Effective Date") between ${val(v, "producer")} (the "Producer") and ${val(v, "artist")} (the "Artist"). The Producer and the Artist are each a "Party" and together the "Parties."`,
        sections: [
          { heading: "1. The Beat", body: [`The Producer licenses to the Artist the instrumental titled "${val(v, "beat")}" (the "Beat") for use in ${songs ? `the following song(s): ${songs}` : "one new song recorded by the Artist"} (the "Master(s)"), on the terms below. The Beat was created by the Producer before this Agreement and is not a custom production.`] },
          { heading: "2. Delivery", body: [`Within a reasonable time after the Fee is paid, the Producer will deliver the Beat as ${files}.`] },
          { heading: "3. License Fee", body: [`The Artist will pay the Producer a license fee of ${money(v, "fee")} (the "Fee"). The Fee is due in full before delivery, is non-refundable and is not recoupable from the Producer's royalties.`] },
          { heading: "4. Producer Royalty", body: [`The Producer will receive a royalty of ${pct(v, "points")} of all net master royalties and income the Artist receives from the exploitation of the Master(s), including streaming, downloads, physical sales, sync licenses and other uses, from the first dollar earned. Where the royalty is more than 0%, the Artist will add the Producer to the royalty splits for the Master(s) with the Artist's distributor or royalty split service, so the Producer's share is paid directly. For any income not paid through those splits, the Artist will account to the Producer at least twice a year with a statement and payment of any royalties due, and will provide reasonable access to records on request.`] },
          { heading: "5. Publishing", body: [`The Parties agree the Producer owns ${pct(v, "publishing")} of the musical composition(s) embodied in the Master(s) (the "Composition"), including writer's and publisher's shares, and the Artist and any other writers own the remainder. Each Party may register its share with its performing rights organization, publishing administrator and the Mechanical Licensing Collective.`] },
          licenseSection(v),
          { heading: "7. Credit", body: [`The Artist will credit the Producer as "${val(v, "credit")}" wherever credits for the Master(s) appear, including streaming services, physical packaging and video descriptions, where the platform allows. Unintentional failure to give credit is not a breach, provided the Artist corrects it within a reasonable time after notice.`] },
          { heading: "8. Samples", body: [`The Producer confirms the Beat is original, or that the Producer has identified any samples or third-party material in it in writing before delivery and is responsible for clearing them. The Artist is responsible for clearing any samples the Artist adds.`] },
          { heading: "9. Name and Likeness", body: [`The Artist may use the Producer's name, approved likeness and biography to promote the Master(s). The Producer may use the Master(s) and the Artist's name to promote the Producer's beats and services (for example, in a portfolio or reel) after the Master(s) are publicly released.`] },
          { heading: "10. Warranties", body: [`Each Party confirms it has the right to enter into this Agreement and that its contributions do not, to its knowledge, infringe the rights of any third party. Each Party will indemnify the other against claims arising from a breach of its own warranties.`] },
          { heading: "11. General", body: [`This Agreement is governed by the laws of ${val(v, "state")}. It is the entire agreement between the Parties about its subject and replaces any earlier understanding. Changes must be in writing and signed by both Parties. If any part is found unenforceable, the rest stays in effect. This Agreement may be signed electronically and in counterparts, each of which is an original.`] },
        ],
        parties: [
          { role: "Producer", name: (v.producer || "").trim() },
          { role: "Artist", name: (v.artist || "").trim() },
        ],
      };
    },
  },
  {
    id: "work-for-hire",
    name: "Work for Hire Agreement",
    summary: "Hire someone to write songs, make beats, play or sing on a record, or do any other project work. You own everything they make for it, with no royalties or publishing owed.",
    inputs: [
      { key: "effectiveDate", label: "Effective date", type: "date", default: today() },
      { key: "workType", label: "Type of work", type: "select", options: [WFH_SONGWRITING, WFH_BEATS, WFH_SESSION, WFH_OTHER], default: WFH_SONGWRITING },
      { key: "client", label: "Hiring party (legal name)", placeholder: "John Smith p/k/a Johnny", contact: true },
      { key: "contractor", label: "Contractor (legal name)", placeholder: "Alex Lee", contact: true },
      { key: "songs", label: "Song title(s)", placeholder: "Song title", showIf: { key: "workType", values: [WFH_SONGWRITING, WFH_BEATS, WFH_SESSION] } },
      { key: "writingScope", label: "What they write", type: "select", options: WRITING_SCOPES, default: WRITING_SCOPES[0], showIf: { key: "workType", values: [WFH_SONGWRITING] } },
      { key: "beatCount", label: "Number of beats", type: "number", placeholder: "1", default: "1", showIf: { key: "workType", values: [WFH_BEATS] } },
      { key: "beatFiles", label: "Files delivered", type: "select", options: BEAT_FILES, default: BEAT_FILES[1], showIf: { key: "workType", values: [WFH_BEATS] } },
      { key: "performance", label: "Performance", placeholder: "Lead vocals, guitar, background vocals...", showIf: { key: "workType", values: [WFH_SESSION] } },
      { key: "work", label: "Description of the work", type: "textarea", placeholder: "Record guitar parts for the song \"Title\", including two takes per section.", showIf: { key: "workType", values: [WFH_OTHER] } },
      { key: "details", label: "Extra details (optional)", type: "textarea", placeholder: "Genre, references, number of revisions, anything else agreed", showIf: { key: "workType", values: [WFH_SONGWRITING, WFH_BEATS, WFH_SESSION] } },
      { key: "deadline", label: "Deadline", type: "date" },
      { key: "fee", label: "Payment (USD)", type: "number", placeholder: "300" },
      { key: "paymentTerms", label: "Payment terms", placeholder: "50% upfront, 50% on delivery", default: "Paid in full within 7 days of delivery" },
      { key: "credit", label: "Credit (optional)", placeholder: "Written by Alex Lee / Prod. by Alex Lee" },
      { key: "state", label: "Governing law (state/country)", placeholder: "Florida, USA" },
    ],
    build: (v) => {
      const type = v.workType || WFH_OTHER;
      const songs = val(v, "songs");
      const details = (v.details || "").trim();
      const extra = details ? ` Additional details: ${details}${/[.!?]$/.test(details) ? "" : "."}` : "";
      const n = Math.max(1, parseInt((v.beatCount || "").trim(), 10) || 1);
      const beats = n === 1 ? "one (1) original instrumental (a \"beat\")" : `${n} original instrumentals ("beats")`;

      let services: string;
      let titleSuffix = "";
      const typeSections: Section[] = [];
      if (type === WFH_SONGWRITING) {
        titleSuffix = " (Songwriting)";
        services = `The Contractor will write ${scopeText(v.writingScope)} for the following song(s) for the Client: ${songs} (the "Composition(s)").${extra} Everything the Contractor creates in performing these services, including lyrics, melodies, music, demos, voice memos, drafts and alternate versions, is the "Work Product."`;
        typeSections.push({ heading: "Songwriting and Publishing", body: [`The Client (or anyone the Client chooses) is the sole author and owner of the Composition(s), including 100% of the writer's share and the publisher's share. The Client may register the Composition(s) with any performing rights organization, publishing administrator, the Mechanical Licensing Collective and the U.S. Copyright Office without listing the Contractor as a writer. The Contractor will not register, claim or collect any share of the Composition(s), and will not use any part of the Work Product in another song or give it to anyone else.`] });
      } else if (type === WFH_BEATS) {
        titleSuffix = " (Beats)";
        const files = v.beatFiles === BEAT_FILES[0] ? "a high-quality WAV file of each beat" : v.beatFiles === BEAT_FILES[2] ? "a high-quality WAV file of each beat, the separate trackout stems and the full project/session files" : "a high-quality WAV file of each beat and the separate trackout stems";
        services = `The Contractor will produce ${beats} for the Client${(v.songs || "").trim() ? ` for the following song(s): ${songs}` : ""} and deliver ${files}.${extra} Everything the Contractor creates in performing these services, including the beats, their compositions and sound recordings, stems, project files, drafts and alternate versions, is the "Work Product."`;
        typeSections.push({ heading: "Beats", body: [`The Client owns the beats exclusively, including both the musical composition and the sound recording of each one. The Contractor gets no producer royalty, points or publishing share, and the Client may register the beats and any songs made with them in the Client's name. The Contractor will not sell, lease or license the beats, or any version that is substantially similar, to anyone else, and will not register them with Content ID or any similar service. The Contractor keeps ownership of its own drum kits, presets and sound libraries used to make the beats, and grants the Client a perpetual, royalty-free license to use them as part of the beats.`] });
      } else if (type === WFH_SESSION) {
        titleSuffix = " (Session Performance)";
        services = `The Contractor will record the following performance(s) for the Client: ${val(v, "performance")}, for the following song(s): ${songs}.${extra} Everything the Contractor records or creates in performing these services, including all takes, ad-libs, stems and files, is the "Work Product."`;
        typeSections.push({ heading: "Performances", body: [`The Client may edit, mix, process, combine and use the Contractor's performances in any recording, video or other media, in whole or in part, without further approval or payment. The Client may use the Contractor's name and approved likeness and biography in credits and to promote the recordings. Unless the Parties agree otherwise in writing, the Contractor does not write any part of the Composition(s) and gets no writer's share. Nothing in this Agreement stops the Contractor from collecting payments that are owed directly to non-featured performers by law or by a collective (for example, through the AFM & SAG-AFTRA Fund).`] });
      } else {
        services = `The Contractor will perform the following work for the Client: ${val(v, "work")}. Everything the Contractor creates in performing these services, including recordings, compositions, artwork, footage, files, drafts and stems, is the "Work Product."`;
      }

      const sections: Section[] = [
        { heading: "Services", body: [`${services} These services are the "Services."`] },
        { heading: "Deadline", body: [`The Contractor will deliver the Work Product on or before ${dateVal(v, "deadline")}, unless the Parties agree in writing to a different date. The Client may ask for reasonable revisions consistent with the description of the Services.`] },
        { heading: "Payment", body: [`The Client will pay the Contractor ${money(v, "fee")} for the Services. Payment terms: ${val(v, "paymentTerms")}. This payment is the Contractor's full compensation for the Services and for all rights granted in this Agreement. No royalties, points, publishing or further payments are owed unless agreed in a separate signed writing.`] },
        { heading: "Work Made for Hire", body: [`The Work Product is a "work made for hire" as defined in the U.S. Copyright Act, and the Client is its sole author and owner from the moment of creation. To the extent any Work Product is not a work made for hire, the Contractor hereby assigns to the Client all right, title and interest in it worldwide, including all copyrights in both compositions and sound recordings, and waives any moral rights to the extent allowed by law. The Contractor will sign any further documents reasonably needed to confirm the Client's ownership, such as copyright or split registration forms.`] },
        ...typeSections,
        { heading: "Credit", body: [(v.credit || "").trim() ? `Where credits are given, the Client will make reasonable efforts to credit the Contractor as "${v.credit.trim()}". Failure to give credit is not a breach of this Agreement.` : `The Client may, but is not required to, credit the Contractor. Failure to give credit is not a breach of this Agreement.`] },
        { heading: "Independent Contractor", body: [`The Contractor is an independent contractor, not an employee, partner or agent of the Client. The Contractor is responsible for their own taxes, equipment and expenses unless the Parties agree otherwise in writing.`] },
        { heading: "Originality", body: [`The Contractor confirms the Work Product is original, does not include third-party material (including samples, interpolations, stock footage or fonts) without the Client's written approval, and does not, to the Contractor's knowledge, infringe anyone's rights.`] },
        { heading: "Confidentiality", body: [`The Contractor will keep unreleased music, plans and other non-public information received from the Client confidential, and will not share or release the Work Product without the Client's written permission. The Contractor may show the Work Product in a portfolio only after the Client has released it publicly.`] },
        { heading: "General", body: [`This Agreement is governed by the laws of ${val(v, "state")}. It is the entire agreement between the Parties about its subject and replaces any earlier understanding. Changes must be in writing and signed by both Parties. If any part is found unenforceable, the rest stays in effect. This Agreement may be signed electronically and in counterparts, each of which is an original.`] },
      ];
      return {
        title: `Work for Hire Agreement${titleSuffix}`,
        intro: `This Work for Hire Agreement (the "Agreement") is made as of ${dateVal(v, "effectiveDate")} (the "Effective Date") between ${val(v, "client")} (the "Client") and ${val(v, "contractor")} (the "Contractor"). The Client and the Contractor are each a "Party" and together the "Parties."`,
        sections: sections.map((sec, i) => ({ ...sec, heading: `${i + 1}. ${sec.heading}` })),
        parties: [
          { role: "Client", name: (v.client || "").trim() },
          { role: "Contractor", name: (v.contractor || "").trim() },
        ],
      };
    },
  },
  {
    id: "mixing-mastering",
    name: "Mixing & Mastering Agreement",
    summary: "An engineer mixes and/or masters songs for an artist: fee, revision rounds, delivery files and credit. The artist owns the final mixes and masters.",
    inputs: [
      { key: "effectiveDate", label: "Effective date", type: "date", default: today() },
      { key: "engineer", label: "Engineer (legal name)", placeholder: "Jane Doe", contact: true },
      { key: "artist", label: "Artist / client (legal name)", placeholder: "John Smith p/k/a Johnny", contact: true },
      { key: "service", label: "Services", type: "select", options: ["Mixing and Mastering", "Mixing", "Mastering"], default: "Mixing and Mastering" },
      { key: "songs", label: "Song title(s)", placeholder: "Song title" },
      { key: "fee", label: "Total fee (USD)", type: "number", placeholder: "250" },
      { key: "paymentTerms", label: "Payment terms", placeholder: "50% upfront, 50% on delivery", default: "50% upfront, 50% before final files are delivered" },
      { key: "revisions", label: "Revision rounds included", type: "number", default: "3" },
      { key: "delivery", label: "Delivery date", type: "date" },
      { key: "credit", label: "Engineer credit", placeholder: "Mixed & mastered by Jane Doe" },
      { key: "state", label: "Governing law (state/country)", placeholder: "Florida, USA" },
    ],
    build: (v) => {
      const service = (v.service || "Mixing and Mastering").trim();
      const lower = service.toLowerCase();
      const files = lower === "mastering"
        ? "a final master of each song as a 24-bit WAV at the original sample rate and a 16-bit/44.1 kHz WAV"
        : lower === "mixing"
          ? "a final stereo mix of each song as a 24-bit WAV at the original sample rate, with headroom for mastering"
          : "a final stereo mix of each song (24-bit WAV) and a final master of each song (24-bit WAV and 16-bit/44.1 kHz WAV)";
      return {
        title: `${service} Agreement`,
        intro: `This ${service} Agreement (the "Agreement") is made as of ${dateVal(v, "effectiveDate")} (the "Effective Date") between ${val(v, "engineer")} (the "Engineer") and ${val(v, "artist")} (the "Artist").`,
        sections: [
          { heading: "1. Services", body: [`The Engineer will provide ${lower} services (the "Services") for the following song(s): ${val(v, "songs")} (the "Songs").`] },
          { heading: "2. Artist Materials", body: [`The Artist will provide the multitrack stems, session files and references the Engineer reasonably needs, in a standard format and clearly labeled. The Artist confirms it has the rights to all materials it provides, including any samples, and the Engineer is not responsible for clearing them.`] },
          { heading: "3. Delivery", body: [`The Engineer will deliver ${files} on or before ${dateVal(v, "delivery")}, unless the Parties agree in writing to a different date. Delays caused by late or incomplete Artist materials extend the delivery date accordingly. Instrumental, clean or performance versions are included only if agreed in writing.`] },
          { heading: "4. Fee and Payment", body: [`The Artist will pay the Engineer a total fee of ${money(v, "fee")}. Payment terms: ${val(v, "paymentTerms")}. Final files are released once the fee has been paid in full. The fee is the Engineer's full compensation; no royalties or points are owed unless agreed in a separate signed writing.`] },
          { heading: "5. Revisions", body: [`The fee includes ${(v.revisions || "").trim() || "____"} round(s) of revisions per song, where a round is one set of notes sent together. Additional rounds, or changes after approval or after new materials are supplied, will be charged at a rate the Parties agree on in writing before the work starts.`] },
          { heading: "6. Ownership", body: [`Upon full payment, the Artist owns the final mixes and masters, and the Engineer assigns to the Artist any rights it may have in them. The Engineer keeps ownership of its own tools, presets, templates and techniques. The Engineer does not claim any ownership of the underlying compositions or recordings.`] },
          { heading: "7. Credit", body: [`Where credits are given, the Artist will make reasonable efforts to credit the Engineer as "${val(v, "credit")}". Failure to give credit is not a breach, provided the Artist corrects it within a reasonable time after notice where possible.`] },
          { heading: "8. Files and Confidentiality", body: [`The Engineer will keep session files for at least 90 days after delivery and is not responsible for them after that. The Engineer will keep unreleased music confidential and will not share it without the Artist's permission, except to show it in a portfolio after public release.`] },
          { heading: "9. Cancellation", body: [`Either Party may end this Agreement with written notice. If the Artist cancels after work has started, any upfront payment is non-refundable and the Artist pays for work completed to date. If the Engineer cancels before delivery, the Engineer refunds payments for work not delivered.`] },
          { heading: "10. General", body: [`This Agreement is governed by the laws of ${val(v, "state")}. It is the entire agreement between the Parties about its subject and replaces any earlier understanding. Changes must be in writing and signed by both Parties. If any part is found unenforceable, the rest stays in effect. This Agreement may be signed electronically and in counterparts, each of which is an original.`] },
        ],
        parties: [
          { role: "Engineer", name: (v.engineer || "").trim() },
          { role: "Artist", name: (v.artist || "").trim() },
        ],
      };
    },
  },
];

// Standard PDF fonts only cover Latin-1, so normalize anything else.
const clean = (s: string) =>
  s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").replace(/[^\x20-\x7E\xA0-\xFF\n]/g, "");

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= width) line = next;
      else {
        if (line) lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  return lines;
}

export async function buildAgreementPdf(t: AgreementTemplate, values: Record<string, string>): Promise<{ bytes: Uint8Array; title: string }> {
  const content = t.build(values);
  const pdf = await PDFDocument.create();
  pdf.setTitle(content.title);
  const regular = await pdf.embedFont(StandardFonts.TimesRoman);
  const bold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const W = 612, H = 792, M = 72, width = W - M * 2;
  const ink = rgb(0.1, 0.1, 0.1);
  let page = pdf.addPage([W, H]);
  let y = H - M;

  const ensure = (h: number) => {
    if (y - h < M) {
      page = pdf.addPage([W, H]);
      y = H - M;
    }
  };
  const para = (text: string, font: PDFFont, size: number, gapAfter: number, center = false) => {
    const lh = size * 1.4;
    for (const line of wrap(clean(text), font, size, width)) {
      ensure(lh);
      const x = center ? (W - font.widthOfTextAtSize(line, size)) / 2 : M;
      page.drawText(line, { x, y: y - size, size, font, color: ink });
      y -= lh;
    }
    y -= gapAfter;
  };

  para(content.title.toUpperCase(), bold, 16, 14, true);
  para(content.intro, regular, 11, 10);
  for (const s of content.sections) {
    ensure(11 * 1.4 * 3); // keep a heading with the start of its text
    para(s.heading, bold, 11.5, 2);
    for (const b of s.body) para(b, regular, 11, 8);
  }

  // Signature block: one box per party, room for a placed signature field
  ensure(40);
  para("IN WITNESS WHEREOF, the Parties have signed this Agreement as of the Effective Date.", regular, 11, 14);
  for (const p of content.parties) {
    ensure(120);
    page.drawText(clean(p.role.toUpperCase()), { x: M, y: y - 11, size: 11, font: bold, color: ink });
    y -= 52;
    page.drawLine({ start: { x: M, y }, end: { x: M + 260, y }, thickness: 0.8, color: ink });
    page.drawText("Signature", { x: M, y: y - 12, size: 9, font: regular, color: ink });
    page.drawLine({ start: { x: M + 300, y }, end: { x: M + 440, y }, thickness: 0.8, color: ink });
    page.drawText("Date", { x: M + 300, y: y - 12, size: 9, font: regular, color: ink });
    y -= 30;
    page.drawText(clean(`Name: ${p.name || BLANK}`), { x: M, y: y - 10, size: 10, font: regular, color: ink });
    y -= 34;
  }

  const suffix = (values.songs || values.contractor || "").trim();
  return { bytes: await pdf.save(), title: content.title + (suffix ? ` - ${suffix}` : "") };
}
