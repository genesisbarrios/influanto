import type React from "react";
import Link from "next/link";
import TestimonialsAvatars from "./TestimonialsAvatars";
import config from "@/config";
import ButtonGetInfluanto from "./ButtonGetInfluanto";
import MarketingWorkflowAnimation from "./MarketingWorkflowAnimation";

const Hero = () => {
  return (
    <section className="max-w-12xl mx-auto bg-base-100 flex flex-col lg:flex-row items-center justify-center gap-6 lg:gap-20 px-6 lg:px-8 py-6 lg:py-20">
      <div data-reveal="left" className="flex flex-col gap-5 lg:gap-14 items-center justify-center text-center lg:text-left lg:items-start">

        <h1 className="font-extrabold text-3xl sm:text-4xl lg:text-6xl tracking-tight md:-mb-4">
         The all in one marketing platform for artists, musicians, and creators.
        </h1>
        <p className="text-sm sm:text-base lg:text-lg opacity-80 leading-relaxed">
          <Link href="/link-in-bio" className="link link-hover">Link In Bio</Link>, Release Pages, Electronic Press Kits (EPK),{" "}
          <Link href="/blog/how-to-set-up-meta-pixel-for-musicians" className="link link-hover">Meta Pixel Tracking</Link>,{" "}
          <Link href="/split-sheets" className="link link-hover">Split Sheets</Link>,{" "}
          Producer Agreements &amp; Beat Licenses, Legal Agreements, PDF Signer (e-signatures),{" "}
          <Link href="/newsletter" className="link link-hover">Newsletter & Mailing List</Link>,{" "}
          <Link href="/qr-code-generator" className="link link-hover">QR Code Generator</Link>, and{" "}
          <Link href="/playlist-curator-tool" className="link link-hover">Playlist Curator Contact Tool</Link>.
        </p>
        <p className="text-sm sm:text-base lg:text-lg opacity-80 leading-relaxed">
          <Link href="/tools" className="link link-hover">Free Musician Tools</Link>: Reverb & BPM Calculator,{" "}
          <Link href="/Split-Sheet-Generator" className="link link-hover">Split Sheet Generator</Link>, Key Finder,{" "}
          <Link href="/Metronome" className="link link-hover">Online Metronome</Link>, Online Synth + more.
        </p>
        <ButtonGetInfluanto />

        <TestimonialsAvatars priority={true} />
      </div>
      <div data-reveal="right" className="medium:w-full w-full max-w-xl order-first lg:order-none" style={{ "--reveal-delay": "150ms" } as React.CSSProperties}>
        <MarketingWorkflowAnimation />
      </div>
    </section>
  );
};

export default Hero;
