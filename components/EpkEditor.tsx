"use client";
/* eslint-disable react/no-unescaped-entities */
import { useEffect, useState } from "react";
import apiClient from "@/libs/api";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash, faPlus, faCheck, faImage, faChevronUp, faChevronDown } from "@fortawesome/free-solid-svg-icons";
import ImagePicker from "@/components/ImagePicker";
import { EPK_LIMITS, withEpkDefaults, type Epk, type EpkRelease } from "@/libs/epk";
import { isEmbeddableVideo } from "@/libs/videoEmbed";

// EPK-only fields in the release page editor (create + edit). The page's
// name/image/description/video/links fields above it become the artist name,
// artist photo, tagline, featured video, and streaming links.

const label = "block font-bold mb-1";

// Compact stacked up/down arrows for reordering a row
function MoveButtons({ index, count, onMove }: { index: number; count: number; onMove: (from: number, to: number) => void }) {
  const btn = "w-6 h-[18px] flex items-center justify-center rounded text-[10px] text-gray-500 hover:bg-gray-200 hover:text-gray-800 disabled:opacity-25 disabled:hover:bg-transparent";
  return (
    <div className="flex flex-col gap-0.5 flex-shrink-0">
      <button type="button" className={btn} disabled={index === 0} onClick={() => onMove(index, index - 1)} aria-label="Move up"><FontAwesomeIcon icon={faChevronUp} /></button>
      <button type="button" className={btn} disabled={index === count - 1} onClick={() => onMove(index, index + 1)} aria-label="Move down"><FontAwesomeIcon icon={faChevronDown} /></button>
    </div>
  );
}
const addBtn = "text-xs text-blue-600 hover:text-blue-800 font-medium px-2 py-0.5 rounded border border-blue-400 hover:border-blue-600 transition-colors";

const EPK_COPY = {
  details: "Press Kit Details", detailsHint: "Everything a booker, promoter, or journalist needs on one page.",
  genre: "Genre", genrePh: "e.g. Latin House, Alt R&B",
  email: "Booking email", emailPh: "booking@yourname.com",
  pressKit: "Press kit / tech rider download",
  bioPh: "Tell your story: where you're from, your sound, notable releases, and what's next.",
  highlightsHint: "Streams, playlists, press, awards, support slots — one per line.", highlightPh: "e.g. 1M+ streams on Spotify",
  videos: "More videos & playlists", videosHint: "YouTube or Vimeo links to live sets, music videos, or interviews.",
  live: "Live performances", liveHint: "Venues, festivals, and events you've performed at.", venuePh: "Venue", addVenue: "+ Add venue",
  releases: "Releases", releasesHint: "Pick your Influanto release pages to show their cover and title (they link to the release page), or add a custom release.",
  releasesEmpty: "No release pages yet — create one in the Releases tab, or add a custom release below.",
  releaseLinkPh: "Link (Spotify, Bandcamp…)", addRelease: "+ Add custom release",
  gallery: "Photo gallery", galleryHint: "Press photos and live shots", addPhoto: "Add a gallery photo",
  press: "Press quotes", pressHint: "What blogs, DJs, or other artists have said about you.", sourcePh: "Source (e.g. Lyrical Lemonade)", addQuote: "+ Add quote",
};
const PORTFOLIO_COPY: typeof EPK_COPY = {
  details: "Portfolio Details", detailsHint: "Everything a client or collaborator needs to see your work and hire you, on one page.",
  genre: "Specialty", genrePh: "e.g. Wedding photography, Brand design",
  email: "Contact email", emailPh: "hello@yourname.com",
  pressKit: "Resume / rate card download",
  bioPh: "Tell your story: what you do, who you've worked with, and what you're looking for next.",
  highlightsHint: "Clients, awards, features, milestones — one per line.", highlightPh: "e.g. Featured in Vogue",
  videos: "More videos & playlists", videosHint: "YouTube or Vimeo links to reels, work samples, or interviews.",
  live: "Events & exhibitions", liveHint: "Events, exhibitions, shows, or talks you've been part of.", venuePh: "Event", addVenue: "+ Add event",
  releases: "Projects", releasesHint: "Pick your Influanto pages to show their cover and title, or add a custom project with its own link.",
  releasesEmpty: "No pages to pick yet — add a custom project below.",
  releaseLinkPh: "Link (website, Behance, Instagram…)", addRelease: "+ Add project",
  gallery: "Work samples", galleryHint: "Photos of your work", addPhoto: "Add a work sample",
  press: "Testimonials", pressHint: "What clients and collaborators have said about you.", sourcePh: "Name (e.g. Jane Doe, Acme Co.)", addQuote: "+ Add testimonial",
};

export default function EpkEditor({
  value,
  onChange,
  galleryImages,
  userId,
  font,
  portfolio,
}: {
  value: Partial<Epk> | undefined;
  onChange: (epk: Epk) => void;
  galleryImages: string[];
  userId?: string;
  font?: string;
  portfolio?: boolean; // non-music account: same editor, worded as a Portfolio
}) {
  const E = portfolio ? PORTFOLIO_COPY : EPK_COPY;
  const epk = withEpkDefaults(value);
  const set = (patch: Partial<Epk>) => onChange({ ...epk, ...patch });
  // Which image the picker is filling: the gallery, or a custom release's cover (by index)
  const [picker, setPicker] = useState<null | "gallery" | number>(null);
  const [myReleases, setMyReleases] = useState<{ id: string; name: string; image: string }[]>([]);

  useEffect(() => {
    apiClient.get("/get-release-pages").then((res: any) => {
      const pages = Array.isArray(res?.data) ? res.data : [];
      setMyReleases(pages.filter((p: any) => p.pageType !== "epk").map((p: any) => ({ id: p.id, name: p.name, image: p.image })));
    }).catch(() => {});
  }, []);

  const selectedIds = epk.releases.flatMap((r) => (r.kind === "page" ? [r.id] : []));
  const customReleases = epk.releases.map((r, i) => ({ r, i })).filter((x) => x.r.kind === "custom") as { r: Extract<EpkRelease, { kind: "custom" }>; i: number }[];
  const togglePage = (id: string) =>
    set({ releases: selectedIds.includes(id) ? epk.releases.filter((r) => !(r.kind === "page" && r.id === id)) : [...epk.releases, { kind: "page", id }] });
  const setCustom = (i: number, patch: Partial<Extract<EpkRelease, { kind: "custom" }>>) =>
    set({ releases: epk.releases.map((r, idx) => (idx === i && r.kind === "custom" ? { ...r, ...patch } : r)) });

  const setAt = <K extends "highlights" | "videos" | "gallery">(key: K, i: number, v: string) =>
    set({ [key]: epk[key].map((x, idx) => (idx === i ? v : x)) } as Partial<Epk>);
  const moveIn = (key: "highlights" | "videos" | "venues") => (from: number, to: number) => {
    const arr = [...(epk[key] as any[])];
    if (to < 0 || to >= arr.length) return;
    const [item] = arr.splice(from, 1);
    arr.splice(to, 0, item);
    set({ [key]: arr } as Partial<Epk>);
  };
  const removeAt = (key: keyof Epk, i: number) =>
    set({ [key]: (epk[key] as any[]).filter((_, idx) => idx !== i) } as Partial<Epk>);

  const pickImage = (url: string) => {
    if (picker === "gallery") addGalleryImage(url);
    else if (typeof picker === "number" && url) setCustom(picker, { image: url });
  };

  const addGalleryImage = (url: string) => {
    if (url && !epk.gallery.includes(url) && epk.gallery.length < EPK_LIMITS.gallery) set({ gallery: [...epk.gallery, url] });
  };

  return (
    <div className="mt-6 p-4 bg-white rounded-lg border border-gray-200 space-y-6" style={{ fontFamily: font || "inherit" }}>
      <div>
        <h4 className="text-lg font-bold">{E.details}</h4>
        <p className="text-sm text-gray-500">{E.detailsHint}</p>
      </div>

      {/* Basics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={label}>{E.genre}</label>
          <input className="input w-full" placeholder={E.genrePh} value={epk.genre} onChange={(e) => set({ genre: e.target.value })} />
        </div>
        <div>
          <label className={label}>Based in</label>
          <input className="input w-full" placeholder="e.g. Miami, FL" value={epk.location} onChange={(e) => set({ location: e.target.value })} />
        </div>
        <div>
          <label className={label}>{E.email}</label>
          <input className="input w-full" type="email" placeholder={E.emailPh} value={epk.bookingEmail} onChange={(e) => set({ bookingEmail: e.target.value })} />
        </div>
        <div>
          <label className={label}>{E.pressKit}</label>
          <input className="input w-full" placeholder="Link to a PDF, Google Drive, or Dropbox file" value={epk.pressKitUrl} onChange={(e) => set({ pressKitUrl: e.target.value })} />
        </div>
      </div>

      {/* Bio */}
      <div>
        <label className={label}>Bio</label>
        <textarea
          className="input w-full"
          style={{ minHeight: 160, paddingTop: 8, lineHeight: 1.5 }}
          placeholder={E.bioPh}
          maxLength={EPK_LIMITS.bio}
          value={epk.bio}
          onChange={(e) => set({ bio: e.target.value })}
        />
        <p className="text-xs text-gray-400 text-right">{epk.bio.length} / {EPK_LIMITS.bio}</p>
      </div>

      {/* Highlights */}
      <div>
        <label className={label}>Highlights</label>
        <p className="text-xs text-gray-500 mb-2">{E.highlightsHint}</p>
        <div className="space-y-2">
          {epk.highlights.map((h, i) => (
            <div key={i} className="flex gap-2 items-center">
              <input className="input w-full" placeholder={E.highlightPh} value={h} onChange={(e) => setAt("highlights", i, e.target.value)} />
              <MoveButtons index={i} count={epk.highlights.length} onMove={moveIn("highlights")} />
              <button type="button" className="btn btn-sm btn-alert" onClick={() => removeAt("highlights", i)} aria-label="Remove highlight"><FontAwesomeIcon icon={faTrash} /></button>
            </div>
          ))}
        </div>
        {epk.highlights.length < EPK_LIMITS.highlights && (
          <button type="button" className={`${addBtn} mt-2`} onClick={() => set({ highlights: [...epk.highlights, ""] })}>+ Add highlight</button>
        )}
      </div>

      {/* Videos */}
      <div>
        <label className={label}>{E.videos}</label>
        <p className="text-xs text-gray-500 mb-2">{E.videosHint} Playlist links embed the whole playlist. Your featured video above shows first.</p>
        <div className="space-y-2">
          {epk.videos.map((v, i) => (
            <div key={i}>
              <div className="flex gap-2 items-center">
                <input className="input w-full" placeholder="YouTube or Vimeo video / playlist link" value={v} onChange={(e) => setAt("videos", i, e.target.value)} />
                <MoveButtons index={i} count={epk.videos.length} onMove={moveIn("videos")} />
                <button type="button" className="btn btn-sm btn-alert" onClick={() => removeAt("videos", i)} aria-label="Remove video"><FontAwesomeIcon icon={faTrash} /></button>
              </div>
              {v.trim() && !isEmbeddableVideo(v) && <p className="text-xs text-red-500 mt-1">That doesn't look like a YouTube or Vimeo link — it won't be shown.</p>}
            </div>
          ))}
        </div>
        {epk.videos.length < EPK_LIMITS.videos && (
          <button type="button" className={`${addBtn} mt-2`} onClick={() => set({ videos: [...epk.videos, ""] })}>+ Add video</button>
        )}
      </div>

      {/* Venues */}
      <div>
        <label className={label}>{E.live}</label>
        <p className="text-xs text-gray-500 mb-2">{E.liveHint}</p>
        <div className="space-y-2">
          {epk.venues.map((v, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_auto_auto] gap-1.5 sm:gap-2 items-center">
              <input className="input input-sm sm:input-md w-full min-w-0 px-2 sm:px-4 text-sm" placeholder={E.venuePh} aria-label={E.venuePh} value={v.name} onChange={(e) => set({ venues: epk.venues.map((x, idx) => (idx === i ? { ...x, name: e.target.value } : x)) })} />
              <input className="input input-sm sm:input-md w-full min-w-0 px-2 sm:px-4 text-sm" placeholder="City" aria-label="City" value={v.city} onChange={(e) => set({ venues: epk.venues.map((x, idx) => (idx === i ? { ...x, city: e.target.value } : x)) })} />
              <input className="input input-sm sm:input-md w-full min-w-0 px-2 sm:px-4 text-sm" placeholder="Year" aria-label="Year or date" value={v.date} onChange={(e) => set({ venues: epk.venues.map((x, idx) => (idx === i ? { ...x, date: e.target.value } : x)) })} />
              <MoveButtons index={i} count={epk.venues.length} onMove={moveIn("venues")} />
              <button type="button" className="btn btn-xs sm:btn-sm btn-alert" onClick={() => removeAt("venues", i)} aria-label="Remove venue"><FontAwesomeIcon icon={faTrash} /></button>
            </div>
          ))}
        </div>
        {epk.venues.length < EPK_LIMITS.venues && (
          <button type="button" className={`${addBtn} mt-2`} onClick={() => set({ venues: [...epk.venues, { name: "", city: "", date: "" }] })}>{E.addVenue}</button>
        )}
      </div>

      {/* Releases */}
      <div>
        <label className={label}>{E.releases}</label>
        <p className="text-xs text-gray-500 mb-2">{E.releasesHint}</p>
        {myReleases.length > 0 ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2 mb-3">
            {myReleases.map((p) => {
              const pos = selectedIds.indexOf(p.id);
              return (
                <button key={p.id} type="button" onClick={() => togglePage(p.id)} aria-pressed={pos >= 0}
                  className={`relative text-left rounded-md overflow-hidden border-2 transition-colors ${pos >= 0 ? "border-blue-500" : "border-transparent hover:border-gray-300"}`}>
                  {p.image
                    ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.image} alt={p.name} className="w-full aspect-square object-cover" />
                    : <div className="w-full aspect-square bg-gray-200 flex items-center justify-center text-gray-400"><FontAwesomeIcon icon={faImage} /></div>}
                  <span className="block text-xs font-medium px-1 py-1 truncate">{p.name}</span>
                  {pos >= 0 && (
                    <span className="absolute top-1 right-1 w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center" title={`Shown #${pos + 1}`}>
                      {pos + 1}
                    </span>
                  )}
                  {pos < 0 && <span className="absolute top-1 right-1 w-6 h-6 rounded-full bg-white/80 text-gray-400 text-xs flex items-center justify-center"><FontAwesomeIcon icon={faCheck} /></span>}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-gray-400 mb-3">{E.releasesEmpty}</p>
        )}
        <div className="space-y-2">
          {customReleases.map(({ r, i }) => (
            <div key={i} className="flex gap-2 items-center">
              <button type="button" onClick={() => setPicker(i)} aria-label="Choose cover image"
                className="w-12 h-12 flex-shrink-0 rounded-md overflow-hidden border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center text-gray-400 hover:border-blue-400">
                {r.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.image} alt="" className="w-full h-full object-cover" /> : <FontAwesomeIcon icon={faImage} />}
              </button>
              <input className="input input-sm sm:input-md w-full min-w-0" placeholder="Title" value={r.title} onChange={(e) => setCustom(i, { title: e.target.value })} />
              <input className="input input-sm sm:input-md w-full min-w-0" placeholder={E.releaseLinkPh} value={r.url} onChange={(e) => setCustom(i, { url: e.target.value })} />
              <button type="button" className="btn btn-xs sm:btn-sm btn-alert" onClick={() => removeAt("releases", i)} aria-label="Remove release"><FontAwesomeIcon icon={faTrash} /></button>
            </div>
          ))}
        </div>
        {epk.releases.length < EPK_LIMITS.releases && (
          <button type="button" className={`${addBtn} mt-2`} onClick={() => set({ releases: [...epk.releases, { kind: "custom", title: "", image: "", url: "" }] })}>{E.addRelease}</button>
        )}
      </div>

      {/* Gallery */}
      <div>
        <label className={label}>{E.gallery}</label>
        <p className="text-xs text-gray-500 mb-2">{E.galleryHint} — up to {EPK_LIMITS.gallery}.</p>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
          {epk.gallery.map((src, i) => (
            <div key={src} className="relative group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Gallery photo ${i + 1}`} className="w-full aspect-square object-cover rounded-md" />
              <button
                type="button"
                onClick={() => removeAt("gallery", i)}
                aria-label="Remove photo"
                className="absolute top-1 right-1 w-7 h-7 rounded-md text-white text-xs"
                style={{ background: "rgba(220,38,38,0.85)" }}
              >
                <FontAwesomeIcon icon={faTrash} />
              </button>
            </div>
          ))}
          {epk.gallery.length < EPK_LIMITS.gallery && (
            <button type="button" onClick={() => setPicker("gallery")} className="aspect-square rounded-md border-2 border-dashed border-gray-300 text-gray-500 hover:border-blue-400 hover:text-blue-600 flex flex-col items-center justify-center text-xs gap-1">
              <FontAwesomeIcon icon={faPlus} />
              Add photo
            </button>
          )}
        </div>
      </div>

      {/* Press quotes */}
      <div>
        <label className={label}>{E.press}</label>
        <p className="text-xs text-gray-500 mb-2">{E.pressHint}</p>
        <div className="space-y-3">
          {epk.pressQuotes.map((q, i) => (
            <div key={i} className="p-3 bg-gray-50 rounded-md space-y-2">
              <textarea className="input w-full" style={{ minHeight: 70, paddingTop: 8 }} placeholder="The quote" value={q.quote} onChange={(e) => set({ pressQuotes: epk.pressQuotes.map((x, idx) => (idx === i ? { ...x, quote: e.target.value } : x)) })} />
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
                <input className="input w-full" placeholder={E.sourcePh} value={q.source} onChange={(e) => set({ pressQuotes: epk.pressQuotes.map((x, idx) => (idx === i ? { ...x, source: e.target.value } : x)) })} />
                <input className="input w-full" placeholder="Link to article (optional)" value={q.url} onChange={(e) => set({ pressQuotes: epk.pressQuotes.map((x, idx) => (idx === i ? { ...x, url: e.target.value } : x)) })} />
                <button type="button" className="btn btn-sm btn-alert" onClick={() => removeAt("pressQuotes", i)} aria-label="Remove quote"><FontAwesomeIcon icon={faTrash} /></button>
              </div>
            </div>
          ))}
        </div>
        {epk.pressQuotes.length < EPK_LIMITS.pressQuotes && (
          <button type="button" className={`${addBtn} mt-2`} onClick={() => set({ pressQuotes: [...epk.pressQuotes, { quote: "", source: "", url: "" }] })}>{E.addQuote}</button>
        )}
      </div>

      {picker !== null && (
        <ImagePicker
          title={picker === "gallery" ? E.addPhoto : "Choose a cover image"}
          images={galleryImages}
          uploadPreset="ReleasePageImages"
          uploadOptions={{ publicId: `user_${userId}_${picker === "gallery" ? "epkGallery" : "epkRelease"}_${Date.now()}` }}
          onUploaded={(result: any) => pickImage(result?.info?.secure_url || "")}
          onSelect={(url: string) => pickImage(url)}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}
