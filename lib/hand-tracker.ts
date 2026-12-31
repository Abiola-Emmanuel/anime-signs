import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
import type { WorkerReply } from "./hand-tracker.worker";

export interface HandTracker {
  delegate: "GPU" | "CPU";
  /** Call again only after the previous call has finished. */
  detect(video: HTMLVideoElement): Promise<NormalizedLandmark[][]>;
  close(): void;
}

/** Detection takes tens of milliseconds, so it runs in a worker to keep the effects smooth. */
export async function createHandTracker(): Promise<HandTracker> {
  const worker = new Worker(new URL("./hand-tracker.worker.ts", import.meta.url), { type: "module" });

  // The worker answers every request exactly once, and only one is ever open.
  const nextReply = () =>
    new Promise<WorkerReply>((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<WorkerReply>) =>
        "error" in data ? reject(new Error(data.error)) : resolve(data);
      worker.onerror = (event) => reject(new Error(event.message || "Hand tracking worker failed"));
    });

  try {
    const ready = (await nextReply()) as { delegate: "GPU" | "CPU" };
    return {
      delegate: ready.delegate,
      async detect(video) {
        const frame = await createImageBitmap(video);
        const reply = nextReply();
        worker.postMessage(frame, [frame]);
        return ((await reply) as { landmarks: NormalizedLandmark[][] }).landmarks;
      },
      close: () => worker.terminate(),
    };
  } catch (error) {
    worker.terminate();
    throw error;
  }
}
