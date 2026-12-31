import { HandLandmarker, type NormalizedLandmark } from "@mediapipe/tasks-vision";

export type WorkerReply =
  | { delegate: "GPU" | "CPU" }
  | { landmarks: NormalizedLandmark[][] }
  | { error: string };

// Served from our own origin; the CSP in next.config.ts blocks everything else.
// Not the "module" files: Next.js bundles workers as classic scripts.
const wasm = {
  wasmLoaderPath: new URL("@mediapipe/tasks-vision/vision_wasm_internal.js", import.meta.url).href,
  wasmBinaryPath: new URL("@mediapipe/tasks-vision/vision_wasm_internal.wasm", import.meta.url).href,
};

async function create(delegate: "GPU" | "CPU") {
  const tracker = await HandLandmarker.createFromOptions(wasm, {
    baseOptions: { modelAssetPath: `${self.location.origin}/models/hand_landmarker.task`, delegate },
    runningMode: "VIDEO",
    numHands: 2,
  });
  // The first run is very slow (it compiles GPU code), so do it while "Loading" is showing.
  const blank = new OffscreenCanvas(640, 480);
  blank.getContext("2d")!.fillRect(0, 0, 640, 480);
  tracker.detectForVideo(blank.transferToImageBitmap(), performance.now());
  return tracker;
}

const reply = (message: WorkerReply) => self.postMessage(message);
const fail = (error: unknown) => reply({ error: String(error) });

async function load() {
  try {
    const tracker = await create("GPU");
    reply({ delegate: "GPU" });
    return tracker;
  } catch {
    // Some devices have no usable GPU.
    const tracker = await create("CPU");
    reply({ delegate: "CPU" });
    return tracker;
  }
}

const loading = load();
loading.catch(fail);

self.onmessage = async ({ data: frame }: MessageEvent<ImageBitmap>) => {
  try {
    const { landmarks } = (await loading).detectForVideo(frame, performance.now());
    reply({ landmarks });
  } catch (error) {
    fail(error);
  } finally {
    frame.close();
  }
};
