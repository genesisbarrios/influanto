import { Suspense } from 'react'
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Problem from "@/components/Problem";
import FeaturesAccordion from "@/components/FeaturesAccordion";
import Pricing from "@/components/Pricing";
import FAQ from "@/components/FAQ";
import CTA from "@/components/CTA";
import Footer from "@/components/Footer";
import { JsonLd } from "@/components/SeoContent";
import { getSEOTags } from "@/libs/seo";

export const metadata = getSEOTags({
  title: "Influanto — Link in Bio, Newsletter, Split Sheets & Producer Agreements",
  description:
    "The all-in-one marketing platform for artists, musicians, and creators: link in bio, release pages, electronic press kits (EPK) with Meta Pixel tracking, newsletter and mailing list, split sheet generator, producer agreements and beat licenses, legal agreement templates, a PDF signer for e-signatures, QR codes, and a playlist curator contact tool. Free to start.",
  keywords: [
    "music marketing platform",
    "indie artist tools",
    "link in bio for musicians",
    "newsletter for musicians",
    "split sheet generator",
    "producer agreement template",
    "beat license agreement",
    "exclusive beat license contract",
    "work for hire agreement music",
    "mixing and mastering agreement",
    "music contract templates",
    "pdf signer",
    "e-signature for musicians",
    "playlist curator tool",
    "qr code generator",
    "release pages",
    "electronic press kit",
    "epk for musicians",
    "meta pixel for musicians",
    "facebook pixel link in bio",
  ],
  canonicalUrlRelative: "/",
});

export default function Home() {
  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
        <Hero />
        <Problem />
        <FeaturesAccordion />
        <Pricing />
        <FAQ />
        <CTA />
      <Footer />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Influanto",
          url: "https://www.influanto.com",
          logo: "https://www.influanto.com/icon.png",
          sameAs: ["https://instagram.com/_influanto", "https://x.com/_influanto", "https://tiktok.com/@_influanto"],
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Influanto",
          url: "https://www.influanto.com",
        }}
      />
    </>
  );
}