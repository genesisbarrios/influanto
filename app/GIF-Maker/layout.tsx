import type { ReactNode } from "react";
import { getSEOTags } from "@/libs/seo";

// The page is a client component, so its title/description live here to be
// server-rendered for search engines.
const title = "Free GIF Maker: Image & Video to GIF with 3D Spin | Influanto";
const description =
  "Make a GIF from a picture, several pictures or a video, free. Spin, flip and rock your cover art in 3D, add a caption, trim video clips and download. Runs in your browser with no upload.";

export const metadata = getSEOTags({
  title,
  description,
  keywords: ["gif maker", "image to gif", "video to gif", "spinning gif maker", "3d gif maker", "png to gif", "mp4 to gif", "free gif maker"],
  canonicalUrlRelative: "/GIF-Maker",
  openGraph: { title, description, url: "https://www.influanto.com/GIF-Maker" },
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
