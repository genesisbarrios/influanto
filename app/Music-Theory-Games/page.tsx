"use client";
import React, { Suspense, useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ToolSeo from "@/components/ToolSeo";
import ToolJoinSidebar, { useShowJoinSidebar, toolPaneClass } from "@/components/ToolJoinSidebar";
import Icon3D from "@/components/Icon3D";
import NoteReadingGame from "@/components/theory/NoteReadingGame";
import PianoGame from "@/components/theory/PianoGame";

type Game = "notes" | "piano";

const GAMES: { id: Game; icon: "notebook" | "computer"; title: string; desc: string }[] = [
  { id: "notes", icon: "notebook", title: "Note Reading", desc: "Read notes on the treble and bass clef. Easy, Medium and Hard add more and more ledger lines." },
  { id: "piano", icon: "computer", title: "Piano", desc: "Find and name the keys, then build scales and chords and name chords by sight and sound." },
];

export default function MusicTheoryGames() {
  const showSidebar = useShowJoinSidebar();
  const [game, setGame] = useState<Game | null>(null);

  // Deep links: /Music-Theory-Games?game=notes or ?game=piano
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
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">Music Theory Games</h1>
              <p className="text-gray-500">Learn to read music and find your way around the piano, one quick round at a time.</p>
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
              </div>
            )}

            {game === "notes" && <NoteReadingGame onBack={() => open(null)} />}
            {game === "piano" && <PianoGame onBack={() => open(null)} />}
          </div>
        </div>
        <ToolJoinSidebar show={showSidebar} />
      </div>
      <ToolSeo slug="Music-Theory-Games" />
      <Footer />
    </>
  );
}
