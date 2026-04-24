import { useEffect, useRef, useState } from "react";
import type { PoseData } from "./usePoseDetection";

interface CompressionState {
  count: number;
  bpm: number; // exponential moving average of detected BPM
  tempoStatus: "idle" | "slow" | "good" | "fast";
  lastCompressionAt: number | null;
  /** Smoothed normalized chest Y, useful for visualizing motion. */
  smoothedY: number | null;
  depthScore: number;
  signalQuality: "searching" | "poor" | "fair" | "good";
}

interface Options {
  enabled: boolean;
  /** Minimum vertical displacement (normalized 0..1) to count as a real compression. */
  minAmplitude?: number;
  /** Minimum ms between compressions (debounce). 300ms = max 200 BPM. */
  minIntervalMs?: number;
  /** Maximum gap before BPM resets. */
  maxIntervalMs?: number;
  /** Target BPM range (American Heart Association: 100–120). */
  targetMin?: number;
  targetMax?: number;
}

/**
 * Tracks chest Y position over time, detects rhythmic peaks (downward presses),
 * and produces a real compression count + live BPM with tempo feedback.
 */
export const useCompressionTracker = (
  pose: PoseData | null,
  {
    enabled,
    minAmplitude = 0.012, // ~1.2% of frame height
    minIntervalMs = 300,
    maxIntervalMs = 2500,
    targetMin = 100,
    targetMax = 120,
  }: Options
) => {
  const [state, setState] = useState<CompressionState>({
    count: 0,
    bpm: 0,
    tempoStatus: "idle",
    lastCompressionAt: null,
    smoothedY: null,
    depthScore: 0,
    signalQuality: "searching",
  });

  // Refs so the detection loop never goes stale.
  const smoothedYRef = useRef<number | null>(null);
  const baselineRef = useRef<number | null>(null); // running min of smoothed Y (top of motion)
  const peakRef = useRef<number | null>(null); // running max of smoothed Y (bottom of compression)
  const directionRef = useRef<"down" | "up">("up");
  const lastCompressionAtRef = useRef<number | null>(null);
  const bpmRef = useRef<number>(0);
  const recentIntervalsRef = useRef<number[]>([]);

  // Reset when toggled off
  useEffect(() => {
    if (!enabled) {
      smoothedYRef.current = null;
      baselineRef.current = null;
      peakRef.current = null;
      directionRef.current = "up";
      lastCompressionAtRef.current = null;
      bpmRef.current = 0;
      recentIntervalsRef.current = [];
      setState({
        count: 0,
        bpm: 0,
        tempoStatus: "idle",
        lastCompressionAt: null,
        smoothedY: null,
        depthScore: 0,
        signalQuality: "searching",
      });
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !pose?.chest || (pose.chest.visibility ?? 0) < 0.4) {
      setState((s) =>
        s.signalQuality === "searching" ? s : { ...s, signalQuality: "searching", tempoStatus: s.bpm > 0 ? s.tempoStatus : "idle" }
      );
      return;
    }

    const y = pose.chest.y; // 0 (top of frame) → 1 (bottom)
    const visibility = pose.chest.visibility ?? 0;

    // Smooth the signal heavily (low-pass) to suppress jitter.
    const alpha = 0.35;
    const smoothed =
      smoothedYRef.current === null ? y : smoothedYRef.current * (1 - alpha) + y * alpha;
    smoothedYRef.current = smoothed;

    // Track running extremes within an adaptive window.
    if (baselineRef.current === null) baselineRef.current = smoothed;
    if (peakRef.current === null) peakRef.current = smoothed;

    // Slowly drift extremes back toward the current value so motion adapts to position changes.
    const drift = 0.005;
    baselineRef.current = Math.min(smoothed, baselineRef.current + drift);
    peakRef.current = Math.max(smoothed, peakRef.current - drift);

    const amplitude = peakRef.current - baselineRef.current;
    const adaptiveMinAmplitude = Math.min(0.03, Math.max(minAmplitude, pose.torsoWidth * 0.03));
    const now = pose.timestamp;

    const amplitudeRatio = Math.min(1, amplitude / (adaptiveMinAmplitude * 1.7));
    const qualityScore = visibility * 0.65 + amplitudeRatio * 0.35;
    const signalQuality: CompressionState["signalQuality"] =
      qualityScore > 0.78 ? "good" : qualityScore > 0.58 ? "fair" : "poor";
    const depthScore = Math.max(0, Math.min(100, Math.round((amplitude / (adaptiveMinAmplitude * 1.6)) * 100)));

    // Going down: chest Y is increasing toward peak.
    // Going up: chest Y is decreasing toward baseline.
    // We count one compression on each down→up reversal AT the peak.
    if (directionRef.current === "down") {
      // detect reversal: smoothed pulls back from the peak by a fraction of amplitude
      if (smoothed < peakRef.current - amplitude * 0.4 && amplitude > adaptiveMinAmplitude) {
        const last = lastCompressionAtRef.current;
        if (!last || now - last > minIntervalMs) {
          // Count!
          const interval = last ? now - last : 0;
          if (interval > 0 && interval < maxIntervalMs) {
            recentIntervalsRef.current.push(interval);
            if (recentIntervalsRef.current.length > 8) recentIntervalsRef.current.shift();
          }

          const sorted = [...recentIntervalsRef.current].sort((a, b) => a - b);
          const medianInterval =
            sorted.length === 0
              ? 0
              : sorted.length % 2 === 1
                ? sorted[(sorted.length - 1) / 2]
                : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
          const instantBpm = medianInterval > 0 ? 60000 / medianInterval : 0;

          // EMA over BPM from robust median interval.
          const newBpm = bpmRef.current === 0 ? instantBpm : bpmRef.current * 0.72 + instantBpm * 0.28;
          bpmRef.current = newBpm;
          lastCompressionAtRef.current = now;

          let tempoStatus: CompressionState["tempoStatus"] = "idle";
          if (newBpm > 0) {
            if (newBpm < targetMin - 5) tempoStatus = "slow";
            else if (newBpm > targetMax + 5) tempoStatus = "fast";
            else tempoStatus = "good";
          }

          setState((s) => ({
            count: s.count + 1,
            bpm: newBpm,
            tempoStatus,
            lastCompressionAt: now,
            smoothedY: smoothed,
            depthScore,
            signalQuality,
          }));
          // reset peak so next compression has to push down again
          peakRef.current = smoothed;
          directionRef.current = "up";
          return;
        }
      }
    } else {
      // going up — wait until chest pushes down again past baseline + amplitude*0.6
      if (smoothed > baselineRef.current + amplitude * 0.5 && amplitude > adaptiveMinAmplitude) {
        directionRef.current = "down";
      }
    }

    // BPM decay if we haven't seen a compression in a while
    if (lastCompressionAtRef.current && now - lastCompressionAtRef.current > maxIntervalMs) {
      if (bpmRef.current !== 0) {
        bpmRef.current = 0;
        setState((s) => ({
          ...s,
          bpm: 0,
          tempoStatus: "idle",
          smoothedY: smoothed,
          signalQuality,
          depthScore,
        }));
      } else {
        setState((s) =>
          s.smoothedY === smoothed && s.signalQuality === signalQuality && s.depthScore === depthScore
            ? s
            : { ...s, smoothedY: smoothed, signalQuality, depthScore }
        );
      }
    } else {
      setState((s) =>
        s.smoothedY === smoothed && s.signalQuality === signalQuality && s.depthScore === depthScore
          ? s
          : { ...s, smoothedY: smoothed, signalQuality, depthScore }
      );
    }
  }, [pose, enabled, minAmplitude, minIntervalMs, maxIntervalMs, targetMin, targetMax]);

  const reset = () => {
    smoothedYRef.current = null;
    baselineRef.current = null;
    peakRef.current = null;
    directionRef.current = "up";
    lastCompressionAtRef.current = null;
    bpmRef.current = 0;
    recentIntervalsRef.current = [];
    setState({
      count: 0,
      bpm: 0,
      tempoStatus: "idle",
      lastCompressionAt: null,
      smoothedY: null,
      depthScore: 0,
      signalQuality: "searching",
    });
  };

  return { ...state, reset };
};
