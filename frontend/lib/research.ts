/**
 * Method notes, directive section 9.7.
 *
 * These describe calculation models that exist in the backend registry. Each entry's
 * `modelId` and `version` correspond to a real model in `backend/agx/models/`, and the
 * research page reads the governing equations, assumptions and stated limits from the
 * live service rather than restating them here.
 *
 * No publication, paper, case study or research achievement is listed anywhere on this
 * site that does not correspond to software in this repository. The directive forbids
 * inventing them, and an engineering method note is the honest form for work of this
 * kind: a description of mathematics that is actually implemented and tested.
 */
export type ResearchNote = {
  slug: string;
  modelId: string;
  area: string;
  title: string;
  version: string;
  summary: string;
};

export const RESEARCH_NOTES: ResearchNote[] = [
  {
    slug: "compressor-duty-accounting",
    modelId: "cycling_v1",
    area: "HVAC and refrigeration",
    title: "Accounting for compressor duty from observed cycle timings",
    version: "CYCLE-ACCOUNTING-v1.0",
    summary:
      "How an on and off timing pattern becomes a duty fraction, a cycle frequency and an average electrical load, and why none of those figures identifies the cause of the cycling.",
  },
  {
    slug: "capacitor-endpoint-energy",
    modelId: "ideal_capacitor_endpoint_v1",
    area: "Electrical power",
    title: "Energy and charge movement across a DC bus voltage transient",
    version: "1.0",
    summary:
      "Treating two bus voltages and an interval as an energy accounting problem, and the limits of what endpoints can establish about the waveform between them.",
  },
  {
    slug: "sensible-cooling-and-cop",
    modelId: "cooling_cop_v1",
    area: "HVAC and refrigeration",
    title: "Sensible cooling capacity and coefficient of performance",
    version: "1.0",
    summary:
      "Relating mass flow, specific heat capacity and temperature difference to the heat actually removed from an airstream, and to the electrical input that achieved it.",
  },
  {
    slug: "static-hover-balance",
    modelId: "drone_hover_v1",
    area: "Aerospace and drones",
    title: "Static hover balance for a four-rotor airframe",
    version: "1.0",
    summary:
      "Thrust against weight in the simplified vertical case, the thrust-to-weight ratio it yields, and the dynamics this treatment deliberately leaves out.",
  },
  {
    slug: "radio-horizon-geometry",
    modelId: "radio_horizon_v1",
    area: "RF and telecommunications",
    title: "Line-of-sight horizon under standard atmospheric refraction",
    version: "1.0",
    summary:
      "Why the geometry of the Earth, not transmit power, sets the first limit on receiver coverage, and how antenna and aircraft height combine to set it.",
  },
  {
    slug: "pump-affinity-scaling",
    modelId: "pump_affinity_v1",
    area: "Industrial engineering",
    title: "Scaling pump duty with the affinity laws",
    version: "1.0",
    summary:
      "How flow, head and shaft power scale with drive frequency, and why shaft power falls so much faster than flow when a pump is slowed.",
  },
];

export function getNote(slug: string): ResearchNote | undefined {
  return RESEARCH_NOTES.find((n) => n.slug === slug);
}
