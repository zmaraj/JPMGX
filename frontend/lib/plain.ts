import type { Result } from "./api";
import { fmtNumber } from "./format";

export type Plain = { headline: string; points: string[]; caveat: string };

const n = (r: Result, k: string): number => Number(r.outputs[k]);
const i = (r: Result, k: string): number => Number(r.inputs[k]);
const f = (v: number, d = 2) => fmtNumber(v, d).replace(/\.?0+$/, (m) => (m.includes(".") ? "" : m));

/** Plain-English reading of a result. Every number comes from the calculation; nothing is added. */
export function explain(r: Result): Plain | null {
  switch (r.model_id) {
    case "cycling_v1": {
      return {
        headline: `The compressor completes one on-off cycle every ${f(n(r, "period_min"))} minutes, which is ${f(n(r, "cycles_per_h"))} times an hour.`,
        points: [
          `It is running ${f(n(r, "duty_pct"))}% of the time.`,
          `While running it uses ${f(i(r, "kw"))} kW, so averaged over time it uses ${f(n(r, "avg_kw"))} kW.`,
        ],
        caveat: "These numbers describe the pattern. They do not say why it shuts down. That would need logs or sensor readings.",
      };
    }
    case "cooling_cop_v1": {
      return {
        headline: `The system removes about ${f(n(r, "q_kw"))} kW of heat (${f(n(r, "q_tons"))} tons of cooling).`,
        points: [
          `It uses ${f(i(r, "electric_w") / 1000)} kW of electricity to do that.`,
          `Efficiency (COP) is ${f(n(r, "cop"))}: each 1 kW of electricity moves about ${f(n(r, "cop"))} kW of heat. Higher is better.`,
        ],
        caveat: "This is a snapshot from the numbers you gave. It does not say whether the unit is working as it should.",
      };
    }
    case "radio_horizon_v1": {
      return {
        headline: `A receiver with its antenna ${f(i(r, "station_m"))} m up can pick up an aircraft at ${f(i(r, "aircraft_m"), 0)} m altitude out to about ${f(n(r, "horizon_km"), 1)} km.`,
        points: ["This is line-of-sight range. The aircraft is lower than the horizon beyond that, so the signal is blocked by the curve of the Earth."],
        caveat: "Hills, buildings, and antenna quality can shorten the real range.",
      };
    }
    case "drone_hover_v1": {
      const ratio = n(r, "thrust_to_weight");
      return {
        headline:
          ratio >= 1
            ? `The rotors produce ${f(ratio)} times the drone's weight in thrust, so it has enough lift to hover and climb.`
            : `The rotors produce only ${f(ratio)} times the drone's weight in thrust, so it cannot hold a hover.`,
        points: [
          `Total thrust is ${f(n(r, "total_thrust_n"))} N against a weight of ${f(n(r, "weight_n"))} N.`,
          `Vertical acceleration would be ${f(n(r, "vertical_accel_ms2"))} m/s².`,
        ],
        caveat: "A simplified model: vertical, level flight only. It ignores battery limits and wind.",
      };
    }
    case "ideal_capacitor_endpoint_v1": {
      const dE = n(r, "delta_e_j");
      const kw = Math.abs(n(r, "avg_net_power_w")) / 1000;
      return {
        headline: `The voltage changed from ${f(i(r, "v0_v"))} V to ${f(i(r, "vf_v"))} V in ${f(i(r, "dt_s") * 1000)} milliseconds.`,
        points: [
          `The capacitors ${dE < 0 ? "released" : "stored"} ${f(Math.abs(dE))} joules of energy.`,
          `Over that short time, that is an average of about ${f(kw, 1)} kW ${dE < 0 ? "flowing out" : "flowing in"}.`,
        ],
        caveat: "This measures how big the change was. It does not say why it happened.",
      };
    }
    case "pump_affinity_v1": {
      return {
        headline: `At ${f(i(r, "freq_hz"))} Hz the pump runs at ${f(n(r, "speed_ratio") * 100, 0)}% of full speed.`,
        points: [
          `Flow drops to about ${f(n(r, "flow_m3h"))} m³/h and pressure (head) to about ${f(n(r, "head_m"))} m.`,
          `It draws about ${f(n(r, "power_kw"))} kW. Power falls much faster than flow, which is why slowing a pump saves energy.`,
        ],
        caveat: "Approximate: based on standard scaling rules from the pump's rated 60 Hz values.",
      };
    }
    default:
      return null;
  }
}
