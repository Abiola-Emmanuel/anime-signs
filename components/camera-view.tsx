"use client";

import { useEffect, useRef, useState } from "react";
import { cameraProblem, closeCamera, openCamera, type CameraProblem } from "@/lib/camera";
import { drawHands } from "@/lib/draw-hands";
import { createHandTracker, type HandTracker } from "@/lib/hand-tracker";
import { createHandFollower, type Hand } from "@/lib/hands";
import { MOVES } from "@/lib/moves/catalogue";
import { hintFor } from "@/lib/moves/hint";
import type { Move, Scene } from "@/lib/moves/move";
import { MoveControls, type Progress } from "./move-controls";
import { Slant } from "./slant";
import { SquareButton } from "./square-button";

/** A hint must be wanted this long before it shows, so short tracking dropouts don't make it blink. */
const HINT_DELAY_MS = 600;

const START: Progress = { step: 0, blasting: false, hint: null };

/** Canvas pixels per camera pixel. The camera picture is small, so draw the effects sharper than it. */
const CANVAS_SCALE = 1.5;

type Problem = CameraProblem | "model-failed";
type Status = "opening-camera" | "loading-model" | "running" | Problem;

const PROBLEMS: Record<Problem, string> = {
  blocked: "Camera access is blocked. Allow the camera for this site in your browser settings, then try again.",
  "no-camera": "No camera found. Connect a camera, then try again.",
  insecure: "The camera only works on a secure page. Open this site with https://.",
  "camera-failed": "The camera could not start. Close other apps that are using it, then try again.",
  "model-failed": "Hand tracking failed to load. Check your connection, then try again.",
};

export function CameraView({ onRetry, onClose }: { onRetry: () => void; onClose: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const debugRef = useRef<HTMLParagraphElement>(null);
  // Latest tracking result.
  const handsRef = useRef<Hand[]>([]);
  // The running move. Only the selected one exists, so switching always starts clean.
  const moveRef = useRef<Move>(null);
  const [status, setStatus] = useState<Status>("opening-camera");
  const [selected, setSelected] = useState(0);
  // Changes a few times per move, not per frame.
  const [progress, setProgress] = useState(START);

  const selectedRef = useRef(selected);
  useEffect(() => {
    selectedRef.current = selected;
    moveRef.current = MOVES[selected].create();
  }, [selected]);

  useEffect(() => {
    const stage = stageRef.current!;
    const video = videoRef.current!;
    const canvas = canvasRef.current!;
    const debug = debugRef.current!;
    let stopped = false;
    let stream: MediaStream | undefined;
    let tracker: HandTracker | undefined;
    let frameId = 0;
    const listeners = new AbortController();

    function stop() {
      stopped = true;
      cancelAnimationFrame(frameId);
      listeners.abort();
      if (stream) closeCamera(stream);
      tracker?.close();
      stream = tracker = undefined;
      video.srcObject = null;
      handsRef.current = [];
    }

    function fail(problem: Problem, error: unknown) {
      if (stopped) return;
      console.error(error);
      stop();
      setStatus(problem);
    }

    function run(handTracker: HandTracker) {
      const followHands = createHandFollower();
      const ctx = canvas.getContext("2d")!;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      let showDebug = true;
      let wantedHint: string | null = null;
      let hintSince = 0;
      let trackedFrames = 0;
      let drawnFrames = 0;
      let countedFrom = performance.now();

      window.addEventListener(
        "keydown",
        (event) => {
          if (event.key.toLowerCase() !== "d" || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
          showDebug = !showDebug;
          debug.style.visibility = showDebug ? "visible" : "hidden";
        },
        { signal: listeners.signal },
      );

      // Loop 1: tracking, as fast as the worker can go, but only on new camera frames.
      let tracking = false;
      let lastVideoTime = -1;
      async function track() {
        if (stopped || tracking) return;
        if (video.readyState < video.HAVE_CURRENT_DATA || video.currentTime === lastVideoTime) return;
        tracking = true;
        lastVideoTime = video.currentTime;
        try {
          const landmarks = await handTracker.detect(video);
          if (stopped) return;
          const now = performance.now();
          handsRef.current = followHands(landmarks, video.videoWidth / video.videoHeight, now);
          trackedFrames++;

          const move = moveRef.current!;
          move.update(handsRef.current, now);
          const { step, state } = move;
          const hint = step === 0 ? hintFor(MOVES[selectedRef.current].hands, handsRef.current) : null;
          if (hint !== wantedHint) {
            wantedHint = hint;
            hintSince = now;
          }
          const next: Progress = {
            step,
            blasting: state === "blast",
            hint: now - hintSince >= HINT_DELAY_MS ? hint : null,
          };
          setProgress((old) =>
            old.step === next.step && old.blasting === next.blasting && old.hint === next.hint ? old : next,
          );
        } catch (error) {
          return fail("model-failed", error);
        } finally {
          tracking = false;
        }
        // A newer frame may already be waiting.
        track();
      }

      // Loop 2: effects, once per screen refresh.
      let lastDraw = performance.now();
      function draw() {
        frameId = requestAnimationFrame(draw);
        track();

        // The size changes when a phone is rotated.
        const width = video.videoWidth * CANVAS_SCALE;
        const height = video.videoHeight * CANVAS_SCALE;
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        // Screen space, see hands.ts: x = 0 in the middle, height = 1.
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, width, height);
        ctx.setTransform(height, 0, 0, height, width / 2, 0);

        const now = performance.now();
        const scene: Scene = {
          ctx,
          now,
          dt: Math.min(now - lastDraw, 100),
          width: width / height,
          reduceMotion: reducedMotion.matches,
          shake: 0,
        };
        lastDraw = now;
        const move = moveRef.current!;
        move.draw(scene);
        if (showDebug) drawHands(ctx, handsRef.current);

        const x = Math.sin(now / 19) * scene.shake * 14;
        const y = Math.cos(now / 15) * scene.shake * 14;
        // The slight zoom hides the edges while shaking.
        stage.style.transform = scene.shake ? `translate(${x}px, ${y}px) scale(${1 + scene.shake * 0.05})` : "";

        drawnFrames++;
        const counted = now - countedFrom;
        if (counted >= 500) {
          const fps = (frames: number) => Math.round((frames * 1000) / counted);
          debug.textContent = `tracking ${fps(trackedFrames)} FPS · effects ${fps(drawnFrames)} FPS · ${handTracker.delegate} · hands ${handsRef.current.length} · ${move.state}`;
          trackedFrames = drawnFrames = 0;
          countedFrom = now;
        }
      }
      draw();
    }

    async function start() {
      try {
        const opened = await openCamera();
        // Unmounted while the permission prompt was open.
        if (stopped) return closeCamera(opened);
        stream = opened;
        video.srcObject = opened;
        await video.play();
      } catch (error) {
        return fail(cameraProblem(error), error);
      }
      if (stopped) return;

      setStatus("loading-model");
      try {
        const loaded = await createHandTracker();
        if (stopped) return loaded.close();
        tracker = loaded;
      } catch (error) {
        return fail("model-failed", error);
      }
      setStatus("running");
      run(tracker);
    }

    start();
    return stop;
  }, []);

  const problem = status in PROBLEMS ? PROBLEMS[status as Problem] : null;

  // The controls make way for the blast. Failing during one must still bring the close button back.
  const fade = `transition-opacity duration-300 ${progress.blasting && status === "running" ? "pointer-events-none opacity-0 **:pointer-events-none" : ""}`;

  return (
    <main className="fixed inset-0 overflow-hidden bg-black">
      <div ref={stageRef} className="absolute inset-0">
        {/* Both must cover the screen the same way, or the drawing drifts off the hands.
            Only the video is flipped: hand positions are already mirrored (see hands.ts). */}
        <video ref={videoRef} playsInline muted className="absolute inset-0 size-full -scale-x-100 object-cover" />
        <canvas ref={canvasRef} className="absolute inset-0 size-full object-cover" />
      </div>

      <p
        ref={debugRef}
        hidden={status !== "running"}
        // Between the two buttons, so the move name has the space below them.
        className="absolute top-safe inset-x-18 mx-auto w-fit bg-black px-2 py-0.5 font-mono text-[11px] leading-4"
      />

      {status === "running" && (
        <MoveControls selected={selected} onSelect={setSelected} progress={progress} className={fade} />
      )}

      {status === "opening-camera" && <Message>Waiting for the camera. Allow access if asked.</Message>}
      {status === "loading-model" && <Message>Loading hand tracking…</Message>}
      {problem && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-white p-6 text-center text-black">
          <p role="alert" className="max-w-sm text-lg">
            {problem}
          </p>
          <button
            onClick={onRetry}
            className="h-14 -skew-x-6 bg-black px-8 font-display text-lg text-white outline-offset-4 focus-visible:outline-4 focus-visible:outline-black"
          >
            Try again
          </button>
        </div>
      )}

      <SquareButton aria-label="Close camera" onClick={onClose} className={`left-safe ${fade}`}>
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={4} aria-hidden>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </SquareButton>
    </main>
  );
}

function Message({ children }: { children: string }) {
  return (
    <p role="status" className="absolute bottom-10 left-0 -rotate-2 text-[min(4vw,1.125rem)] font-black">
      <Slant className="py-1">{children}</Slant>
    </p>
  );
}
