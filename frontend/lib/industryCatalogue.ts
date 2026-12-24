/**
 * Master industry catalogue, directive V3.0 section 7.
 *
 * This is the single, versioned source for client intake industries. It is an
 * intake and classification layer ABOVE the mathematical model registry, and the
 * two must not be confused:
 *
 *   A. Client intake industry  — this file. What the client says they work in.
 *   B. Computational domain    — `domainId`, from the backend `GET /domains`.
 *   C. Equipment category      — `equipment`, narrowing within an industry.
 *   D. Qualified model         — the backend model registry, never listed here.
 *
 * An industry may map to several computational domains, or to none. An industry
 * with no domain has no qualified mathematical model: it routes to a custom
 * engineering request and must never be presented as a solved capability
 * (sections 7, 9 and 14).
 *
 * `domainIds` values must be real domain ids from the service. Anything else would
 * be rejected by the API, and section 14 forbids sending an intake industry id into
 * a field that only accepts a computational domain id.
 */

export const CATALOGUE_VERSION = "industry-catalogue-1.0";

export type IndustryGroup =
  | "Engineering and Manufacturing"
  | "Energy and Infrastructure"
  | "Aerospace and Communications"
  | "Science and Technology"
  | "Business and Other Applications";

export type CatalogueIndustry = {
  /** Stable identifier. Never reuse or renumber these. */
  id: string;
  name: string;
  group: IndustryGroup;
  /** Computational domains from the backend registry. Empty means no qualified model. */
  domainIds: string[];
  /** Extra search terms, so a client can find the sector by what they call it. */
  synonyms: string[];
  /** Equipment categories offered once this industry is chosen. */
  equipment?: string[];
};

export const INDUSTRY_CATALOGUE: CatalogueIndustry[] = [
  // --- Engineering and Manufacturing -----------------------------------------
  { id: "mechanical-engineering", name: "Mechanical Engineering", group: "Engineering and Manufacturing", domainIds: [], synonyms: ["machines", "mechanisms", "gears", "shafts", "vibration"] },
  { id: "electrical-engineering", name: "Electrical Engineering", group: "Engineering and Manufacturing", domainIds: ["power"], synonyms: ["circuits", "wiring", "motors", "switchgear"] },
  { id: "electronic-engineering", name: "Electronic Engineering", group: "Engineering and Manufacturing", domainIds: [], synonyms: ["pcb", "semiconductors", "embedded", "analogue", "analog"] },
  { id: "civil-engineering", name: "Civil Engineering", group: "Engineering and Manufacturing", domainIds: [], synonyms: ["infrastructure", "roads", "bridges", "geotechnical"] },
  { id: "structural-engineering", name: "Structural Engineering", group: "Engineering and Manufacturing", domainIds: [], synonyms: ["beams", "loads", "steelwork", "concrete", "fea"] },
  { id: "chemical-engineering", name: "Chemical Engineering", group: "Engineering and Manufacturing", domainIds: [], synonyms: ["process", "reactors", "distillation", "mass transfer"] },
  { id: "industrial-engineering", name: "Industrial Engineering", group: "Engineering and Manufacturing", domainIds: ["fluids"], synonyms: ["plant", "process plant", "pumps", "throughput"], equipment: ["Centrifugal pump", "Pump on a variable-frequency drive", "Process pipework", "Other"] },
  { id: "manufacturing", name: "Manufacturing", group: "Engineering and Manufacturing", domainIds: [], synonyms: ["production", "factory", "assembly", "machining"] },
  { id: "robotics-automation", name: "Robotics and Automation", group: "Engineering and Manufacturing", domainIds: [], synonyms: ["plc", "scada", "actuators", "control", "cobot"] },
  { id: "materials-engineering", name: "Materials Engineering", group: "Engineering and Manufacturing", domainIds: [], synonyms: ["metallurgy", "composites", "fatigue", "corrosion"] },

  // --- Energy and Infrastructure ---------------------------------------------
  { id: "hvac-refrigeration", name: "HVAC and Refrigeration", group: "Energy and Infrastructure", domainIds: ["hvac"], synonyms: ["air conditioning", "chiller", "compressor", "cooling", "heat pump", "refrigerant"], equipment: ["Compressor / condensing unit", "Air handling unit or cooling coil", "Chiller", "Heat pump", "Mini-split system", "Other"] },
  { id: "electrical-power-systems", name: "Electrical Power Systems", group: "Energy and Infrastructure", domainIds: ["power"], synonyms: ["substation", "transformer", "dc bus", "grid", "switchgear", "protection"], equipment: ["DC bus / capacitor bank", "Transformer", "Substation", "Switchgear", "Other"] },
  { id: "renewable-energy", name: "Renewable Energy", group: "Energy and Infrastructure", domainIds: [], synonyms: ["solar", "pv", "wind", "turbine", "hydro"] },
  { id: "oil-and-gas", name: "Oil and Gas", group: "Energy and Infrastructure", domainIds: [], synonyms: ["upstream", "downstream", "pipeline", "refinery", "wellhead"] },
  { id: "nuclear-energy", name: "Nuclear Energy", group: "Energy and Infrastructure", domainIds: [], synonyms: ["reactor", "fission", "radiation shielding"] },
  { id: "data-centers", name: "Data Centers", group: "Energy and Infrastructure", domainIds: ["hvac", "power"], synonyms: ["data centre", "server room", "crac", "crah", "ups", "800 vdc", "pue"], equipment: ["Cooling plant", "DC distribution bus", "UPS and battery plant", "Other"] },
  { id: "battery-energy-storage", name: "Battery and Energy Storage", group: "Energy and Infrastructure", domainIds: [], synonyms: ["bess", "lithium", "state of charge", "inverter"] },
  { id: "water-wastewater", name: "Water and Wastewater", group: "Energy and Infrastructure", domainIds: ["fluids"], synonyms: ["pumping station", "treatment", "sewerage", "mains"], equipment: ["Pump station", "Pump on a variable-frequency drive", "Other"] },
  { id: "building-services", name: "Building Services", group: "Energy and Infrastructure", domainIds: ["hvac"], synonyms: ["mep", "ventilation", "plumbing", "bms", "facilities"], equipment: ["Air handling unit", "Compressor / condensing unit", "Other"] },

  // --- Aerospace and Communications --------------------------------------------
  { id: "aerospace-engineering", name: "Aerospace Engineering", group: "Aerospace and Communications", domainIds: ["aerospace"], synonyms: ["aircraft", "airframe", "propulsion", "aerodynamics"], equipment: ["Multirotor airframe", "Rotor and propeller set", "Other"] },
  { id: "aviation", name: "Aviation", group: "Aerospace and Communications", domainIds: ["surveillance"], synonyms: ["airline", "airport", "atc", "air traffic", "flight operations"] },
  { id: "drones-uav", name: "Drones and UAVs", group: "Aerospace and Communications", domainIds: ["aerospace"], synonyms: ["quadcopter", "multirotor", "uas", "payload", "hover", "thrust"], equipment: ["Quadcopter", "Hexacopter", "Rotor and propeller set", "Battery and power system", "Other"] },
  { id: "adsb-mlat", name: "ADS-B and MLAT", group: "Aerospace and Communications", domainIds: ["surveillance"], synonyms: ["multilateration", "transponder", "1090", "receiver coverage", "tdoa"], equipment: ["Ground receiver and antenna", "Receiver network", "Other"] },
  { id: "rf-engineering", name: "RF Engineering", group: "Aerospace and Communications", domainIds: ["surveillance"], synonyms: ["radio frequency", "antenna", "vswr", "link budget", "propagation", "impedance"], equipment: ["Antenna and feed", "Transmission line", "Other"] },
  { id: "telecommunications", name: "Telecommunications", group: "Aerospace and Communications", domainIds: ["surveillance"], synonyms: ["telecom", "network", "microwave link", "fibre", "fiber", "backhaul"] },
  { id: "radio-broadcasting", name: "Radio Broadcasting", group: "Aerospace and Communications", domainIds: ["surveillance"], synonyms: ["fm", "am", "transmitter", "coverage", "studio"] },
  { id: "television-broadcasting", name: "Television Broadcasting", group: "Aerospace and Communications", domainIds: ["surveillance"], synonyms: ["tv", "dtv", "atsc", "dvb", "transmitter"] },
  { id: "satellite-communications", name: "Satellite Communications", group: "Aerospace and Communications", domainIds: ["surveillance"], synonyms: ["satcom", "uplink", "downlink", "vsat", "earth station", "carrier to noise"] },
  { id: "radar-systems", name: "Radar Systems", group: "Aerospace and Communications", domainIds: [], synonyms: ["primary radar", "doppler", "range equation", "clutter"] },

  // --- Science and Technology ----------------------------------------------------
  { id: "applied-mathematics", name: "Applied Mathematics", group: "Science and Technology", domainIds: [], synonyms: ["numerical methods", "differential equations", "laplace", "fourier", "optimisation", "optimization"] },
  { id: "physics", name: "Physics", group: "Science and Technology", domainIds: [], synonyms: ["mechanics", "thermodynamics", "electromagnetics", "optics"] },
  { id: "computer-science", name: "Computer Science", group: "Science and Technology", domainIds: [], synonyms: ["algorithms", "complexity", "simulation", "software"] },
  { id: "artificial-intelligence", name: "Artificial Intelligence", group: "Science and Technology", domainIds: [], synonyms: ["machine learning", "ml", "neural networks", "inference"] },
  { id: "biomedical-engineering", name: "Biomedical Engineering", group: "Science and Technology", domainIds: [], synonyms: ["medical devices", "biomechanics", "imaging"] },
  { id: "pharmaceutical-research", name: "Pharmaceutical Research", group: "Science and Technology", domainIds: [], synonyms: ["pharma", "formulation", "clinical", "assay", "stability"] },
  { id: "genomics-biotechnology", name: "Genomics and Biotechnology", group: "Science and Technology", domainIds: [], synonyms: ["sequencing", "bioinformatics", "dna", "proteomics"] },
  { id: "optical-photonic", name: "Optical and Photonic Systems", group: "Science and Technology", domainIds: [], synonyms: ["optics", "laser", "fibre optics", "fiber optics", "interferometry"] },

  // --- Business and Other Applications -----------------------------------------------
  { id: "transportation-logistics", name: "Transportation and Logistics", group: "Business and Other Applications", domainIds: [], synonyms: ["fleet", "routing", "supply chain", "warehouse", "freight"] },
  { id: "academic-scheduling", name: "Academic Scheduling", group: "Business and Other Applications", domainIds: [], synonyms: ["timetable", "course scheduling", "rostering", "constraints"] },
  { id: "financial-modeling", name: "Financial Modeling", group: "Business and Other Applications", domainIds: [], synonyms: ["finance", "valuation", "cash flow", "risk", "monte carlo"] },
  { id: "operations-research", name: "Operations Research", group: "Business and Other Applications", domainIds: [], synonyms: ["linear programming", "queueing", "scheduling", "optimisation", "optimization"] },
  { id: "other-custom", name: "Other / Custom Engineering Problem", group: "Business and Other Applications", domainIds: [], synonyms: ["not listed", "unsure", "custom", "something else", "bespoke"] },
];

export const INDUSTRY_GROUPS: IndustryGroup[] = [
  "Engineering and Manufacturing",
  "Energy and Infrastructure",
  "Aerospace and Communications",
  "Science and Technology",
  "Business and Other Applications",
];

export function getCatalogueIndustry(id: string): CatalogueIndustry | undefined {
  return INDUSTRY_CATALOGUE.find((i) => i.id === id);
}

/** True when this industry has at least one computational domain behind it. */
export function hasQualifiedModel(industry: CatalogueIndustry | undefined): boolean {
  return Boolean(industry && industry.domainIds.length > 0);
}

/**
 * Search by name and by the terms a client is likely to use. Matches at the start
 * of a word rank above matches in the middle, and a name match ranks above a synonym.
 */
export function searchIndustries(query: string): CatalogueIndustry[] {
  const q = query.trim().toLowerCase();
  if (!q) return INDUSTRY_CATALOGUE;

  const scored = INDUSTRY_CATALOGUE.map((industry) => {
    const name = industry.name.toLowerCase();
    let score = 0;
    if (name.startsWith(q)) score = 100;
    else if (new RegExp(`\\b${escapeRegExp(q)}`).test(name)) score = 80;
    else if (name.includes(q)) score = 60;
    else if (industry.synonyms.some((s) => s.toLowerCase().startsWith(q))) score = 45;
    else if (industry.synonyms.some((s) => s.toLowerCase().includes(q))) score = 30;
    else if (industry.group.toLowerCase().includes(q)) score = 15;
    return { industry, score };
  }).filter((r) => r.score > 0);

  scored.sort((a, b) => b.score - a.score || a.industry.name.localeCompare(b.industry.name));
  return scored.map((r) => r.industry);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
