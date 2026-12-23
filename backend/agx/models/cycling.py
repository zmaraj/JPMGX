"""Compressor cycling and duty fraction (manual Part 07 HVAC; portal CYCLE-ACCOUNTING-v1.0)."""

from agx.core.specs import Check, InputSpec, Model, OutputSpec, close


def cycling(on_min: float, off_min: float, kw: float) -> dict:
    period = on_min + off_min
    duty = on_min / period
    return {
        "period_min": period,
        "cycles_per_h": 60 / period,
        "duty_pct": duty * 100,
        "avg_kw": kw * duty,
    }


def verify_cycling(i: dict, o: dict) -> list[Check]:
    return [
        Check("cycles per hour x period equals 60 minutes",
              close(o["cycles_per_h"] * o["period_min"], 60), "n x T = 60"),
        Check("duty matches on-time share of the cycle",
              close(o["duty_pct"], 100 * i["on_min"] / (i["on_min"] + i["off_min"])), "duty = t_on / period"),
        Check("period equals on-time plus off-time",
              close(o["period_min"], i["on_min"] + i["off_min"]), "T = t_on + t_off"),
        Check("duty is above 0 and at most 100 percent",
              0 < o["duty_pct"] <= 100, f"{o['duty_pct']:.4g} %"),
        Check("average input cannot exceed on-state input",
              o["avg_kw"] <= i["kw"] * (1 + 1e-12), f"{o['avg_kw']:.4g} kW vs {i['kw']:.4g} kW"),
        Check("average input matches on-state input x on-time share",
              close(o["avg_kw"], i["kw"] * i["on_min"] / (i["on_min"] + i["off_min"])), "independent recomputation"),
    ]


CYCLING = Model(
    id="cycling_v1",
    version="CYCLE-ACCOUNTING-v1.0",
    name="Compressor cycling & duty fraction",
    summary=(
        "Compares a repeated on/off timing pattern with its cycle frequency and average "
        "real power. It does not predict why a compressor shuts down."
    ),
    inputs=(
        InputSpec("on_min", "Observed run time", "min", 0, 1440, 3, min_exclusive=True),
        InputSpec("off_min", "Observed off time", "min", 0, 1440, 7),
        InputSpec("kw", "On-state real power", "kW", 0, 10_000, 2.5),
    ),
    outputs=(
        OutputSpec("period_min", "Cycle period", "min"),
        OutputSpec("cycles_per_h", "Cycles per hour", "/h"),
        OutputSpec("duty_pct", "Operating duty", "%"),
        OutputSpec("avg_kw", "Average input", "kW"),
    ),
    equations=(
        "period = t_on + t_off",
        "cycles per hour = 60 / period",
        "duty = t_on / period",
        "average input = duty x on-state input",
    ),
    assumptions=(
        "Repeated identical cycles.",
        "Zero off-state input power (standby and startup neglected).",
        "Constant on-state real power.",
    ),
    not_inferred=(
        "No protective trip, refrigerant, wiring, thermostat or fault diagnosis is inferred. "
        "Normal or fault is not labelled."
    ),
    evidence_needed=(
        "Measured on/off intervals and real power, thermostat settings, fault codes and "
        "equipment nameplate. A qualified technician must review any actual fault."
    ),
    solver=cycling,
    verify=verify_cycling,
)
