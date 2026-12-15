import type { ReactNode } from "react";
import { getSEOTags } from "@/libs/seo";

// The page is a client component, so its title/description live here to be
// server-rendered for search engines.
const title = "Music Theory Games — Learn to Read Music & Piano, Free | Influanto";
const description =
  "Free music theory games: learn to read treble and bass clef notes (with ledger lines), find and name piano keys, and build scales and chords. Easy, medium and hard modes.";

export const metadata = getSEOTags({
  title,
  description,
  keywords: [
    "music theory games",
    "note reading game",
    "learn to read sheet music",
    "treble clef notes",
    "bass clef notes",
    "ledger lines practice",
    "piano keys game",
    "learn piano notes",
    "piano scales practice",
    "piano chords game",
  ],
  canonicalUrlRelative: "/Music-Theory-Games",
  openGraph: { title, description, url: "https://www.influanto.com/Music-Theory-Games" },
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
