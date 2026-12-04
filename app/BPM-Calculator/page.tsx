"use client";
import React, { useState, useEffect, useCallback } from "react";
import Header from "@/components/Header";
import { Suspense } from "react";
import Footer from "@/components/Footer";
import ToolSeo from "@/components/ToolSeo";
import ToolJoinSidebar, { useShowJoinSidebar, toolPaneClass } from "@/components/ToolJoinSidebar";
import { getSEOTags } from "@/libs/seo";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowUpFromBracket } from "@fortawesome/free-solid-svg-icons";
import { detectBPM } from "@/libs/bpm";

export default function BPMCalculator() {
  const showSidebar = useShowJoinSidebar();
  const [bpm, setBpm] = useState<number>(0);
  const [tapTimes, setTapTimes] = useState<number[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  // Precise value from an uploaded file (null after tapping); half/double time shown as alternatives.
  const [detected, setDetected] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const handleUpload = async (file?: File) => {
    if (!file) return;
    setAnalyzing(true);
    try {
      const buf = await file.arrayBuffer();
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx: AudioContext = new Ctx();
      const audio = await ctx.decodeAudioData(buf);
      ctx.close().catch(() => {});
      const channels = Array.from({ length: audio.numberOfChannels }, (_, c) => audio.getChannelData(c));
      const found = detectBPM(channels, audio.sampleRate);
      setUploadError(found ? null : "Couldn't find a steady beat in this file.");
      setDetected(found || null);
      setBpm(Math.round(found));
      setTapTimes([]);
    } catch {
      setUploadError("Couldn't read this audio file.");
      setDetected(null);
    } finally {
      setAnalyzing(false);
    }
  };

  // Calculate BPM from tap times
  const handleTap = useCallback(() => {
    const now = Date.now();
    setTapTimes(prev => {
      const newTaps = [...prev, now];
      // Only keep the last 8 taps for smoothing
      if (newTaps.length > 8) newTaps.shift();
      if (newTaps.length > 1) {
        const intervals = newTaps.slice(1).map((t, i) => t - newTaps[i]);
        const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        setBpm(Math.round(60000 / avgMs));
        setDetected(null);
      }
      return newTaps;
    });
  }, []);

  // Listen for keyboard and screen taps
  useEffect(() => {
    let touchStartTime: number | null = null;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Only count spacebar or any key
      if (e.code === "Space" || e.key === " " || e.key === "Spacebar" || e.key.length === 1) {
        if (e.code === "Space" || e.key === " " || e.key === "Spacebar") {
          e.preventDefault(); // Prevent page scroll on spacebar
        }
        handleTap();
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      e.preventDefault(); // Prevent default touch behaviors
      touchStartTime = Date.now();
      handleTap();
    };

    const handleTouchEnd = (e: TouchEvent) => {
      e.preventDefault(); // Prevent ghost clicks
      touchStartTime = null;
    };

    const handleMouseDown = (e: MouseEvent) => {
      // Only handle mouse events if it's not a touch device
      if (!('ontouchstart' in window)) {
        handleTap();
      }
    };

    // Add event listeners with proper options
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("touchstart", handleTouchStart, { passive: false });
    window.addEventListener("touchend", handleTouchEnd, { passive: false });
    window.addEventListener("mousedown", handleMouseDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("mousedown", handleMouseDown);
    };
  }, [handleTap]);

  // Reset BPM and tap times
  const resetBPM = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation(); // Prevent the reset button from triggering a tap
    setBpm(0);
    setTapTimes([]);
    setDetected(null);
    setUploadError(null);
  };

  return (
    <>  
      <Suspense>
        <Header />
      </Suspense>
      <div
        id="bpm-bg"
        style={{
          display: "flex",
          flexDirection: "column",
          minHeight: "80vh",
          width: "100%",
          textAlign: "center",
          touchAction: "manipulation" // Improve touch responsiveness
        }}
      >
        {/* Left: Calculator */}
        <div
          style={{
            background: "#f9fafb",
            touchAction: "manipulation" // Prevent zoom and other touch gestures
          }}
          className={toolPaneClass(showSidebar, "p-8")}
        >
            <h1 className="text-3xl font-bold mb-4" style={{color: "#181b20"}}>Tap Tempo - BPM Calculator</h1>
            <p style={{color: "#181b20"}}>
            Tap or click anywhere or any key for the BPM.
            </p>
        
          <h1
            className="font-bold mb-4"
            style={{
              fontSize: "clamp(8rem, 12vw, 14rem)", // Responsive font size
              lineHeight: 1,
              margin: "0.5em 0",
              color: "#181b20",
              userSelect: "none" // Prevent text selection on taps
            }}
          >
            {bpm}
          </h1>
          {detected !== null && (
            <p style={{ color: "#181b20", marginTop: "-0.5rem", marginBottom: "1rem", fontSize: "0.95rem" }}>
              Detected {detected.toFixed(1)} BPM
              {[detected / 2, detected * 2].filter((v) => v >= 60 && v <= 200).length > 0 && (
                <> · could also be {[detected / 2, detected * 2].filter((v) => v >= 60 && v <= 200).map((v) => Math.round(v)).join(" or ")} (half/double time)</>
              )}
            </p>
          )}
            <button
            className="btn btn-primary w-1/2 m-auto"
            style={{
                padding: "0.75rem 2rem",
                fontSize: "1.1rem",
                borderRadius: "8px",
                background: "#2563eb",
                color: "#fff",
                border: "none",
                cursor: "pointer",
                touchAction: "manipulation" // Prevent double-tap zoom
            }}
            onClick={resetBPM}
            onTouchStart={(e) => e.stopPropagation()} // Prevent tap counting when touching reset button
            >
            Reset BPM
            </button>

            <div style={{ marginTop: "1.25rem" }}>
              <button
                className="btn"
                style={{ padding: "0.6rem 1.5rem", fontSize: "1rem", borderRadius: 8, background: "#181b20", color: "#fff", border: "none", cursor: "pointer" }}
                disabled={analyzing}
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onClick={(e) => { e.stopPropagation(); fileRef.current?.click(); }}
              >
                {analyzing ? "Analyzing…" : <><FontAwesomeIcon icon={faArrowUpFromBracket} className="mr-2" /> Upload a song to detect BPM</>}
              </button>
              <input ref={fileRef} type="file" accept="audio/*" style={{ display: "none" }} onChange={(e) => handleUpload(e.target.files?.[0])} />
              {uploadError && <p style={{ color: "#b91c1c", fontSize: "0.85rem", marginTop: "0.5rem" }}>{uploadError}</p>}
              <p style={{ color: "#181b20", fontSize: "0.8rem", marginTop: "0.5rem", opacity: 0.7 }}>Estimate — works best on beat-driven tracks.</p>
            </div>
        </div>
        <ToolJoinSidebar show={showSidebar} />
      </div>
      <style>{`
        #bpm-bg {
          background: #638bcf !important;
        }
        
        @media (min-width: 640px) {
          #bpm-bg {
            flex-direction: row !important;
          }
        }

        /* Prevent text selection and improve touch responsiveness */
        * {
          -webkit-touch-callout: none;
          -webkit-user-select: none;
          -khtml-user-select: none;
          -moz-user-select: none;
          -ms-user-select: none;
          user-select: none;
        }
      `}</style>
      <ToolSeo slug="BPM-Calculator" />
      <Footer />
    </>
  );
}