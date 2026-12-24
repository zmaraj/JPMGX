/**
 * Industry applications, directive section 9.4.
 *
 * `domainId` links an industry to a domain in the backend model registry. An industry
 * with `domainId: null` has no qualified calculation model yet and must be presented
 * as such, never as an available capability (section 9.6).
 *
 * `photographBrief` records the photograph the design calls for, so whoever sources
 * the image knows what is needed. See registries/asset_licenses/photographs.json.
 */
export type Industry = {
  slug: string;
  name: string;
  /** Matching domain id from GET /domains, or null when nothing is qualified yet. */
  domainId: string | null;
  summary: string;
  description: string;
  /** Concrete questions the available models can answer. No capability is implied beyond these. */
  questions: string[];
  photographId: string;
  photographBrief: string;
  /** Technical schematic used where a licensed photograph has not been cleared. */
  schematic?:
    | "cycling_v1"
    | "cooling_cop_v1"
    | "radio_horizon_v1"
    | "drone_hover_v1"
    | "ideal_capacitor_endpoint_v1"
    | "pump_affinity_v1";
};

export const INDUSTRIES: Industry[] = [
  {
    slug: "hvac",
    name: "HVAC and refrigeration",
    domainId: "hvac",
    summary: "Turn the timings and readings you already hold into duty figures, delivered cooling capacity and the electrical load behind them.",
    description:
      "Cooling equipment rarely fails quietly. It short cycles, it runs longer than it should, or it draws more power than the nameplate suggests. AGX turns the timings and readings you already have into the numbers behind that behaviour: how often the equipment cycles, what share of the hour it runs, how much heat it actually moves, and what that costs in electrical input.",
    questions: [
      "How often is this compressor cycling, and what is its duty fraction?",
      "What average electrical load does that cycling pattern represent?",
      "How much heat is this coil removing, and at what coefficient of performance?",
    ],
    photographId: "industry-hvac",
    photographBrief:
      "Commercial rooftop HVAC plant or a chiller room, wide shot showing the equipment in its operating environment.",
    schematic: "cycling_v1",
  },
  {
    slug: "aerospace",
    name: "Aerospace and drones",
    domainId: "aerospace",
    summary: "Resolve rotor thrust against airframe weight, and the margin that decides whether an aircraft holds a hover.",
    description:
      "A multirotor either produces more thrust than it weighs or it does not. AGX computes total rotor thrust from rotor speed, compares it with the airframe weight, and reports the resulting thrust-to-weight ratio and vertical acceleration, with the simplifying assumptions stated alongside the answer.",
    questions: [
      "Does this rotor speed produce enough thrust to hover at the current weight?",
      "What vertical acceleration does the surplus or shortfall imply?",
    ],
    photographId: "industry-aerospace",
    photographBrief:
      "Multirotor airframe on a bench with rotors and motors visible, or an aircraft engine under inspection.",
    schematic: "drone_hover_v1",
  },
  {
    slug: "power",
    name: "Electrical power and energy",
    domainId: "power",
    summary: "Account for the energy and charge that move across a DC bus during a voltage transient.",
    description:
      "When a DC bus sags, the endpoints tell you how much energy left the capacitance and how much average current and power that represents over the interval. They do not tell you why it happened. AGX computes the former precisely and says plainly that the latter is not determined by the evidence supplied.",
    questions: [
      "How much energy did the capacitor bank release during this voltage drop?",
      "What mean current and net power does that represent over the interval?",
    ],
    photographId: "industry-power",
    photographBrief:
      "Electrical substation, power transformer, or a data centre DC distribution bus, showing scale and installation context.",
    schematic: "ideal_capacitor_endpoint_v1",
  },
  {
    slug: "telecommunications",
    name: "RF and telecommunications",
    domainId: "surveillance",
    summary: "Establish the line-of-sight range between a ground receiver and an aircraft, where geometry sets the first limit on coverage.",
    description:
      "Radio range over the curve of the Earth is geometry before it is anything else. AGX computes the line-of-sight horizon between a receiving antenna at a given height and an aircraft at a given altitude, under standard atmospheric refraction, as the starting point for coverage work.",
    questions: [
      "How far out can this antenna height see an aircraft at this altitude?",
      "Where does the Earth's curvature, rather than transmit power, set the limit?",
    ],
    photographId: "industry-telecom",
    photographBrief:
      "Satellite ground station, broadcast mast or antenna array against open sky, showing the installation site.",
    schematic: "radio_horizon_v1",
  },
  {
    slug: "industrial",
    name: "Industrial engineering",
    domainId: "fluids",
    summary: "Scale pump flow, head and shaft power across drive frequency, so the energy trade-off can be examined rather than assumed.",
    description:
      "Slowing a pump with a variable frequency drive saves far more energy than it costs in flow, and the affinity laws say by how much. AGX scales flow, head and shaft power from a pump's rated duty point to the frequency it is actually running at, so the trade-off can be examined rather than assumed.",
    questions: [
      "What flow and head does this pump deliver at a reduced drive frequency?",
      "How much shaft power does slowing it actually save?",
    ],
    photographId: "industry-industrial",
    photographBrief:
      "Industrial pump set or process plant pipework with motors and drives visible in the plant environment.",
    schematic: "pump_affinity_v1",
  },
  {
    slug: "research",
    name: "Scientific research",
    domainId: null,
    summary: "Research computation follows the same path: a stated problem, an explicit model, a deterministic result. Models for this area are in development.",
    description:
      "The same structure that serves engineering work, a stated problem turned into an explicit mathematical model, computed deterministically and checked for consistency, applies equally to research computation. No research model has been qualified for AGX yet, so nothing in this area can be calculated today. It is listed here because the platform is built to extend into it, not because it is available.",
    questions: [],
    photographId: "industry-research",
    photographBrief:
      "Research laboratory interior with instrumentation, or a researcher working with physical measurement equipment.",
  },
];

export function getIndustry(slug: string): Industry | undefined {
  return INDUSTRIES.find((i) => i.slug === slug);
}
