import { ReactNode } from "react";
import { ArrowLeft, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmergencyShellProps {
  title: string;
  subtitle?: string;
  onBack: () => void;
  children: ReactNode;
  accent?: string;
}

const accentMap: Record<string, string> = {
  emergency: "text-primary border-primary/40",
  medical: "text-secondary border-secondary/40",
  vital: "text-accent border-accent/40",
  warning: "text-warning border-warning/40",
  primary: "text-primary border-primary/40",
  secondary: "text-secondary border-secondary/40",
  accent: "text-accent border-accent/40",
};

export const EmergencyShell = ({ title, subtitle, onBack, children, accent = "emergency" }: EmergencyShellProps) => {
  const accentClasses = accentMap[accent] ?? accentMap.emergency;
  return (
    <div className="min-h-screen flex flex-col animate-float-up">
      <header className="sticky top-0 z-20 backdrop-blur-xl bg-background/70 border-b border-border">
        <div className="max-w-3xl mx-auto px-5 py-4 flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={onBack} className="gap-2 -ml-2">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
          <div className="text-center">
            <div className={`text-[10px] font-mono uppercase tracking-[0.2em] ${accentClasses.split(" ")[0]}`}>
              {subtitle ?? "Emergency Mode"}
            </div>
            <h1 className="text-base font-semibold leading-tight">{title}</h1>
          </div>
          <a href="tel:112">
            <Button size="sm" className="gradient-emergency text-primary-foreground gap-2 font-semibold">
              <Phone className="w-4 h-4" /> 112
            </Button>
          </a>
        </div>
      </header>
      <main className="flex-1 max-w-3xl w-full mx-auto px-5 py-6">{children}</main>
    </div>
  );
};
