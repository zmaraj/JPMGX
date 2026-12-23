"""Sensible cooling capacity and COP (manual Part 07 HVAC model table)."""

from agx.core.specs import Check, InputSpec, Model, OutputSpec, close

# 1 ton of refrigeration = 12,000 BTU/h = 3516.85 W (so 3 tons is about 10.55 kW thermal).
WATTS_PER_TON = 3516.85


def cooling(mdot_kg_s: float, cp_j_kgk: float, delta_t_k: float, electric_w: float) -> dict:
    q_w = mdot_kg_s * cp_j_kgk * delta_t_k
    return {
        "q_w": q_w,
        "q_kw": q_w / 1000,
        "q_tons": q_w / WATTS_PER_TON,
        "cop": q_w / electric_w,
    }


def verify_cooling(i: dict, o: dict) -> list[Check]:
    return [
        Check("W and kW agree", close(o["q_kw"] * 1000, o["q_w"]), "kW x 1000 = W"),
        Check("W and tons agree", close(o["q_tons"] * WATTS_PER_TON, o["q_w"]), "tons x 3516.85 = W"),
        Check("COP matches heat removed / electric input",
              close(o["cop"] * i["electric_w"], o["q_w"]), "COP x input = Q"),
        Check("COP is in the range usually seen for air conditioning",
              1 <= o["cop"] <= 8, f"COP {o['cop']:.3g}; check the measurements if this is unexpected",
              severity="warn"),
    ]


COOLING = Model(
    id="cooling_cop_v1",
    version="1.0",
    name="Cooling capacity & efficiency",
    summary=(
        "Sensible heat removed from an airstream and the coefficient of performance "
        "against the electrical power drawn."
    ),
    inputs=(
        InputSpec("mdot_kg_s", "Air mass flow", "kg/s", 0, 100, 0.5, min_exclusive=True),
        InputSpec("cp_j_kgk", "Specific heat of air", "J/(kg*K)", 0, 5000, 1005, min_exclusive=True),
        InputSpec("delta_t_k", "Temperature drop across coil", "K", 0, 100, 10, min_exclusive=True),
        InputSpec("electric_w", "Electrical input", "W", 0, 10_000_000, 1500, min_exclusive=True),
    ),
    outputs=(
        OutputSpec("q_w", "Heat removed", "W"),
        OutputSpec("q_kw", "Heat removed", "kW"),
        OutputSpec("q_tons", "Cooling capacity", "tons"),
        OutputSpec("cop", "COP", ""),
    ),
    equations=(
        "Q = mdot x cp x dT",
        "COP = useful heat removal / electric input (both in W)",
        "1 ton = 3516.85 W",
    ),
    assumptions=(
        "Sensible cooling only; latent (moisture) load is excluded.",
        "Constant specific heat.",
        "Steady operation with measured airflow and temperatures.",
    ),
    not_inferred=(
        "Refrigerant-cycle state, charge, compressor condition and any fault are not "
        "inferred. 3 tons is nominal capacity, not electrical power."
    ),
    evidence_needed=(
        "Measured airflow, supply and return temperatures (and humidity if latent load "
        "matters), real electrical power, manufacturer data."
    ),
    solver=cooling,
    verify=verify_cooling,
)
