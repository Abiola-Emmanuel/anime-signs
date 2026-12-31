export type CameraProblem = "blocked" | "no-camera" | "insecure" | "camera-failed";

export function openCamera(): Promise<MediaStream> {
  // mediaDevices is missing on plain http (anything except localhost).
  if (!navigator.mediaDevices) {
    return Promise.reject(new DOMException("Camera needs HTTPS", "InsecureContext"));
  }
  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
  });
}

export function closeCamera(stream: MediaStream) {
  stream.getTracks().forEach((track) => track.stop());
}

export function cameraProblem(error: unknown): CameraProblem {
  switch ((error as Error | undefined)?.name) {
    case "NotAllowedError":
      return "blocked";
    case "NotFoundError":
      return "no-camera";
    case "InsecureContext":
      return "insecure";
    default:
      return "camera-failed";
  }
}
