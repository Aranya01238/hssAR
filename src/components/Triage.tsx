import { useState } from "react";
import { EmergencyShell } from "./EmergencyShell";
import { Button } from "@/components/ui/button";
import { Check, X, AlertTriangle } from "lucide-react";

interface Question {
  id: string;
  text: string;
  yesLeads?: string;
  noLeads?: string;
}

const QUESTIONS: Question[] = [
  { id: "conscious", text: "Is the person conscious and responsive?" },
  { id: "breathing", text: "Is the person breathing normally?" },
  { id: "chestPain", text: "Are they clutching their chest or in severe pain?" },
  { id: "bleeding", text: "Is there severe visible bleeding?" },
  { id: "choking", text: "Are they choking or unable to speak?" },
  { id: "faceDroop", text: "Is one side of the face drooping or arm weak?" },
];

interface Result {
  category: "cpr" | "stroke" | "choking" | "bleeding" | "stable" | "monitor";
  title: string;
  reason: string;
}

const evaluate = (a: Record<string, boolean>): Result => {
  if (a.conscious === false && a.breathing === false) {
    return { category: "cpr", title: "Suspected Cardiac Arrest", reason: "Unconscious and not breathing — start CPR now." };
  }
  if (a.choking) return { category: "choking", title: "Choking Detected", reason: "Airway is blocked — perform abdominal thrusts." };
  if (a.bleeding) return { category: "bleeding", title: "Severe Bleeding", reason: "Apply firm pressure with a clean cloth immediately." };
  if (a.faceDroop) return { category: "stroke", title: "Possible Stroke", reason: "Time-critical. Run the FAST test and call emergency services." };
  if (a.chestPain) return { category: "monitor", title: "Possible Cardiac Event", reason: "Keep them calm, seated, and call for help." };
  return { category: "stable", title: "Monitor Vitals", reason: "Stay with them. Reassess every 30 seconds." };
};

const colorMap: Record<Result["category"], string> = {
  cpr: "primary",
  stroke: "warning",
  choking: "warning",
  bleeding: "primary",
  monitor: "secondary",
  stable: "accent",
};

export const Triage = ({ onBack, onAction }: { onBack: () => void; onAction: (target: string) => void }) => {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [done, setDone] = useState(false);

  const answer = (val: boolean) => {
    const q = QUESTIONS[step];
    const next = { ...answers, [q.id]: val };
    setAnswers(next);
    if (step + 1 < QUESTIONS.length) {
      setStep(step + 1);
    } else {
      setDone(true);
    }
  };

  if (done) {
    const result = evaluate(answers);
    const c = colorMap[result.category];
    return (
      <EmergencyShell title="Triage Result" subtitle="AI Assessment" onBack={onBack} accent={c as any}>
        <div className="space-y-5 animate-float-up">
          <div className={`rounded-3xl border-2 border-${c}/40 bg-${c}/5 p-8 relative overflow-hidden`}>
            <div className={`absolute -inset-20 bg-${c}/10 blur-3xl`} />
            <div className="relative">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-muted-foreground mb-3">
                <AlertTriangle className={`w-4 h-4 text-${c}`} /> Priority Alert
              </div>
              <h2 className="text-3xl font-bold mb-2">{result.title}</h2>
              <p className="text-muted-foreground">{result.reason}</p>
            </div>
          </div>

          <div className="rounded-3xl bg-card border border-border p-5">
            <div className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-3">Your responses</div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {QUESTIONS.map((q) => (
                <div key={q.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted/40">
                  {answers[q.id] ? <Check className="w-4 h-4 text-accent shrink-0" /> : <X className="w-4 h-4 text-primary shrink-0" />}
                  <span className="text-xs text-foreground/80 line-clamp-1">{q.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {result.category === "cpr" && (
              <Button size="lg" onClick={() => onAction("cpr")} className="h-14 gradient-emergency text-primary-foreground font-bold text-base shadow-emergency">
                Start CPR Guidance →
              </Button>
            )}
            {result.category === "choking" && (
              <Button size="lg" onClick={() => onAction("choking")} className="h-14 bg-warning text-warning-foreground font-bold text-base">
                Choking Protocol →
              </Button>
            )}
            {result.category === "stroke" && (
              <Button size="lg" onClick={() => onAction("stroke")} className="h-14 bg-warning text-warning-foreground font-bold text-base">
                FAST Stroke Test →
              </Button>
            )}
            {result.category === "bleeding" && (
              <Button size="lg" onClick={() => onAction("bleeding")} className="h-14 gradient-emergency text-primary-foreground font-bold text-base shadow-emergency">
                Bleeding Control →
              </Button>
            )}
            <a href="tel:112">
              <Button size="lg" variant="outline" className="w-full h-14 font-bold text-base border-primary/40 text-primary hover:bg-primary/10">
                Call Emergency Services · 112
              </Button>
            </a>
          </div>
        </div>
      </EmergencyShell>
    );
  }

  const q = QUESTIONS[step];
  return (
    <EmergencyShell title="Quick Triage" subtitle={`Question ${step + 1} of ${QUESTIONS.length}`} onBack={onBack} accent="medical">
      <div className="space-y-6">
        {/* Progress */}
        <div className="flex gap-1.5">
          {QUESTIONS.map((_, i) => (
            <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-secondary" : "bg-muted"}`} />
          ))}
        </div>

        <div key={q.id} className="rounded-3xl bg-card border border-border p-8 min-h-[260px] flex items-center justify-center text-center animate-float-up">
          <h2 className="text-2xl md:text-3xl font-semibold leading-tight max-w-md">{q.text}</h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Button
            size="lg"
            onClick={() => answer(false)}
            className="h-20 bg-primary/10 border-2 border-primary/40 text-primary hover:bg-primary/20 text-lg font-bold"
          >
            <X className="w-6 h-6 mr-2" /> No
          </Button>
          <Button
            size="lg"
            onClick={() => answer(true)}
            className="h-20 bg-accent/10 border-2 border-accent/40 text-accent hover:bg-accent/20 text-lg font-bold"
          >
            <Check className="w-6 h-6 mr-2" /> Yes
          </Button>
        </div>

        <p className="text-center text-xs text-muted-foreground font-mono uppercase tracking-widest">
          Tap fast — every second counts
        </p>
      </div>
    </EmergencyShell>
  );
};
