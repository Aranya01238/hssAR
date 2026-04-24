import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, RotateCw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CameraFeedProps {
  /** Render absolutely-positioned children on top of the video (e.g. AR overlays) */
  overlay?: React.ReactNode;
  /** Auto-request camera on mount */
  autoStart?: boolean;
  /** Initial facing mode */
  facing?: "user" | "environment";
  /** Show the small flip-camera control */
  allowFlip?: boolean;
  /** Compact mode = no big start button, just a tiny status dot */
  compact?: boolean;
  className?: string;
  /** Optional external ref to receive the underlying <video> element. */
  videoRef?: React.MutableRefObject<HTMLVideoElement | null>;
  /** Notified when the live stream becomes available or stops. */
  onStreamChange?: (live: boolean) => void;
}

export const CameraFeed = ({
  overlay,
  autoStart = true,
  facing: initialFacing = "environment",
  allowFlip = true,
  compact = false,
  className = "",
  videoRef: externalVideoRef,
  onStreamChange,
}: CameraFeedProps) => {
  const internalVideoRef = useRef<HTMLVideoElement | null>(null);
  const setVideoRef = (el: HTMLVideoElement | null) => {
    internalVideoRef.current = el;
    if (externalVideoRef) externalVideoRef.current = el;
  };
  const videoRef = internalVideoRef;
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">(initialFacing);
  const [status, setStatus] = useState<"idle" | "starting" | "live" | "denied" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    onStreamChange?.(status === "live");
  }, [status, onStreamChange]);

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  const start = async (mode: "user" | "environment" = facing) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      setErrorMsg("Camera API not supported in this browser.");
      return;
    }
    setStatus("starting");
    stop();
    try {
      // Try with exact facing first, then fall back to any camera.
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setStatus("live");
    } catch (err: any) {
      const name = err?.name || "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setStatus("denied");
        setErrorMsg("Camera permission denied. Allow access in your browser settings.");
      } else if (name === "NotFoundError" || name === "OverconstrainedError") {
        setStatus("error");
        setErrorMsg("No camera detected on this device.");
      } else {
        setStatus("error");
        setErrorMsg(err?.message || "Failed to access camera.");
      }
    }
  };

  const flip = async () => {
    const next = facing === "user" ? "environment" : "user";
    setFacing(next);
    await start(next);
  };

  useEffect(() => {
    if (autoStart) start(initialFacing);
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`}>
      <video
        ref={setVideoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
          status === "live" ? "opacity-100" : "opacity-0"
        } ${facing === "user" ? "scale-x-[-1]" : ""}`}
      />

      {/* Dark gradient + grid when live for AR readability */}
      {status === "live" && (
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/10 to-background/60 pointer-events-none" />
      )}

      {/* Overlay slot (AR markers) — mirrored to match the video when using front camera */}
      {status === "live" && (
        <div className={`absolute inset-0 ${facing === "user" ? "scale-x-[-1]" : ""}`}>
          {overlay}
        </div>
      )}

      {/* Idle / starting / denied states */}
      {status !== "live" && (
        <div className="absolute inset-0 flex items-center justify-center bg-card">
          {status === "starting" && (
            <div className="flex flex-col items-center gap-3 text-secondary">
              <div className="w-12 h-12 rounded-full border-2 border-secondary/30 border-t-secondary animate-spin" />
              <div className="text-xs font-mono uppercase tracking-widest">Activating camera…</div>
            </div>
          )}
          {(status === "idle" || status === "error" || status === "denied") && !compact && (
            <div className="flex flex-col items-center gap-3 text-center px-6 max-w-sm">
              <div className="w-14 h-14 rounded-2xl bg-secondary/15 border border-secondary/40 flex items-center justify-center text-secondary">
                {status === "denied" || status === "error" ? <AlertCircle className="w-6 h-6 text-warning" /> : <Camera className="w-6 h-6" />}
              </div>
              <div>
                <div className="font-semibold text-sm">
                  {status === "denied" ? "Camera blocked" : status === "error" ? "Camera unavailable" : "Camera ready"}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {errorMsg || "Tap to enable the live AR feed."}
                </div>
              </div>
              <Button size="sm" onClick={() => start()} className="gradient-medical text-secondary-foreground font-semibold">
                <Camera className="w-4 h-4 mr-2" />
                {status === "denied" ? "Try again" : "Enable camera"}
              </Button>
            </div>
          )}
          {compact && status !== "starting" && (
            <button
              onClick={() => start()}
              className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-secondary"
            >
              <Camera className="w-4 h-4" /> Enable
            </button>
          )}
        </div>
      )}

      {/* Top-right controls when live */}
      {status === "live" && (
        <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
          {allowFlip && (
            <button
              onClick={flip}
              className="w-9 h-9 rounded-full bg-background/70 backdrop-blur border border-border flex items-center justify-center text-foreground hover:bg-background"
              aria-label="Flip camera"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={stop}
            className="w-9 h-9 rounded-full bg-background/70 backdrop-blur border border-border flex items-center justify-center text-foreground hover:bg-background"
            aria-label="Stop camera"
          >
            <CameraOff className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
