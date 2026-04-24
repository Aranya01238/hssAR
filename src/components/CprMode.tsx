import { useEffect, useRef, useState } from "react";
import { EmergencyShell } from "./EmergencyShell";
import { CameraFeed } from "./CameraFeed";
import { Button } from "@/components/ui/button";
import {
  Heart,
  Pause,
  Play,
  RotateCcw,
  Activity,
  Volume2,
  VolumeX,
  Loader2,
  Eye,
  EyeOff,
  Radio,
  Timer,
  Gauge,
} from "lucide-react";
import { usePoseDetection } from "@/hooks/usePoseDetection";
import { useCompressionTracker } from "@/hooks/useCompressionTracker";

const TARGET_BPM = 110;
const TARGET_MIN = 100;
const TARGET_MAX = 120;
const METRONOME_INTERVAL = 60000 / TARGET_BPM;

export const CprMode = ({ onBack }: { onBack: () => void }) => {
  const [running, setRunning] = useState(false);
  const [muted, setMuted] = useState(false);
  const [metronomePulse, setMetronomePulse] = useState(false);
  const [detectionPulse, setDetectionPulse] = useState(false);
  const [streamLive, setStreamLive] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [clockMs, setClockMs] = useState(() => performance.now());
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<number | null>(null);

  // Pose + compression detection
  const {
    pose,
    status: poseStatus,
    fps,
    trackingQuality,
  } = usePoseDetection(videoRef, { enabled: streamLive });
  const {
    count,
    bpm,
    tempoStatus,
    lastCompressionAt,
    depthScore,
    signalQuality,
    reset: resetTracker,
  } = useCompressionTracker(pose, {
    enabled: running && streamLive,
    targetMin: TARGET_MIN,
    targetMax: TARGET_MAX,
  });

  useEffect(() => {
    const timer = window.setInterval(() => setClockMs(performance.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  const beep = (highPitch = false) => {
    if (muted) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (
          window.AudioContext || (window as any).webkitAudioContext
        )();
      }
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = highPitch ? 1320 : 880;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch {}
  };

  // Metronome (target rhythm guide)
  useEffect(() => {
    if (running) {
      intervalRef.current = window.setInterval(() => {
        setMetronomePulse(true);
        beep(false);
        setTimeout(() => setMetronomePulse(false), 120);
      }, METRONOME_INTERVAL);
    }
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, muted]);

  // High-pitch beep + haptic on each REAL detected compression
  useEffect(() => {
    if (!lastCompressionAt) return;
    setDetectionPulse(true);
    beep(true);
    if ("vibrate" in navigator) navigator.vibrate(60);
    const t = setTimeout(() => setDetectionPulse(false), 180);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastCompressionAt]);

  const reset = () => {
    setRunning(false);
    resetTracker();
  };

  const cycleProgress = (count % 30) / 30;
  const chest = pose?.chest;
  const chestTarget = pose?.chestStable ?? chest;
  const chestHasConfidence = !!chest && (chest.visibility ?? 0) > 0.4;
  const poseLatencyMs = pose
    ? Math.max(0, Math.round(clockMs - pose.timestamp))
    : 0;
  const chestVisible = chestHasConfidence && poseLatencyMs < 500;
  const lockConfidence = chestVisible
    ? Math.round((chest?.visibility ?? 0) * 100)
    : 0;
  const connected =
    streamLive && poseStatus === "ready" && chestVisible && poseLatencyMs < 450;

  const tempoCopy = {
    idle: {
      label: running && streamLive ? "Waiting..." : "Press start",
      className: "text-muted-foreground",
    },
    slow: { label: "Push faster", className: "text-warning" },
    good: { label: "On pace", className: "text-accent" },
    fast: { label: "Slow down", className: "text-warning" },
  }[tempoStatus];

  const bpmClassName =
    bpm > 0
      ? tempoStatus === "good"
        ? "text-accent"
        : "text-warning"
      : "text-muted-foreground";
  const bpmMarkerClassName =
    tempoStatus === "good" ? "bg-accent" : "bg-warning";

  const signalTone =
    signalQuality === "good"
      ? "text-accent"
      : signalQuality === "fair"
        ? "text-warning"
        : signalQuality === "poor"
          ? "text-warning"
          : "text-muted-foreground";

  const trackingTone =
    trackingQuality === "good"
      ? "text-accent"
      : trackingQuality === "fair"
        ? "text-warning"
        : trackingQuality === "poor"
          ? "text-warning"
          : "text-muted-foreground";

  return (
    <EmergencyShell
      title="CPR Guidance"
      subtitle="Cardiac Arrest Protocol"
      onBack={onBack}
    >
      <div className="space-y-5">
        {/* AR camera with live pose detection */}
        <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-card border border-border scanlines">
          <CameraFeed
            videoRef={videoRef}
            onStreamChange={setStreamLive}
            overlay={
              <>
                {/* Skeleton overlay (shoulders, hips, torso) */}
                {showSkeleton && pose?.landmarks && (
                  <Skeleton landmarks={pose.landmarks} />
                )}

                {/* Chest target — locks onto detected chest position, otherwise shows centered hint */}
                {chestVisible ? (
                  <ChestTarget
                    x={(chestTarget?.x ?? chest?.x ?? 0.5) * 100}
                    y={(chestTarget?.y ?? chest?.y ?? 0.5) * 100}
                    pulse={detectionPulse}
                    metronomePulse={metronomePulse}
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="px-4 py-2 rounded-full bg-background/80 backdrop-blur border border-warning/40 text-xs font-mono uppercase tracking-widest text-warning">
                      {poseStatus === "loading"
                        ? "Loading AI…"
                        : "Show patient's torso to camera"}
                    </div>
                  </div>
                )}

                {/* Scan line */}
                <div className="absolute inset-x-0 h-1 bg-gradient-to-b from-transparent via-secondary to-transparent animate-scan pointer-events-none" />

                {/* Corner brackets */}
                {[
                  "top-3 left-3 border-l-2 border-t-2",
                  "top-3 right-3 border-r-2 border-t-2",
                  "bottom-3 left-3 border-l-2 border-b-2",
                  "bottom-3 right-3 border-r-2 border-b-2",
                ].map((pos) => (
                  <div
                    key={pos}
                    className={`absolute w-6 h-6 ${pos} border-secondary pointer-events-none`}
                  />
                ))}

                {/* Status pill */}
                <div className="absolute top-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-background/80 backdrop-blur border border-secondary/40 text-[10px] font-mono uppercase tracking-widest text-secondary flex items-center gap-2 pointer-events-none">
                  {poseStatus === "loading" ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" /> Loading Pose
                      AI
                    </>
                  ) : chestVisible ? (
                    <>
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-accent" : "bg-warning"} animate-blink`}
                      />
                      Chest Lock {lockConfidence}%
                    </>
                  ) : (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-warning animate-blink" />
                      Searching for body
                    </>
                  )}
                </div>

                {/* Telemetry footer */}
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-[10px] font-mono pointer-events-none">
                  <span className="text-secondary px-2 py-1 rounded bg-background/70 backdrop-blur">
                    DEPTH 5–6 cm
                  </span>
                  <span
                    className={`px-2 py-1 rounded bg-background/70 backdrop-blur ${tempoCopy.className}`}
                  >
                    {bpm > 0
                      ? `${Math.round(bpm)} BPM`
                      : `TARGET ${TARGET_BPM}`}
                  </span>
                </div>

                {/* Skeleton toggle */}
                <button
                  onClick={() => setShowSkeleton((s) => !s)}
                  className="absolute top-3 left-3 w-9 h-9 rounded-full bg-background/70 backdrop-blur border border-border flex items-center justify-center text-foreground hover:bg-background z-10"
                  aria-label="Toggle skeleton"
                >
                  {showSkeleton ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                </button>
              </>
            }
          />
        </div>

        {/* Counter card */}
        <div className="rounded-3xl bg-card border border-border p-6 relative overflow-hidden">
          <div className="absolute -inset-32 gradient-emergency opacity-10 blur-3xl pointer-events-none" />

          <div className="relative grid md:grid-cols-4 grid-cols-2 gap-2 mb-4">
            <div className="rounded-xl border border-border bg-background/40 px-3 py-2 text-left">
              <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground flex items-center gap-1">
                <Radio className="w-3 h-3" /> stream
              </div>
              <div
                className={`text-xs font-semibold ${connected ? "text-accent" : "text-warning"}`}
              >
                {connected ? "Connected" : "Reconnecting"}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-background/40 px-3 py-2 text-left">
              <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground flex items-center gap-1">
                <Timer className="w-3 h-3" /> latency
              </div>
              <div
                className={`text-xs font-semibold ${poseLatencyMs < 250 ? "text-accent" : "text-warning"}`}
              >
                {poseLatencyMs} ms
              </div>
            </div>
            <div className="rounded-xl border border-border bg-background/40 px-3 py-2 text-left">
              <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                pose fps
              </div>
              <div
                className={`text-xs font-semibold ${fps >= 18 ? "text-accent" : "text-warning"}`}
              >
                {fps || "--"}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-background/40 px-3 py-2 text-left">
              <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground flex items-center gap-1">
                <Gauge className="w-3 h-3" /> quality
              </div>
              <div className={`text-xs font-semibold ${trackingTone}`}>
                {trackingQuality}
              </div>
            </div>
          </div>

          <div className="relative grid grid-cols-3 gap-4 items-center">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                Detected
              </div>
              <div className="font-mono text-5xl font-bold tabular-nums text-foreground">
                {count.toString().padStart(3, "0")}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Cycle {Math.floor(count / 30) + 1} · {count % 30}/30
              </div>
            </div>

            <div className="flex items-center justify-center">
              <div className="relative w-28 h-28">
                <svg
                  className="absolute inset-0 -rotate-90"
                  viewBox="0 0 100 100"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    stroke="hsl(var(--muted))"
                    strokeWidth="6"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    stroke="hsl(var(--primary))"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={`${cycleProgress * 276} 276`}
                    className="transition-all"
                  />
                </svg>
                <div
                  className={`absolute inset-3 rounded-full gradient-emergency flex items-center justify-center text-primary-foreground transition-transform ${detectionPulse ? "scale-110" : metronomePulse ? "scale-105" : "scale-100"}`}
                >
                  <Heart className="w-10 h-10" fill="currentColor" />
                </div>
              </div>
            </div>

            <div className="text-right">
              <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                Live BPM
              </div>
              <div
                className={`font-mono text-5xl font-bold tabular-nums ${bpmClassName}`}
              >
                {bpm > 0 ? Math.round(bpm) : "—"}
              </div>
              <div className={`text-xs mt-1 ${tempoCopy.className}`}>
                {tempoCopy.label}
              </div>
            </div>
          </div>

          {/* Tempo bar */}
          <div className="mt-5">
            <div className="relative h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="absolute inset-y-0 bg-accent/30"
                style={{
                  left: `${(TARGET_MIN / 200) * 100}%`,
                  right: `${100 - (TARGET_MAX / 200) * 100}%`,
                }}
              />
              {bpm > 0 && (
                <div
                  className={`absolute top-0 bottom-0 w-1.5 -ml-0.5 ${bpmMarkerClassName} transition-all`}
                  style={{ left: `${Math.min(100, (bpm / 200) * 100)}%` }}
                />
              )}
            </div>
            <div className="flex justify-between text-[10px] font-mono uppercase tracking-widest text-muted-foreground mt-1">
              <span>0</span>
              <span className="text-accent">
                {TARGET_MIN}–{TARGET_MAX} target
              </span>
              <span>200</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border bg-background/30 p-3 text-left">
              <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                Compression depth signal
              </div>
              <div className="mt-2 h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${depthScore >= 55 ? "bg-accent" : "bg-warning"}`}
                  style={{ width: `${Math.max(6, depthScore)}%` }}
                />
              </div>
              <div
                className={`mt-1 text-xs font-semibold ${depthScore >= 55 ? "text-accent" : "text-warning"}`}
              >
                {depthScore}%
              </div>
            </div>
            <div className="rounded-xl border border-border bg-background/30 p-3 text-left">
              <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                Detection reliability
              </div>
              <div
                className={`mt-2 text-lg font-bold capitalize ${signalTone}`}
              >
                {signalQuality}
              </div>
              <div className="text-[11px] text-muted-foreground">
                Derived from landmark confidence and motion quality.
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <Button
              size="lg"
              onClick={() => setRunning((r) => !r)}
              className={`flex-1 h-14 text-base font-bold ${running ? "bg-warning text-warning-foreground hover:bg-warning/90" : "gradient-emergency text-primary-foreground"}`}
            >
              {running ? (
                <>
                  <Pause className="w-5 h-5 mr-2" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 mr-2" />
                  Start CPR
                </>
              )}
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={reset}
              className="h-14 w-14 p-0"
            >
              <RotateCcw className="w-5 h-5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => setMuted((m) => !m)}
              className="h-14 w-14 p-0"
            >
              {muted ? (
                <VolumeX className="w-5 h-5" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </Button>
          </div>

          <p className="mt-3 text-[11px] text-muted-foreground leading-relaxed">
            Position the camera so the patient's chest is fully visible. The AI
            will lock onto the chest and count each compression in real time.
            Match the metronome (110 BPM) and keep the stream quality in green.
          </p>
        </div>

        {/* Steps */}
        <div className="rounded-3xl bg-card border border-border p-5">
          <div className="flex items-center gap-2 mb-3 text-secondary text-xs font-mono uppercase tracking-widest">
            <Activity className="w-4 h-4" /> Live Protocol
          </div>
          <ol className="space-y-3 text-sm">
            {[
              "Place heel of one hand on the center of the chest, between the nipples.",
              "Place the other hand on top, interlock fingers, keep arms straight.",
              "Push hard and fast — 5 to 6 cm deep, in time with the beep.",
              "After 30 compressions, give 2 rescue breaths if trained.",
              "Do not stop until the person responds or help arrives.",
            ].map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary font-mono text-xs flex items-center justify-center">
                  {i + 1}
                </span>
                <span className="text-foreground/90">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </EmergencyShell>
  );
};

/* ---------- Sub-components ---------- */

const ChestTarget = ({
  x,
  y,
  pulse,
  metronomePulse,
}: {
  x: number;
  y: number;
  pulse: boolean;
  metronomePulse: boolean;
}) => (
  <div
    className="absolute pointer-events-none transition-all duration-100"
    style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" }}
  >
    {/* Outer adaptive ring */}
    <div
      className={`absolute -inset-12 rounded-full border border-primary/40 ${metronomePulse ? "scale-110" : "scale-100"} transition-transform`}
    />
    {/* Inner target */}
    <div className="relative w-20 h-20">
      <div
        className={`absolute inset-0 rounded-full border-2 border-primary ${pulse ? "bg-primary/60 scale-110" : "bg-primary/15"} transition-all duration-150`}
      />
      <div
        className={`absolute inset-5 rounded-full ${pulse ? "bg-primary" : "bg-primary/50"} transition-all`}
      />
      {/* Crosshair */}
      <div className="absolute left-1/2 -top-3 -bottom-3 w-px bg-primary/60" />
      <div className="absolute top-1/2 -left-3 -right-3 h-px bg-primary/60" />
    </div>
    {/* Tag */}
    <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 whitespace-nowrap px-2 py-0.5 rounded bg-primary/90 text-primary-foreground text-[10px] font-mono uppercase tracking-widest">
      Chest · Push here
    </div>
  </div>
);

const Skeleton = ({
  landmarks,
}: {
  landmarks: { x: number; y: number; visibility?: number }[];
}) => {
  const min = (a: number, b: number) => Math.min(a, b);
  const v = (i: number) => landmarks[i]?.visibility ?? 0;

  // Connections: shoulders, torso box, arms
  const lines: [number, number][] = [
    [11, 12], // shoulders
    [11, 23], // left torso side
    [12, 24], // right torso side
    [23, 24], // hips
    [11, 13],
    [13, 15], // left arm
    [12, 14],
    [14, 16], // right arm
  ];

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {lines.map(([a, b], i) => {
        const A = landmarks[a];
        const B = landmarks[b];
        if (!A || !B) return null;
        const opacity = min(v(a), v(b));
        if (opacity < 0.3) return null;
        return (
          <line
            key={i}
            x1={A.x * 100}
            y1={A.y * 100}
            x2={B.x * 100}
            y2={B.y * 100}
            stroke="hsl(var(--secondary))"
            strokeWidth="0.4"
            opacity={opacity}
          />
        );
      })}
      {[11, 12, 13, 14, 15, 16, 23, 24].map((i) => {
        const p = landmarks[i];
        if (!p) return null;
        const opacity = v(i);
        if (opacity < 0.3) return null;
        return (
          <circle
            key={i}
            cx={p.x * 100}
            cy={p.y * 100}
            r="0.7"
            fill="hsl(var(--secondary))"
            opacity={opacity}
          />
        );
      })}
    </svg>
  );
};
