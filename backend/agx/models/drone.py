"""Quadcopter static hover balance (manual Part 07 drone section)."""

from agx.core.specs import Check, InputSpec, Model, OutputSpec, close

G = 9.81  # m/s^2


def hover(rpm: float, mass_kg: float, fault_factor: float) -> dict:
    per_rotor = 2.7 * (rpm / 5500) ** 2
    total = (3 + fault_factor) * per_rotor
    weight = mass_kg * G
    return {
        "per_rotor_thrust_n": per_rotor,
        "total_thrust_n": total,
        "weight_n": weight,
        "thrust_to_weight": total / weight,
        "vertical_accel_ms2": total / mass_kg - G,
    }


def verify_drone(i: dict, o: dict) -> list[Check]:
    ratio = o["total_thrust_n"] / o["weight_n"]
    net_force = o["total_thrust_n"] - o["weight_n"]
    return [
        Check("total thrust equals (3 + f) x per-rotor thrust",
              close(o["total_thrust_n"], (3 + i["fault_factor"]) * o["per_rotor_thrust_n"]), "rotor count check"),
        Check("thrust-to-weight matches thrust / weight", close(o["thrust_to_weight"], ratio), "T / W"),
        Check("acceleration matches net force / mass",
              close(o["vertical_accel_ms2"], net_force / i["mass_kg"]), "(T - W) / m"),
        Check("aircraft accelerates upward only if thrust exceeds weight",
              (o["vertical_accel_ms2"] > 0) == (o["thrust_to_weight"] > 1), "sign agrees with T/W"),
    ]


DRONE = Model(
    id="drone_hover_v1",
    version="1.0",
    name="Quadcopter mass & static hover balance",
    summary=(
        "Total thrust against weight for a four-rotor aircraft when one rotor is "
        "affected by a fault multiplier. Simplified vertical, level case."
    ),
    inputs=(
        InputSpec("rpm", "Rotor speed", "RPM", 0, 20_000, 3800),
        InputSpec("mass_kg", "Aircraft mass", "kg", 0, 1000, 1, min_exclusive=True),
        InputSpec("fault_factor", "Affected-rotor multiplier (0 to 1)", "", 0, 1, 0.5),
    ),
    outputs=(
        OutputSpec("per_rotor_thrust_n", "Nominal thrust per rotor", "N"),
        OutputSpec("total_thrust_n", "Total thrust", "N"),
        OutputSpec("weight_n", "Weight", "N"),
        OutputSpec("thrust_to_weight", "Thrust to weight", ""),
        OutputSpec("vertical_accel_ms2", "Vertical acceleration", "m/s^2"),
    ),
    equations=(
        "T = 2.7 (RPM / 5500)^2 N per rotor",
        "T_total = (3 + f) T",
        "W = m g, g = 9.81 m/s^2",
        "a = T_total / m - g",
    ),
    assumptions=(
        "Illustrative thrust curve calibrated to one reference point, not measured rotor data.",
        "One rotor scaled by f in [0, 1]; three normal rotors.",
        "Level orientation, vertical motion only.",
    ),
    not_inferred=(
        "Flyability, stability and control are not inferred. A real model needs six "
        "degrees of freedom, drag, wind, actuator limits and control."
    ),
    evidence_needed=(
        "Measured thrust curve from a safe test stand, component ratings, battery data. "
        "Flight testing needs qualified review and authorization."
    ),
    solver=hover,
    verify=verify_drone,
)
