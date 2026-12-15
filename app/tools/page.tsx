"use client";
import React from "react";
import Header from "@/components/Header";
import { Suspense } from "react";
import Footer from "@/components/Footer";
import Link from "next/link";
import Icon3D, { TOOL_ICONS } from "@/components/Icon3D";
import { useShowJoinSidebar } from "@/components/ToolJoinSidebar";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faFileLines,
  faMusic,
  faDrum,
  faStopwatch,
  faGuitar,
  faEarListen,
  faKeyboard,
  faTag,
  faShieldHalved,
  faScrewdriverWrench,
  faLink,
  faWaveSquare,
  faFileAudio,
  faFileVideo,
  faDownload,
  faGraduationCap,
  faCircleNotch,
} from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { YOUTUBE_DOWNLOADER_LIVE } from "@/libs/features";

const calcDelayMs = (bpm: number, note: number) => {
  if (!bpm || !note) return "";
  return ((60000 / bpm) * note).toFixed(2);
};

// No metronome icon in Font Awesome's free set, so it's drawn here in the same format
const faMetronome = {
  prefix: "fas",
  iconName: "metronome",
  icon: [512, 512, [], "", "M200 32H312L448 448H64Z M224 80L148 400H364L288 80Z M244 368L318 112L342 119L268 375Z M290 190L338 204L326 246L278 232Z M40 448H472V480H40Z"],
} as unknown as IconDefinition;

// Desktop shows 4 per row, so rows are: tools 1-4, 5-8 (synth, ear training, tuner, metronome), 9+ (LUFS meter first)
const allTools: { title: string; description: string; href: string; icon: IconDefinition; color: string }[] = [
  {
    title: "Split Sheet Generator",
    description: "Create and export split sheets for your music collaborations.",
    href: "/Split-Sheet-Generator",
    icon: faFileLines,
    color: "#1e40af",
  },
  {
    title: "Song Key Finder",
    description: "Upload a song or use your mic to detect its musical key.",
    href: "/Key-Finder",
    icon: faMusic,
    color: "#2563eb",
  },
  {
    title: "BPM Calculator",
    description: "Tap/click on beat or upload the audio to find the tempo of your track.",
    href: "/BPM-Calculator",
    icon: faDrum,
    color: "#0284c7",
  },
  {
    title: "Delay & Reverb Time Calculator",
    description: "Calculate delay and reverb times for your song.",
    href: "/Reverb-and-Delay-Calculator",
    icon: faStopwatch,
    color: "#3b82f6",
  },
  {
    title: "Synthfluanto",
    description: "Create and share your own melodies with our synth.",
    href: "/Synthfluanto",
    icon: faKeyboard,
    color: "#1d4ed8",
  },
  {
    title: "Ear Training",
    description: "Pitch matching, interval recognition, and chord recognition for musicians, producers, and singers.",
    href: "/Ear-Training",
    icon: faEarListen,
    color: "#0ea5e9",
  },
  {
    title: "Chromatic Tuner",
    description: "Tune guitar, bass, violin, or any instrument with your mic.",
    href: "/Tuner",
    icon: faGuitar,
    color: "#1e3a8a",
  },
  {
    title: "Metronome",
    description: "Free online metronome with tap tempo, time signatures, and subdivisions.",
    href: "/Metronome",
    icon: faMetronome,
    color: "#0369a1",
  },
  {
    title: "LUFS Meter",
    description: "Drop in a song to check integrated, short-term & momentary loudness, LRA and true peak.",
    href: "/LUFS-Meter",
    icon: faWaveSquare,
    color: "#0369a1",
  },
  {
    title: "Learn Music Theory",
    description: "Learn to read treble & bass clef, find piano keys, build scales and chords, and master the circle of fifths.",
    href: "/Learn-Music-Theory",
    icon: faGraduationCap,
    color: "#1d4ed8",
  },
  {
    title: "Circle of Fifths",
    description: "Interactive circle of fifths: key signatures, scales and chords for every key, with a full guide.",
    href: "/Circle-of-Fifths",
    icon: faCircleNotch,
    color: "#7c3aed",
  },
  {
    title: "WAV to MP3 Converter",
    description: "Convert WAVs to MP3 up to 320 kbps, several at once. Nothing is uploaded.",
    href: "/WAV-to-MP3",
    icon: faFileAudio,
    color: "#2563eb",
  },
  {
    title: "MP4 to MOV Converter",
    description: "Turn MP4s into QuickTime MOVs for Final Cut & iMovie with zero quality loss.",
    href: "/MP4-to-MOV",
    icon: faFileVideo,
    color: "#60a5fa",
  },
  {
    title: "YouTube Downloader",
    description: "Save YouTube videos as MP4/MOV or audio as MP3/WAV. Free up to 720p, 4K with Pro.",
    href: "/YouTube-Downloader",
    icon: faDownload,
    color: "#dc2626",
  },
  {
    title: "Link Shortener",
    description: "Turn long streaming and merch links into short influanto.com links with click counts.",
    href: "/Link-Shortener",
    icon: faLink,
    color: "#2563eb",
  },
  {
    title: "Music Metadata Editor",
    description: "Edit MP3 & WAV tags — artist, composer, cover art, copyright — and download.",
    href: "/Metadata-Editor",
    icon: faTag,
    color: "#60a5fa",
  },
  {
    title: "Image Privacy Cleaner",
    description: "Strip GPS location & camera data (EXIF) from your photos.",
    href: "/Image-Privacy",
    icon: faShieldHalved,
    color: "#3a6fd8",
  },
  {
    title: "More Tools",
    description: "Sign Up to get access to more tools.",
    href: "api/auth/signin?callbackUrl=/dashboard",
    icon: faScrewdriverWrench,
    color: "#0c4a6e",
  },
];
const tools = allTools.filter((t) => YOUTUBE_DOWNLOADER_LIVE || t.href !== "/YouTube-Downloader");

export default function Tools() {
  const showSidebar = useShowJoinSidebar();

  return (
    <>  
    <Suspense>
        <Header />
    </Suspense> 
    <div 
      id="tools-bg"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        minHeight: "80vh",
        width: "100%"
      }}
    >
      {/* Left: Free Tools Grid */}
      <div
        style={{
          padding: "2rem",
          background: "#f9fafb"
        }}
        className={`tool-pane w-full p-8 ${showSidebar ? "sm:w-3/4 sm:border-r sm:border-gray-300" : ""}`}
      >
        <h1 className="text-2xl font-bold ml-8 mb-8 mt-4" style={{color: "#181b20"}}>Free Music Tools for Artists &amp; Producers</h1>
        <div
          style={{
            display: "grid",
            gap: "1.25rem",
            width: "100%",
            margin: "0 auto",
          }}
          className={`tools-grid grid-cols-2 lg:grid-cols-4 ${showSidebar ? "" : "tools-grid-loggedin"}`}
        >
          {tools.map((tool, i) => (
            <Link
              key={tool.href}
              href={tool.href}
              style={{
                background: "#fff",
                borderRadius: "16px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                padding: "2rem 1.5rem",
                textAlign: "center",
                textDecoration: "none",
                color: "#222",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                minHeight: "220px",
                transition: "box-shadow 0.2s, opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1), transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
                ["--reveal-delay" as any]: `${Math.min(i, 8) * 50}ms`,
              }}
              data-reveal="zoom"
              className="tool-card"
            >
              <span className="tool-card__icon" style={{ marginBottom: "0.75rem", fontSize: "2.5rem", color: tool.color, lineHeight: 1 }}>
                {TOOL_ICONS[tool.href] ? <Icon3D name={TOOL_ICONS[tool.href]} size={72} /> : <Icon3D name="star" size={72} />}
              </span>
              <span className="tool-card__title" style={{ fontWeight: 700, fontSize: "1.1rem", marginBottom: "0.5rem" }}>
                {tool.title}
              </span>
              <span className="tool-card__desc" style={{ color: "#666", fontSize: "0.98rem" }}>{tool.description}</span>
            </Link>
          ))}
        </div>
      </div>
      {/* Right: Sign up and info */}
      {showSidebar && (
        <div style={{ background: "#fff" }} className="w-full sm:w-1/4 flex flex-col">
          {/* Own wrapper so the sticky Join box stops above the ad instead of sliding over it */}
          <div className="flex-1">
          <div
            style={{
              position: "sticky",
              top: 0,
              minHeight: "100vh",
              padding: "2rem",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <h3 className="text-xl font-bold mb-4" style={{color: "#181b20"}}>Join Influanto</h3>
            <button
              className="btn btn-primary"
              style={{
                padding: "0.75rem 2rem",
                fontSize: "1.1rem",
                borderRadius: "8px",
                marginBottom: "1.5rem",
                background: "#2563eb",
                color: "#fff",
                border: "none",
                cursor: "pointer",
              }}
              onClick={() => window.location.href = "api/auth/signin?callbackUrl=/dashboard"}
            >
              Sign Up
            </button>
            <div style={{ color: "#444", textAlign: "center" }}>
              <p>
                Create your free Link in Bio, Create QR Codes, Search for Spotify Curators, and connect with other musicians.
              </p>
            </div>
          </div>
          </div>
        </div>
      )}
    </div>
    <style>{`
      #tools-bg {
        background: #638bcf !important;
      }

      /* phones: 2x2 grid of compact cards so four tools are visible at once */
      @media (max-width: 639px) {
        .tool-pane { padding: 1rem 0.75rem !important; }
        .tool-pane h1 { margin: 0.5rem 0 1rem 0.25rem !important; font-size: 1.2rem !important; }
        .tools-grid { gap: 0.6rem !important; }
        .tool-card { padding: 0.9rem 0.5rem !important; min-height: 0 !important; border-radius: 12px !important; }
        .tool-card img { width: 44px !important; height: 44px !important; }
        .tool-card__icon { margin-bottom: 0.4rem !important; }
        .tool-card__title { font-size: 0.85rem !important; margin-bottom: 0.25rem !important; line-height: 1.2; }
        .tool-card__desc { font-size: 0.7rem !important; line-height: 1.3; }
      }
      
      @media (min-width: 640px) {
        .tools-grid-loggedin {
          grid-template-columns: repeat(4, 1fr) !important;
          max-width: none !important;
        }

        #tools-bg {
          flex-direction: row !important;
        }
      }
    `}</style>
    <Footer></Footer>
    </>
  );
}
