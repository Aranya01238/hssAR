import { useEffect, useState } from "react";
import { Activity, Heart, Phone, Wind, Droplets, Brain, Camera, Languages, ShieldAlert, MapPin } from "lucide-react";
import { EcgLine } from "./EcgLine";

interface HomeProps {
  onStart: () => void;
  onMode: (m: string) => void;
}

export const Home = ({ onStart, onMode }: HomeProps) => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const modes = [
    { id: "cpr", label: "CPR", icon: Heart, color: "primary", desc: "Cardiac arrest" },
    { id: "choking", label: "Choking", icon: Wind, color: "warning", desc: "Airway blocked" },
    { id: "stroke", label: "Stroke", icon: Brain, color: "warning", desc: "FAST test" },
    { id: "bleeding", label: "Bleeding", icon: Droplets, color: "primary", desc: "Hemorrhage" },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top status bar */}
      <div className="px-5 py-3 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-muted-foreground border-b border-border/50">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-blink" />
          System Online
        </div>
        <div>{time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</div>
        <div className="flex items-center gap-1.5"><MapPin className="w-3 h-3" />GPS Locked</div>
      </div>

      <div className="max-w-3xl mx-auto w-full px-5 pt-8 pb-32 flex-1">
        {/* Brand */}
        <div className="flex items-center gap-3 mb-10">
          <div className="relative">
            <div className="w-11 h-11 rounded-2xl gradient-emergency flex items-center justify-center shadow-emergency">
              <Activity className="w-6 h-6 text-primary-foreground" strokeWidth={2.5} />
            </div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-secondary">AR Assist · v1.0</div>
            <div className="font-bold text-lg leading-tight">First Response</div>
          </div>
        </div>

        {/* Hero */}
        <div className="mb-8 animate-float-up">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/40 bg-primary/10 text-primary text-xs font-mono uppercase tracking-widest mb-5">
            <ShieldAlert className="w-3 h-3" /> Emergency Ready
          </div>
          <h1 className="text-5xl md:text-6xl font-bold leading-[0.95] tracking-tight">
            The first <span className="text-gradient-emergency">3 minutes</span><br />
            decide everything.
          </h1>
          <p className="text-muted-foreground mt-4 text-lg max-w-lg">
            AR-guided first aid for cardiac arrest, choking, stroke and bleeding —
            before the ambulance arrives.
          </p>
        </div>

        {/* Big SOS button */}
        <button
          onClick={onStart}
          className="group relative w-full rounded-3xl gradient-emergency p-px shadow-emergency overflow-hidden"
        >
          <div className="rounded-3xl bg-background/10 backdrop-blur-sm p-6 md:p-8 flex items-center gap-5 relative">
            <div className="absolute inset-0 opacity-30">
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-primary-foreground/40">
                <EcgLine className="w-full h-20" />
              </div>
            </div>
            <div className="relative flex-shrink-0">
              <div className="absolute inset-0 rounded-2xl bg-primary-foreground/30 animate-ping" />
              <div className="relative w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-background/20 backdrop-blur flex items-center justify-center">
                <Heart className="w-8 h-8 md:w-10 md:h-10 text-primary-foreground animate-heartbeat" fill="currentColor" />
              </div>
            </div>
            <div className="relative text-left flex-1">
              <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-primary-foreground/80">Tap to begin</div>
              <div className="text-2xl md:text-3xl font-bold text-primary-foreground">Start AI Triage</div>
              <div className="text-sm text-primary-foreground/80">Camera + 6 questions · 30 seconds</div>
            </div>
            <div className="relative text-primary-foreground text-2xl">→</div>
          </div>
        </button>

        {/* Camera preview tile */}
        <div className="mt-5 rounded-3xl bg-card border border-border p-4 flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-secondary/15 border border-secondary/40 flex items-center justify-center text-secondary relative overflow-hidden">
            <Camera className="w-6 h-6" />
            <div className="absolute inset-x-0 h-px bg-secondary animate-scan" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-semibold">Live AR Scan</div>
            <div className="text-xs text-muted-foreground">Pose detection · Breathing analysis · Bleeding ID</div>
          </div>
          <div className="text-[10px] font-mono uppercase tracking-widest text-accent">Ready</div>
        </div>

        {/* Modes grid */}
        <div className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-mono uppercase tracking-[0.25em] text-muted-foreground">Direct Protocols</h2>
            <span className="text-xs text-muted-foreground">Skip triage</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {modes.map((m) => (
              <button
                key={m.id}
                onClick={() => onMode(m.id)}
                className={`group rounded-2xl bg-card border border-border hover:border-${m.color}/60 p-4 text-left transition-all hover:-translate-y-0.5`}
              >
                <div className={`w-10 h-10 rounded-xl bg-${m.color}/15 text-${m.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                  <m.icon className="w-5 h-5" />
                </div>
                <div className="font-semibold text-sm">{m.label}</div>
                <div className="text-[11px] text-muted-foreground">{m.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Vitals strip */}
        <div className="mt-8 rounded-3xl bg-card border border-border p-5 relative overflow-hidden">
          <div className="absolute inset-0 grid-bg opacity-20" />
          <div className="relative grid grid-cols-3 gap-4">
            {[
              { label: "BPM Target", value: "110", color: "primary" },
              { label: "Depth", value: "5–6cm", color: "secondary" },
              { label: "Cycle", value: "30:2", color: "accent" },
            ].map((v) => (
              <div key={v.label}>
                <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">{v.label}</div>
                <div className={`text-${v.color} text-2xl font-bold font-mono`}>{v.value}</div>
              </div>
            ))}
          </div>
          <div className="relative mt-3 h-12 text-accent">
            <EcgLine className="w-full h-full" />
          </div>
        </div>

        {/* Languages */}
        <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
          <Languages className="w-4 h-4" />
          <span>English · हिन्दी · বাংলা · தமிழ் · తెలుగు</span>
        </div>

        {/* Disclaimer */}
        <p className="mt-6 text-[11px] text-muted-foreground/70 leading-relaxed border-l-2 border-warning/40 pl-3">
          This is a prototype demonstration. Not a substitute for trained medical professionals.
          In a real emergency, always call your local emergency number first.
        </p>
      </div>

      {/* Floating call button */}
      <a href="tel:112" className="fixed bottom-6 right-6 z-30">
        <div className="relative">
          <div className="absolute inset-0 rounded-full gradient-emergency blur-xl opacity-60" />
          <div className="relative w-16 h-16 rounded-full gradient-emergency flex items-center justify-center shadow-emergency">
            <Phone className="w-7 h-7 text-primary-foreground" />
          </div>
        </div>
      </a>
    </div>
  );
};
