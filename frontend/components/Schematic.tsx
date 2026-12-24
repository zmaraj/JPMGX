/**
 * Authored technical schematics.
 *
 * Directive section 10 permits "an authorized technical diagram" where a photograph
 * cannot be cleared. These are line drawings of the equipment each calculation model
 * applies to, drawn here rather than sourced, and they are presented as schematics —
 * never captioned or framed as photography. They are not AI-generated imagery: no
 * generative model produced them, and they depict only the quantities the models
 * actually use.
 */

const STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

type Kind =
  | "cycling_v1"
  | "cooling_cop_v1"
  | "radio_horizon_v1"
  | "drone_hover_v1"
  | "ideal_capacitor_endpoint_v1"
  | "pump_affinity_v1"
  | "process";

const CAPTIONS: Record<Kind, string> = {
  cycling_v1: "Compressor duty cycle — schematic",
  cooling_cop_v1: "Cooling coil and airflow — schematic",
  radio_horizon_v1: "Line-of-sight horizon geometry — schematic",
  drone_hover_v1: "Four-rotor thrust and weight — schematic",
  ideal_capacitor_endpoint_v1: "DC bus capacitance — schematic",
  pump_affinity_v1: "Pump and variable-frequency drive — schematic",
  process: "Problem to verified result",
};

function Drawing({ kind }: { kind: Kind }) {
  switch (kind) {
    case "cycling_v1":
      return (
        <g {...STROKE}>
          {/* Duty cycle as a square wave, with the on and off intervals marked. */}
          <path d="M20 108h40V52h40v56h40V52h40v56h40" />
          <path d="M20 128h240" strokeDasharray="3 5" opacity={0.5} />
          <path d="M60 112v20M100 112v20" opacity={0.6} />
          <text x="78" y="146" textAnchor="middle" fontSize="11" fill="currentColor" stroke="none" opacity={0.75}>
            on
          </text>
          <text x="120" y="146" textAnchor="middle" fontSize="11" fill="currentColor" stroke="none" opacity={0.75}>
            off
          </text>
          <text x="20" y="44" fontSize="11" fill="currentColor" stroke="none" opacity={0.75}>
            input
          </text>
        </g>
      );
    case "cooling_cop_v1":
      return (
        <g {...STROKE}>
          {/* Finned coil with air passing through it. */}
          <rect x="106" y="40" width="68" height="100" rx="3" />
          <path d="M126 40v100M140 40v100M154 40v100" opacity={0.55} />
          <path d="M30 70h66M30 110h66" />
          <path d="M88 62l8 8-8 8M88 102l8 8-8 8" />
          <path d="M184 70h66M184 110h66" opacity={0.65} />
          <text x="30" y="56" fontSize="11" fill="currentColor" stroke="none" opacity={0.75}>
            warm air in
          </text>
          <text x="250" y="130" textAnchor="end" fontSize="11" fill="currentColor" stroke="none" opacity={0.75}>
            cooled air out
          </text>
        </g>
      );
    case "radio_horizon_v1":
      return (
        <g {...STROKE}>
          {/* Mast and aircraft either side of the Earth's curve. */}
          <path d="M14 150c60-46 192-46 252 0" />
          <path d="M58 128V74M46 128h24" />
          <path d="M58 74l-12-11M58 74l12-11" />
          <path d="M58 70C110 44 170 40 214 58" strokeDasharray="4 5" opacity={0.7} />
          <path d="M214 58l18-8-4 11 11 4-18 8" opacity={0.85} />
          <text x="58" y="166" textAnchor="middle" fontSize="11" fill="currentColor" stroke="none" opacity={0.75}>
            antenna
          </text>
          <text x="226" y="40" textAnchor="middle" fontSize="11" fill="currentColor" stroke="none" opacity={0.75}>
            aircraft
          </text>
        </g>
      );
    case "drone_hover_v1":
      return (
        <g {...STROKE}>
          {/* Four rotors, airframe, thrust up against weight down. */}
          <rect x="122" y="80" width="36" height="28" rx="3" />
          <path d="M122 80l-26-18M158 80l26-18M122 108l-26 18M158 108l26 18" />
          {[
            [90, 56],
            [190, 56],
            [90, 132],
            [190, 132],
          ].map(([cx, cy]) => (
            <g key={`${cx}-${cy}`}>
              <circle cx={cx} cy={cy} r={15} />
              <path d={`M${cx - 15} ${cy}h30`} opacity={0.5} />
            </g>
          ))}
          <path d="M140 72V40M134 46l6-6 6 6" opacity={0.85} />
          <path d="M140 116v32M134 142l6 6 6-6" opacity={0.85} />
          <text x="152" y="36" fontSize="11" fill="currentColor" stroke="none" opacity={0.75}>
            thrust
          </text>
          <text x="152" y="156" fontSize="11" fill="currentColor" stroke="none" opacity={0.75}>
            weight
          </text>
        </g>
      );
    case "ideal_capacitor_endpoint_v1":
      return (
        <g {...STROKE}>
          {/* Capacitor plates, with bus voltage falling across the interval. */}
          <path d="M128 50v80M152 50v80" strokeWidth={2} />
          <path d="M40 90h88M152 90h88" />
          <path d="M40 90v22M240 90v22" opacity={0.5} />
          <path d="M40 140c44 0 70 10 100 14s56 2 100-6" strokeDasharray="4 5" opacity={0.75} />
          <text x="40" y="44" fontSize="11" fill="currentColor" stroke="none" opacity={0.75}>
            V₀
          </text>
          <text x="240" y="44" textAnchor="end" fontSize="11" fill="currentColor" stroke="none" opacity={0.75}>
            V_f
          </text>
          <text x="140" y="168" textAnchor="middle" fontSize="11" fill="currentColor" stroke="none" opacity={0.75}>
            interval
          </text>
        </g>
      );
    case "pump_affinity_v1":
      return (
        <g {...STROKE}>
          {/* Impeller in its volute, with the drive and the duty point. */}
          <circle cx="132" cy="98" r="40" />
          <path d="M132 98l26-17M132 98l-28-10M132 98l6 31" />
          <circle cx="132" cy="98" r="6" />
          <path d="M132 58V34h40" />
          <path d="M172 98h56" />
          <rect x="188" y="24" width="52" height="24" rx="3" opacity={0.8} />
          <text x="214" y="40" textAnchor="middle" fontSize="11" fill="currentColor" stroke="none" opacity={0.8}>
            drive
          </text>
          <text x="228" y="90" textAnchor="end" fontSize="11" fill="currentColor" stroke="none" opacity={0.75}>
            flow
          </text>
        </g>
      );
    case "process":
      return (
        <g {...STROKE}>
          {/* Problem, model, computation, check, decision. */}
          {[36, 94, 152, 210].map((x, i) => (
            <g key={x}>
              <rect x={x - 22} y={76} width={44} height={44} rx={4} />
              {i < 3 && <path d={`M${x + 24} 98h10`} opacity={0.6} />}
            </g>
          ))}
          <path d="M26 86h20M26 94h14" opacity={0.7} />
          <path d="M84 88h20M84 96h20M84 104h12" opacity={0.7} />
          <path d="M142 96h8M146 92v8M158 90h8M158 98h8M158 106h8" opacity={0.7} />
          <path d="M200 98l6 7 10-14" opacity={0.85} />
          <path d="M254 98h14" opacity={0.6} />
          <circle cx="278" cy="98" r="10" strokeWidth={1.8} />
          <path d="M273 98l4 4 7-8" strokeWidth={1.6} />
          <text x="278" y="130" textAnchor="middle" fontSize="11" fill="currentColor" stroke="none" opacity={0.8}>
            approved
          </text>
        </g>
      );
  }
}

/**
 * Per-kind coordinate space, directive V3.0 section 3.
 *
 * The process drawing runs out to x=305 (the approval circle sits at cx=278 with
 * r=10, and its label is wider still), so a 280-unit box clipped it. It gets 320.
 * Every other drawing fits inside 0..280 by 0..190 and is given eight units of
 * padding on each side so no stroke touches the frame.
 */
const VIEW_BOX: Record<Kind, string> = {
  process: "0 0 320 190",
  cycling_v1: "-8 -8 296 206",
  cooling_cop_v1: "-8 -8 296 206",
  radio_horizon_v1: "-8 -8 296 206",
  drone_hover_v1: "-8 -8 296 206",
  ideal_capacitor_endpoint_v1: "-8 -8 296 206",
  pump_affinity_v1: "-8 -8 296 206",
};

export function Schematic({
  kind,
  aspect = "3/2",
  className = "",
  showCaption = true,
}: {
  kind: Kind;
  aspect?: string;
  className?: string;
  /** Set false where the surrounding layout already names the drawing. */
  showCaption?: boolean;
}) {
  return (
    <figure className={`flex flex-col ${className}`}>
      <div
        className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-lg border border-rule bg-pale p-3"
        style={{ aspectRatio: aspect }}
      >
        <svg
          viewBox={VIEW_BOX[kind]}
          preserveAspectRatio="xMidYMid meet"
          className="h-full w-full text-navy"
          // With a caption shown, the figure/figcaption pairing already names the
          // drawing, so the graphic is hidden from assistive technology to stop the
          // same text being announced twice (V3.0 section 3). Without a caption the
          // graphic carries the name itself.
          {...(showCaption
            ? { "aria-hidden": true as const }
            : { role: "img" as const, "aria-label": CAPTIONS[kind] })}
        >
          <Drawing kind={kind} />
        </svg>
      </div>
      {showCaption && (
        <figcaption className="mt-2 text-[12px] leading-snug text-muted">
          {CAPTIONS[kind]}
        </figcaption>
      )}
    </figure>
  );
}
