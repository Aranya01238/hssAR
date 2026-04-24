export const EcgLine = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 600 80" className={className} preserveAspectRatio="none">
    <path
      d="M0,40 L80,40 L100,40 L115,20 L130,60 L145,10 L160,70 L175,40 L260,40 L280,40 L295,25 L310,55 L325,15 L340,65 L355,40 L440,40 L460,40 L475,20 L490,60 L505,10 L520,70 L535,40 L600,40"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray="1000"
      strokeDashoffset="0"
      style={{ animation: "ecg 3s linear infinite" }}
    />
  </svg>
);
