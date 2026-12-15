"use client";
import React, { Suspense, useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ToolSeo from "@/components/ToolSeo";
import ToolJoinSidebar, { useShowJoinSidebar, toolPaneClass } from "@/components/ToolJoinSidebar";
import Link from "next/link";
import Icon3D, { type Icon3DName } from "@/components/Icon3D";
import NoteReadingGame from "@/components/theory/NoteReadingGame";
import PianoGame from "@/components/theory/PianoGame";

type Game = "notes" | "piano";

const GAMES: { id: Game; icon: Icon3DName; title: string; desc: string }[] = [
  { id: "notes", icon: "notebook", title: "Note Reading", desc: "Read notes on the treble and bass clef. Easy, Medium and Hard add more and more ledger lines." },
  { id: "piano", icon: "piano", title: "Piano", desc: "Find and name the keys, then build scales and chords and name chords by sight and sound." },
];

export default function LearnMusicTheory() {
  const showSidebar = useShowJoinSidebar();
  const [game, setGame] = useState<Game | null>(null);

  // Deep links: /Learn-Music-Theory?game=notes or ?game=piano
  useEffect(() => {
    const g = new URLSearchParams(window.location.search).get("game");
    if (g === "notes" || g === "piano") setGame(g);
  }, []);

  const open = (g: Game | null) => {
    setGame(g);
    const url = new URL(window.location.href);
    if (g) url.searchParams.set("game", g); else url.searchParams.delete("game");
    window.history.replaceState(null, "", url);
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      <Suspense><Header /></Suspense>
      <div className="flex flex-col sm:flex-row w-full min-h-[calc(100svh-57px)] lg:min-h-[calc(100svh-80px)]">
        <div className={toolPaneClass(showSidebar, "px-4 py-8 sm:p-8")}>
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-6">
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">Learn Music Theory</h1>
              <p className="text-gray-500">Learn to read music, find your way around the piano and master the circle of fifths, one quick round at a time.</p>
            </div>

            {!game && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {GAMES.map(g => (
                  <button key={g.id} onClick={() => open(g.id)}
                    className="p-8 bg-white rounded-2xl border-2 border-gray-200 hover:border-blue-500 hover:shadow-md transition-all text-left cursor-pointer">
                    <div className="mb-3"><Icon3D name={g.icon} size={84} /></div>
                    <h2 className="text-xl font-bold text-gray-900 mb-1">{g.title}</h2>
                    <p className="text-sm text-gray-500">{g.desc}</p>
                  </button>
                ))}
                <Link href="/Circle-of-Fifths"
                  className="p-8 bg-white rounded-2xl border-2 border-gray-200 hover:border-blue-500 hover:shadow-md transition-all text-left sm:col-span-2 flex flex-col sm:flex-row sm:items-center gap-4">
                  <Icon3D name="circle-of-fifths" size={84} />
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 mb-1">Circle of Fifths</h2>
                    <p className="text-sm text-gray-500">An interactive, colorful circle of fifths: see and hear every key&apos;s signature, scale and chords, with an illustrated guide to how it works.</p>
                  </div>
                </Link>
              </div>
            )}

            {game === "notes" && <NoteReadingGame onBack={() => open(null)} />}
            {game === "piano" && <PianoGame onBack={() => open(null)} />}
          </div>
        </div>
        <ToolJoinSidebar show={showSidebar} />
      </div>
      <ToolSeo slug="Learn-Music-Theory" />
      <Footer />
    </>
  );
}
