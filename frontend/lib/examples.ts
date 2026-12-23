export type Example = { id: string; title: string; short: string; area: string; blurb: string; text: string };

/** One worked example per qualified model, in plain language. `short` names the quick-fill button. */
export const EXAMPLES: Example[] = [
  {
    id: "cycling_v1",
    title: "Compressor turns on and off",
    short: "compressor",
    area: "HVAC and cooling",
    blurb: "How often it cycles, how long it runs, and what it costs in average power.",
    text: "The compressor runs for 3 minutes, shuts down for 7 minutes, and draws 2.5 kW.",
  },
  {
    id: "cooling_cop_v1",
    title: "How well does the cooling work",
    short: "cooling coil",
    area: "HVAC and cooling",
    blurb: "Cooling delivered versus electricity used (coefficient of performance).",
    text: "The air handler moves 0.5 kg/s of air at 1005 J/(kg K) with a temperature drop of 10 K and draws 1.5 kW of electrical input.",
  },
  {
    id: "radio_horizon_v1",
    title: "How far can a receiver hear aircraft",
    short: "ADS-B receiver",
    area: "Aviation surveillance",
    blurb: "Line-of-sight radio range from antenna height and aircraft altitude.",
    text: "An aircraft flying at an altitude of 35,000 ft and a receiver antenna mounted on a 30 m tower. What is the ADS-B coverage?",
  },
  {
    id: "drone_hover_v1",
    title: "How much lift does a drone make",
    short: "drone",
    area: "Drones and rotorcraft",
    blurb: "Hover thrust from rotor speed, compared with the drone's weight.",
    text: "Our quadcopter weighs 1 kg and the rotors spin at 3800 RPM.",
  },
  {
    id: "ideal_capacitor_endpoint_v1",
    title: "Voltage dropped on a power bus",
    short: "DC bus",
    area: "Power systems",
    blurb: "Energy and power lost when a capacitor bank's voltage falls.",
    text: "Our DC bus capacitor bank of 20 mF dropped from 800 V to 744 V in 8 ms.",
  },
  {
    id: "pump_affinity_v1",
    title: "Slowing a pump with a drive",
    short: "pump",
    area: "Pumps and drives",
    blurb: "What happens to flow, head and power when the drive frequency changes.",
    text: "The pump on a VFD is running at 45 Hz instead of 60 Hz.",
  },
];
