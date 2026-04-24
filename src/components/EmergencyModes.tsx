import { EmergencyShell } from "./EmergencyShell";
import { CameraFeed } from "./CameraFeed";
import { Wind, Baby, User } from "lucide-react";

export const ChokingMode = ({ onBack }: { onBack: () => void }) => (
  <EmergencyShell title="Choking Response" subtitle="Heimlich Maneuver" onBack={onBack} accent="warning">
    <div className="space-y-5">
      <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-card border border-border scanlines">
        <CameraFeed
          overlay={
            <>
              <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full pointer-events-none">
                <path d="M 80 150 Q 140 130 200 180 Q 260 130 320 150" fill="none" stroke="hsl(var(--warning) / 0.7)" strokeWidth="2" strokeDasharray="6 4" />
                <circle cx="200" cy="180" r="32" fill="none" stroke="hsl(var(--warning) / 0.4)" strokeWidth="1" strokeDasharray="3 6" />
                <circle cx="200" cy="180" r="22" fill="hsl(var(--warning) / 0.25)" stroke="hsl(var(--warning))" strokeWidth="2" />
                <circle cx="200" cy="180" r="8" fill="hsl(var(--warning))" />
                <line x1="200" y1="140" x2="200" y2="220" stroke="hsl(var(--warning) / 0.6)" strokeWidth="1" strokeDasharray="2 4" />
                <line x1="160" y1="180" x2="240" y2="180" stroke="hsl(var(--warning) / 0.6)" strokeWidth="1" strokeDasharray="2 4" />
              </svg>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-background/80 backdrop-blur border border-warning/40 text-[10px] font-mono uppercase tracking-widest text-warning pointer-events-none">
                FIST · ABOVE NAVEL
              </div>
              <div className="absolute top-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-background/80 backdrop-blur border border-warning/40 text-[10px] font-mono uppercase tracking-widest text-warning flex items-center gap-2 pointer-events-none">
                <span className="w-1.5 h-1.5 rounded-full bg-warning animate-blink" /> Hand Position Lock
              </div>
            </>
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-card border border-border p-4">
          <User className="w-5 h-5 text-warning mb-2" />
          <div className="font-semibold text-sm">Adult / Child &gt; 1yr</div>
          <div className="text-xs text-muted-foreground mt-1">5 back blows + 5 abdominal thrusts. Repeat.</div>
        </div>
        <div className="rounded-2xl bg-card border border-border p-4">
          <Baby className="w-5 h-5 text-secondary mb-2" />
          <div className="font-semibold text-sm">Infant &lt; 1yr</div>
          <div className="text-xs text-muted-foreground mt-1">Face-down on forearm. 5 back blows + 5 chest thrusts.</div>
        </div>
      </div>

      <div className="rounded-3xl bg-card border border-border p-5">
        <div className="flex items-center gap-2 mb-3 text-warning text-xs font-mono uppercase tracking-widest">
          <Wind className="w-4 h-4" /> Step-by-step
        </div>
        <ol className="space-y-3 text-sm">
          {[
            "Stand behind the person and lean them slightly forward.",
            "Give 5 sharp back blows between the shoulder blades with the heel of your hand.",
            "If still choking, wrap your arms around their waist.",
            "Make a fist just above the navel; grasp it with your other hand.",
            "Pull sharply inward and upward. Repeat up to 5 times.",
            "Alternate 5 back blows and 5 thrusts until the object is dislodged.",
          ].map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-warning/20 text-warning font-mono text-xs flex items-center justify-center shrink-0">{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  </EmergencyShell>
);

export const StrokeMode = ({ onBack }: { onBack: () => void }) => (
  <EmergencyShell title="FAST Stroke Test" subtitle="Time-Critical" onBack={onBack} accent="warning">
    <div className="space-y-4">
      {[
        { letter: "F", word: "Face", desc: "Ask them to smile. Does one side droop?" },
        { letter: "A", word: "Arms", desc: "Ask them to raise both arms. Does one drift down?" },
        { letter: "S", word: "Speech", desc: "Ask them to repeat a simple sentence. Is it slurred?" },
        { letter: "T", word: "Time", desc: "If any sign is present, call emergency services immediately." },
      ].map((item, i) => (
        <div key={i} className="rounded-3xl bg-card border border-border p-5 flex gap-4 items-center">
          <div className="w-16 h-16 rounded-2xl gradient-emergency flex items-center justify-center text-primary-foreground text-3xl font-bold font-mono shrink-0 shadow-emergency">
            {item.letter}
          </div>
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Step {i + 1}</div>
            <div className="text-lg font-semibold">{item.word}</div>
            <div className="text-sm text-muted-foreground">{item.desc}</div>
          </div>
        </div>
      ))}
      <a href="tel:112">
        <button className="w-full h-14 rounded-2xl gradient-emergency text-primary-foreground font-bold text-base shadow-emergency">
          Call Emergency · 112
        </button>
      </a>
    </div>
  </EmergencyShell>
);

export const BleedingMode = ({ onBack }: { onBack: () => void }) => (
  <EmergencyShell title="Bleeding Control" subtitle="Hemorrhage Protocol" onBack={onBack}>
    <div className="space-y-5">
      <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-card border border-border scanlines">
        <CameraFeed
          overlay={
            <>
              <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full pointer-events-none">
                <circle cx="200" cy="150" r="55" fill="none" stroke="hsl(var(--primary) / 0.4)" strokeWidth="1" strokeDasharray="3 6" />
                <circle cx="200" cy="150" r="38" fill="hsl(var(--primary) / 0.18)" stroke="hsl(var(--primary))" strokeWidth="2" />
                <ellipse cx="200" cy="150" rx="14" ry="6" fill="hsl(var(--primary))" />
                <line x1="200" y1="95" x2="200" y2="205" stroke="hsl(var(--primary) / 0.6)" strokeWidth="1" strokeDasharray="2 4" />
                <line x1="145" y1="150" x2="255" y2="150" stroke="hsl(var(--primary) / 0.6)" strokeWidth="1" strokeDasharray="2 4" />
              </svg>
              <div className="absolute top-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-background/80 backdrop-blur border border-primary/40 text-[10px] font-mono uppercase tracking-widest text-primary flex items-center gap-2 pointer-events-none">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-blink" /> Wound Detected
              </div>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-background/80 backdrop-blur border border-primary/40 text-[10px] font-mono uppercase tracking-widest text-primary pointer-events-none">
                APPLY PRESSURE HERE
              </div>
            </>
          }
        />
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          { label: "Pressure", value: "Firm", color: "primary" },
          { label: "Time", value: "10 min", color: "warning" },
          { label: "Elevate", value: "Above heart", color: "secondary" },
        ].map((s) => (
          <div key={s.label} className={`rounded-2xl bg-card border border-${s.color}/30 p-4`}>
            <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">{s.label}</div>
            <div className={`text-${s.color} font-bold mt-1`}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-card border border-border p-5">
        <ol className="space-y-3 text-sm">
          {[
            "Find a clean cloth, gauze, or piece of clothing.",
            "Press firmly and directly on the wound. Do not lift to check.",
            "If blood soaks through, add more cloth on top — keep pressing.",
            "If on a limb, raise it above heart level.",
            "Maintain pressure until emergency services arrive.",
          ].map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-primary/20 text-primary font-mono text-xs flex items-center justify-center shrink-0">{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  </EmergencyShell>
);
