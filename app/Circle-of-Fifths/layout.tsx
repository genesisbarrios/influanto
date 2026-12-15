import type { ReactNode } from "react";
import { getSEOTags } from "@/libs/seo";

// The page is a client component, so its title/description live here to be
// server-rendered for search engines.
const title = "Interactive Circle of Fifths — Key Signatures, Scales & Chords | Influanto";
const description =
  "Free interactive circle of fifths: tap any key to see and hear its key signature, scale and chords, plus an illustrated guide to how the circle works and how to read key signatures.";

export const metadata = getSEOTags({
  title,
  description,
  keywords: [
    "circle of fifths",
    "interactive circle of fifths",
    "circle of fifths explained",
    "key signatures",
    "how to read key signatures",
    "order of sharps and flats",
    "relative minor",
    "chords in a key",
    "circle of fifths chart",
  ],
  canonicalUrlRelative: "/Circle-of-Fifths",
  openGraph: { title, description, url: "https://www.influanto.com/Circle-of-Fifths" },
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
