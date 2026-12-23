"""Ideal DC bus capacitor endpoint model (manual Part 04 and Part 07, V01).

Computes energy and charge change between two voltages on an ideal constant
capacitance. It does not and cannot identify the cause of a voltage drop."""

from agx.core.specs import Check, InputSpec, Model, OutputSpec, close


def solve_bus(v0_v: float, vf_v: float, c_f: float, dt_s: float) -> dict:
    e0 = 0.5 * c_f * v0_v**2
    ef = 0.5 * c_f * vf_v**2
    dq = c_f * (vf_v - v0_v)
    return {
        "e0_j": e0,
        "ef_j": ef,
        "delta_e_j": ef - e0,
        "delta_q_c": dq,
        "avg_current_a": dq / dt_s,
        "avg_net_power_w": (ef - e0) / dt_s,
        # Honest by construction: the endpoints do not determine these.
        "root_cause": "UNKNOWN",
        "waveform": "NOT_IDENTIFIABLE",
    }


def verify_bus(i: dict, o: dict) -> list[Check]:
    v0, vf, c, dt = i["v0_v"], i["vf_v"], i["c_f"], i["dt_s"]
    factored = 0.5 * c * (vf - v0) * (vf + v0)  # a different algebraic route to dE
    return [
        Check("initial energy equals 1/2 x charge x voltage",
              close(o["e0_j"], 0.5 * (c * v0) * v0), "E0 = 1/2 Q0 V0 with Q0 = C V0"),
        Check("final energy equals 1/2 x charge x voltage",
              close(o["ef_j"], 0.5 * (c * vf) * vf), "Ef = 1/2 Qf Vf with Qf = C Vf"),
        Check("energy change equals final minus initial energy",
              close(o["delta_e_j"], o["ef_j"] - o["e0_j"]), "dE = Ef - E0"),
        Check("energy change matches the factored form 1/2 C (Vf-V0)(Vf+V0)",
              close(o["delta_e_j"], factored), f"{o['delta_e_j']:.6g} J vs {factored:.6g} J"),
        Check("mean power x time equals energy change",
              close(o["avg_net_power_w"] * dt, o["delta_e_j"]), "P x dt = dE"),
        Check("mean current x time equals charge change",
              close(o["avg_current_a"] * dt, o["delta_q_c"]), "I x dt = dQ"),
        Check("energy falls when voltage magnitude falls",
              (abs(vf) < abs(v0)) == (o["delta_e_j"] < 0) or abs(vf) == abs(v0),
              "sign of dE agrees with change in |V|"),
    ]


DC_BUS = Model(
    id="ideal_capacitor_endpoint_v1",
    version="1.0",
    name="DC bus capacitor energy transient",
    summary=(
        "Energy and charge change on an ideal capacitor between a starting and ending "
        "voltage, with the average net current and power over the interval. "
        "It does not determine why the voltage changed."
    ),
    inputs=(
        InputSpec("v0_v", "Initial voltage", "V", -100_000, 100_000, 800, ms_key="V0"),
        InputSpec("vf_v", "Final voltage", "V", -100_000, 100_000, 744, ms_key="Vf"),
        InputSpec("c_f", "Total capacitance", "F", 0, 1_000, 0.020, min_exclusive=True, ms_key="C"),
        InputSpec("dt_s", "Duration", "s", 0, 86_400, 0.008, min_exclusive=True, ms_key="dt"),
    ),
    outputs=(
        OutputSpec("e0_j", "Initial energy", "J"),
        OutputSpec("ef_j", "Final energy", "J"),
        OutputSpec("delta_e_j", "Energy change", "J"),
        OutputSpec("delta_q_c", "Charge change", "C"),
        OutputSpec("avg_current_a", "Mean current", "A"),
        OutputSpec("avg_net_power_w", "Mean net power", "W"),
        OutputSpec("root_cause", "Root cause", "", kind="text"),
        OutputSpec("waveform", "Waveform", "", kind="text"),
    ),
    equations=(
        "E = 1/2 C V^2",
        "dE = 1/2 C (Vf^2 - V0^2)",
        "dQ = C (Vf - V0)",
        "mean I = dQ / dt",
        "mean P = dE / dt",
    ),
    assumptions=("Constant capacitance.", "Ideal lumped capacitor model."),
    not_inferred=(
        "The cause of the drop (source power falling, load rising, firmware, battery) "
        "and the voltage waveform between the endpoints are not determined."
    ),
    evidence_needed=(
        "Time-aligned source and load power, voltage records and controller logs "
        "before attributing a cause."
    ),
    solver=solve_bus,
    verify=verify_bus,
    identifiability={"avg_net_power_w": True, "root_cause": False, "waveform": False},
)
