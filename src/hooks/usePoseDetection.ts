import { useEffect, useRef, useState } from "react";
import { PoseLandmarker, FilesetResolver, type PoseLandmarkerResult } from "@mediapipe/tasks-vision";

export interface PoseLandmark {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  z: number;
  visibility?: number;
}

export interface PoseData {
  landmarks: PoseLandmark[];
  /** Computed chest center (midpoint of shoulders, lowered toward sternum). Normalized 0..1. */
  chest: { x: number; y: number; visibility: number } | null;
  /** Stabilized chest anchor for UI overlays; smoother than raw chest coordinates. */
  chestStable: { x: number; y: number; visibility: number } | null;
  /** Approximate torso width in normalized units (shoulder-to-shoulder distance). */
  torsoWidth: number;
  timestamp: number;
}

interface Options {
  /** When false, the worker is loaded but not actively scanning. */
  enabled?: boolean;
}

type TrackingQuality = "searching" | "poor" | "fair" | "good";

let cachedLandmarker: PoseLandmarker | null = null;
let loadingPromise: Promise<PoseLandmarker> | null = null;

const loadLandmarker = async (): Promise<PoseLandmarker> => {
  if (cachedLandmarker) return cachedLandmarker;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );
    const lm = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
        delegate: "GPU",
      },
      runningMode: "VIDEO",
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    cachedLandmarker = lm;
    return lm;
  })();

  return loadingPromise;
};

/**
 * Hook that runs MediaPipe Pose Landmarker on a <video> element each animation frame.
 * Returns the latest pose data and a loading/ready state.
 */
export const usePoseDetection = (
  videoRef: React.RefObject<HTMLVideoElement>,
  { enabled = true }: Options = {}
) => {
  const [pose, setPose] = useState<PoseData | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [fps, setFps] = useState<number>(0);
  const [trackingQuality, setTrackingQuality] = useState<TrackingQuality>("searching");
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(-1);
  const fpsWindowStartRef = useRef<number>(0);
  const frameCounterRef = useRef<number>(0);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const chestStableRef = useRef<{ x: number; y: number } | null>(null);
  const lastPoseUpdateTsRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setStatus("loading");

    loadLandmarker()
      .then((lm) => {
        if (cancelled) return;
        landmarkerRef.current = lm;
        setStatus("ready");
        loop();
      })
      .catch((err) => {
        console.error("Pose landmarker failed to load", err);
        if (!cancelled) {
          setStatus("error");
          setErrorMsg(err?.message || "Failed to load pose model");
        }
      });

    const loop = () => {
      const video = videoRef.current;
      const lm = landmarkerRef.current;
      const ts = performance.now();

      if (!video || !lm || video.readyState < 2 || video.videoWidth === 0) {
        if (lastPoseUpdateTsRef.current && ts - lastPoseUpdateTsRef.current > 450) {
          setTrackingQuality("searching");
          chestStableRef.current = null;
          setPose((p) => (p ? { ...p, chest: null, chestStable: null, timestamp: ts } : null));
          lastPoseUpdateTsRef.current = 0;
        }
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      // mediapipe requires monotonically increasing timestamps
      if (ts <= lastTsRef.current) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }
      lastTsRef.current = ts;

      try {
        const result: PoseLandmarkerResult = lm.detectForVideo(video, ts);
        const landmarks = result.landmarks?.[0];
        if (landmarks && landmarks.length >= 25) {
          // 11 = left shoulder, 12 = right shoulder, 23 = left hip, 24 = right hip
          const ls = landmarks[11];
          const rs = landmarks[12];
          const lh = landmarks[23];
          const rh = landmarks[24];

          const shoulderMidX = (ls.x + rs.x) / 2;
          const shoulderMidY = (ls.y + rs.y) / 2;
          const hipMidY = (lh.y + rh.y) / 2;
          // chest is roughly 35% of the way from shoulders down to hips (sternum / lower chest)
          const chestY = shoulderMidY + (hipMidY - shoulderMidY) * 0.35;
          const visibility = Math.min(
            ls.visibility ?? 0,
            rs.visibility ?? 0
          );
          const torsoWidth = Math.abs(ls.x - rs.x);

          // Keep UI target smooth while still following quick body movement.
          const rawChest = { x: shoulderMidX, y: chestY };
          const prev = chestStableRef.current;
          let stableX = rawChest.x;
          let stableY = rawChest.y;
          if (prev) {
            const dx = rawChest.x - prev.x;
            const dy = rawChest.y - prev.y;
            const dist = Math.hypot(dx, dy);
            const baseAlpha = 0.18;
            const motionBoost = Math.min(0.45, dist * 2.8);
            const confidenceScale = visibility > 0.55 ? 1 : 0.65;
            const alpha = Math.min(0.8, (baseAlpha + motionBoost) * confidenceScale);

            const nextX = prev.x + dx * alpha;
            const nextY = prev.y + dy * alpha;
            const maxStep = 0.08;
            stableX = prev.x + Math.max(-maxStep, Math.min(maxStep, nextX - prev.x));
            stableY = prev.y + Math.max(-maxStep, Math.min(maxStep, nextY - prev.y));
          }
          chestStableRef.current = { x: stableX, y: stableY };

          let quality: TrackingQuality = "poor";
          if (visibility > 0.78 && torsoWidth > 0.1) quality = "good";
          else if (visibility > 0.56 && torsoWidth > 0.08) quality = "fair";
          setTrackingQuality(quality);

          setPose({
            landmarks: landmarks as PoseLandmark[],
            chest: { x: shoulderMidX, y: chestY, visibility },
            chestStable: { x: stableX, y: stableY, visibility },
            torsoWidth,
            timestamp: ts,
          });
          lastPoseUpdateTsRef.current = ts;
        } else {
          setTrackingQuality("searching");
          chestStableRef.current = null;
          setPose((p) => (p ? { ...p, chest: null, chestStable: null, timestamp: ts } : null));
        }
      } catch (err) {
        // detection errors per-frame are non-fatal
        console.warn("Pose detect frame error", err);
        if (lastPoseUpdateTsRef.current && ts - lastPoseUpdateTsRef.current > 450) {
          setTrackingQuality("searching");
          chestStableRef.current = null;
          setPose((p) => (p ? { ...p, chest: null, chestStable: null, timestamp: ts } : null));
          lastPoseUpdateTsRef.current = 0;
        }
      }

      if (fpsWindowStartRef.current === 0) fpsWindowStartRef.current = ts;
      frameCounterRef.current += 1;
      const elapsed = ts - fpsWindowStartRef.current;
      if (elapsed >= 500) {
        setFps(Math.round((frameCounterRef.current * 1000) / elapsed));
        fpsWindowStartRef.current = ts;
        frameCounterRef.current = 0;
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      fpsWindowStartRef.current = 0;
      frameCounterRef.current = 0;
      chestStableRef.current = null;
      lastPoseUpdateTsRef.current = 0;
      lastTsRef.current = -1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  return { pose, status, errorMsg, fps, trackingQuality };
};
