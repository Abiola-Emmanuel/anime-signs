"use client";

import { useState } from "react";
import { accentStyle, MOVES } from "@/lib/moves/catalogue";
import { CameraView } from "./camera-view";
import { StartArt } from "./start-art";

export function StartScreen() {
  // 0 = not started. Each retry is a new key, which remounts the camera view from scratch.
  const [attempt, setAttempt] = useState(0);
  const start = () => setAttempt((n) => n + 1);

  if (attempt > 0) return <CameraView key={attempt} onRetry={start} onClose={() => setAttempt(0)} />;

  return (
    <main
      style={accentStyle(MOVES[0])}
      className="fixed inset-0 flex flex-col overflow-x-hidden overflow-y-auto bg-white pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-black"
    >
      <h1 className="w-fit origin-top-left -rotate-4 pt-4 pb-[.12em] pl-safe font-display text-[min(22vw,17svh)] leading-[.95]">
        Anime
        <br />
        Signs
      </h1>
      <p className="mt-2 px-4 pl-safe text-lg leading-snug">Make a hand sign and fire an anime move from your hands.</p>
      <StartArt />
      <div className="flex flex-col items-center px-6 pt-5 text-center">
        <button
          onClick={start}
          className="h-16 w-full max-w-96 -skew-x-6 bg-black font-display text-2xl text-white outline-offset-4 hover:bg-accent focus-visible:outline-4 focus-visible:outline-black"
        >
          Start camera
        </button>
        <p className="mt-3">Your video never leaves your device</p>
      </div>
    </main>
  );
}
