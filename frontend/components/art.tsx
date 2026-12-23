/**
 * Hand-drawn SVG artwork for the site. Everything here is stroke-based on a 24 unit
 * grid and inherits `currentColor`, so one icon set works on light cards and on the
 * dark slate surface without a second copy.
 */

import Image from "next/image";

const ICON = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** Soft colour wash and dot grid behind the hero. Decorative only. */
export function HeroBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="absolute -left-24 -top-28 h-96 w-96 rounded-full bg-sky-deep opacity-60 blur-3xl" />
      <div className="absolute -right-20 top-24 h-80 w-80 rounded-full bg-amber-soft opacity-70 blur-3xl" />
      <svg className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <pattern id="agx-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1.5" fill="#4f5d75" opacity="0.14" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#agx-dots)" />
      </svg>
    </div>
  );
}

/**
 * The read / calculate / check / approve flow, drawn as four linked nodes with a
 * signal running along the connectors.
 */
export function FlowArt({ className = "" }: { className?: string }) {
  const nodes = [
    { x: 30, label: "Read" },
    { x: 118, label: "Set up" },
    { x: 206, label: "Calculate" },
    { x: 294, label: "Check" },
  ];
  return (
    <svg viewBox="0 0 352 150" className={className} role="img" aria-label="How a request moves through AGX: read, set up, calculate, check, then a person approves">
      {/* connectors */}
      {nodes.slice(0, -1).map((n) => (
        <line
          key={n.x}
          x1={n.x + 30}
          y1={52}
          x2={n.x + 58}
          y2={52}
          stroke="#4f5d75"
          strokeWidth={2}
          strokeLinecap="round"
          className="dash-run"
        />
      ))}

      {nodes.map((n, i) => (
        <g key={n.label}>
          <circle cx={n.x + 14} cy={52} r={22} fill="#fff" stroke="#c8d5ea" strokeWidth={1.5} />
          <g transform={`translate(${n.x + 2} 40)`} stroke="#4f5d75" strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round">
            {i === 0 && (
              <>
                <path d="M3 4h18v12H10l-5 4v-4H3z" />
                <path d="M7.5 9h9M7.5 12h5" />
              </>
            )}
            {i === 1 && (
              <>
                <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
                <path d="M3.5 9.5h17M9 9.5v10" />
              </>
            )}
            {i === 2 && (
              <>
                <path d="M5 8h6M8 5v6" />
                <path d="M13.5 8h5.5M13.5 15h5.5M13.5 18h5.5" />
                <path d="M5 15.5l2 2 3.5-4" />
              </>
            )}
            {i === 3 && (
              <>
                <path d="M4 12.5l3.5 3.5L13 8" />
                <path d="M11 12.5l3.5 3.5L20 8" opacity="0.45" />
              </>
            )}
          </g>
          <text x={n.x + 14} y={96} textAnchor="middle" fontSize="11.5" fill="#4e5767" fontFamily="inherit">
            {n.label}
          </text>
        </g>
      ))}

      {/* the person who approves, set apart in amber */}
      <g>
        <circle cx={330} cy={52} r={6} fill="none" stroke="#d98e4a" strokeWidth={2} />
        <circle cx={330} cy={52} r={6} fill="none" stroke="#d98e4a" strokeWidth={1.5} className="pulse-ring" />
        <text x={330} y={96} textAnchor="middle" fontSize="11.5" fill="#b9722f" fontFamily="inherit">
          You
        </text>
      </g>
      <line x1={322} y1={52} x2={330} y2={52} stroke="#d98e4a" strokeWidth={2} strokeLinecap="round" opacity="0" />
      <text x={176} y={130} textAnchor="middle" fontSize="11.5" fill="#7a8494" fontFamily="inherit">
        Nothing reaches you until every check has passed.
      </text>
    </svg>
  );
}

/** One picture per step of the process. */
export function StepArt({ step, className = "" }: { step: number; className?: string }) {
  return (
    <svg {...ICON} className={className} role="img" aria-hidden>
      {step === 0 && (
        <>
          <path d="M3 5h18v11H9l-5 4v-4H3z" />
          <path d="M7 9h10M7 12h6" />
        </>
      )}
      {step === 1 && (
        <>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18M10 9v11" />
          <path d="M13 13h5M13 16h3" />
        </>
      )}
      {step === 2 && (
        <>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M7 8h4M9 6v4" />
          <path d="M14 8.5h3" />
          <path d="M7 15h4M14 14h3M14 17h3" />
        </>
      )}
      {step === 3 && (
        <>
          <path d="M3 13l3.5 3.5L12 9" />
          <path d="M11 13l3.5 3.5L20 9" opacity="0.5" />
          <path d="M4 20h16" opacity="0.4" />
        </>
      )}
      {step === 4 && (
        <>
          <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" />
          <path d="M8.5 12.5l2.5 2.5 4.5-5" />
        </>
      )}
    </svg>
  );
}

/** One picture per kind of equipment we can calculate for. */
export function EquipmentArt({ modelId, className = "" }: { modelId: string; className?: string }) {
  return (
    <svg {...ICON} className={className} role="img" aria-hidden>
      {/* Compressor: the on / off duty cycle it runs on. */}
      {modelId === "cycling_v1" && (
        <>
          <path d="M2 18h3.5v-9H11v9h5.5v-9H22" />
          <path d="M2 21h20" opacity="0.35" />
        </>
      )}

      {/* Cooling coil: fins, airflow through them, and the heat it removes. */}
      {modelId === "cooling_cop_v1" && (
        <>
          <rect x="6" y="4" width="12" height="16" rx="2" />
          <path d="M9.5 4v16M12 4v16M14.5 4v16" opacity="0.55" />
          <path d="M2 12h4M18 12h4" />
          <path d="M4 10l-2 2 2 2" />
        </>
      )}

      {/* ADS-B receiver: a mast on the curve of the Earth, listening for aircraft. */}
      {modelId === "radio_horizon_v1" && (
        <>
          <path d="M2 20c3.5-3 16.5-3 20 0" />
          <path d="M8 18V9M6 18h4" />
          <path d="M8 9l-2.5-2M8 9l2.5-2" />
          <path d="M13 8.5l5-2.5-1 3 3 1-5 2.5" opacity="0.8" />
        </>
      )}

      {/* Quadcopter: four rotors around a body. */}
      {modelId === "drone_hover_v1" && (
        <>
          <rect x="9" y="9" width="6" height="6" rx="1.5" />
          <path d="M9 9L6.5 6.5M15 9l2.5-2.5M9 15l-2.5 2.5M15 15l2.5 2.5" />
          <circle cx="5" cy="5" r="2.5" />
          <circle cx="19" cy="5" r="2.5" />
          <circle cx="5" cy="19" r="2.5" />
          <circle cx="19" cy="19" r="2.5" />
        </>
      )}

      {/* DC bus: a capacitor bank, and the voltage falling across it. */}
      {modelId === "ideal_capacitor_endpoint_v1" && (
        <>
          <path d="M10 5v14M14 5v14" />
          <path d="M2 12h8M14 12h8" />
          <path d="M3 7c2.5 0 3.5 3 5 3" opacity="0.45" />
          <path d="M17 17c2 0 3-2.5 4-4.5" opacity="0.45" />
        </>
      )}

      {/* Pump on a drive: impeller in its housing, with inlet and outlet. */}
      {modelId === "pump_affinity_v1" && (
        <>
          <circle cx="12" cy="13" r="6.5" />
          <path d="M12 13l4-2.5M12 13l-4.5-1.5M12 13v5" />
          <path d="M12 6.5V3h4" />
          <path d="M18.5 13H22" />
          <path d="M2 18h3.5" opacity="0.5" />
        </>
      )}
    </svg>
  );
}

/**
 * A slot for a real photograph. Until a file exists at the given path the slot shows
 * a styled stand-in with the person's initials, so the layout is final either way.
 * Drop a square-ish image into `frontend/public/` and pass its name as `src`.
 */
export function PhotoSlot({
  src,
  alt,
  initials,
  sizes = "260px",
}: {
  src?: string;
  alt: string;
  initials: string;
  sizes?: string;
}) {
  if (src) {
    return (
      <div className="relative h-full w-full">
        <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
      </div>
    );
  }
  return (
    <div
      className="flex h-full w-full items-center justify-center bg-[linear-gradient(145deg,#e3eaf5,#c8d5ea)]"
      role="img"
      aria-label={`${alt} (photo not added yet)`}
    >
      <span className="font-display text-5xl font-semibold text-accent">{initials}</span>
    </div>
  );
}
