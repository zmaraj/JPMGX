"""Centrifugal pump on a variable-frequency drive, affinity approximations (manual Part 07)."""

from agx.core.specs import Check, InputSpec, Model, OutputSpec, close


def pump_affinity(freq_hz: float) -> dict:
    r = freq_hz / 60
    return {
        "speed_ratio": r,
        "flow_m3h": 200 * r,
        "head_m": 40 * r**2,
        "power_kw": 35 * r**3,
    }


def verify_pump(i: dict, o: dict) -> list[Check]:
    return [
        Check("flow is in proportion to speed", close(o["flow_m3h"] / 200, o["speed_ratio"]), "Q / Q0 = r"),
        Check("head follows the square of flow",
              close(o["head_m"] / o["flow_m3h"] ** 2, 40 / 200**2), "H / Q^2 is constant"),
        Check("power follows the cube of flow",
              close(o["power_kw"] / o["flow_m3h"] ** 3, 35 / 200**3), "P / Q^3 is constant"),
    ]


PUMP = Model(
    id="pump_affinity_v1",
    version="1.0",
    name="Pump / VFD affinity laws",
    summary=(
        "Approximate flow, head and shaft power of a pump at a reduced drive frequency, "
        "scaled from its 60 Hz rating."
    ),
    inputs=(InputSpec("freq_hz", "Drive frequency", "Hz", 0, 60, 45, min_exclusive=True),),
    outputs=(
        OutputSpec("speed_ratio", "Speed ratio", ""),
        OutputSpec("flow_m3h", "Flow", "m3/h"),
        OutputSpec("head_m", "Head", "m"),
        OutputSpec("power_kw", "Power", "kW"),
    ),
    equations=("r = f / 60", "Q = 200 r m3/h", "H = 40 r^2 m", "P = 35 r^3 kW"),
    assumptions=(
        "Approximate homologous operating points scaled from a 200 m3/h, 40 m, 35 kW rating at 60 Hz.",
        "Valid at or below base frequency.",
    ),
    not_inferred=(
        "The actual operating point depends on the system curve. Service need and motor "
        "compatibility are not assessed."
    ),
    evidence_needed="Pump curve, system curve, motor and drive data, measured operating point.",
    solver=pump_affinity,
    verify=verify_pump,
)
