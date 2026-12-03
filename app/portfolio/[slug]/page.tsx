import type { Metadata } from "next";
import { buildReleaseMetadata } from "@/libs/releaseMetadata";
import ReleasePageClient from "@/app/release/[slug]/ReleasePageClient";

// Portfolios are EPKs (release pages with page_type "epk") of accounts whose
// roles aren't music related; same client, portfolio-friendly URL.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  return buildReleaseMetadata(params.slug);
}

export default function Page() {
  return <ReleasePageClient />;
}
