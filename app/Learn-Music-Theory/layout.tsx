import type { ReactNode } from "react";
import { getSEOTags } from "@/libs/seo";

// The page is a client component, so its title/description live here to be
// server-rendered for search engines.
const title = "Learn Music Theory — Read Music, Piano & Circle of Fifths, Free | Influanto";
const description =
  "Learn music theory free: games to read treble and bass clef notes (with ledger lines), find and name piano keys, build scales and chords, and explore the circle of fifths. Easy, medium and hard modes.";

export const metadata = getSEOTags({
  title,
  description,
  keywords: [
    "learn music theory",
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
  canonicalUrlRelative: "/Learn-Music-Theory",
  openGraph: { title, description, url: "https://www.influanto.com/Learn-Music-Theory" },
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
