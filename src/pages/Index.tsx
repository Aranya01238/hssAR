import { useState } from "react";
import { Home } from "@/components/Home";
import { Triage } from "@/components/Triage";
import { CprMode } from "@/components/CprMode";
import { ChokingMode, StrokeMode, BleedingMode } from "@/components/EmergencyModes";

type View = "home" | "triage" | "cpr" | "choking" | "stroke" | "bleeding";

const Index = () => {
  const [view, setView] = useState<View>("home");
  const back = () => setView("home");

  return (
    <>
      {view === "home" && <Home onStart={() => setView("triage")} onMode={(m) => setView(m as View)} />}
      {view === "triage" && <Triage onBack={back} onAction={(t) => setView(t as View)} />}
      {view === "cpr" && <CprMode onBack={back} />}
      {view === "choking" && <ChokingMode onBack={back} />}
      {view === "stroke" && <StrokeMode onBack={back} />}
      {view === "bleeding" && <BleedingMode onBack={back} />}
    </>
  );
};

export default Index;
