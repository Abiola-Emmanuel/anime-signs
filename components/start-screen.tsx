"use client";

import { useState } from "react";
import { CameraView } from "./camera-view";

export function StartScreen() {
  // 0 = not started. Each retry is a new key, which remounts the camera view from scratch.
  const [attempt, setAttempt] = useState(0);
  const start = () => setAttempt((n) => n + 1);

  if (attempt > 0) return <CameraView key={attempt} onRetry={start} />;

  return (
    <main className="fixed inset-0 flex items-center justify-center bg-black">
      <button onClick={start} className="rounded-full bg-white px-8 py-4 text-lg font-medium text-black">
        Start camera
      </button>
    </main>
  );
}
