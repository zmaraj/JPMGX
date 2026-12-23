"""Radio horizon, standard refraction approximation (manual Part 07 ADS-B / MLAT)."""

from math import sqrt

from agx.core.specs import Check, InputSpec, Model, OutputSpec, close


def radio_horizon(aircraft_m: float, station_m: float) -> dict:
    return {"horizon_km": 4.12 * (sqrt(aircraft_m) + sqrt(station_m))}


def verify_horizon(i: dict, o: dict) -> list[Check]:
    swapped = radio_horizon(i["station_m"], i["aircraft_m"])["horizon_km"]
    return [
        Check("swapping the two heights gives the same distance",
              close(o["horizon_km"], swapped), "the formula is symmetric"),
        Check("distance is at least the horizon of the higher end alone",
              o["horizon_km"] >= 4.12 * max(i["aircraft_m"], i["station_m"]) ** 0.5 - 1e-9,
              "adding the other height cannot shorten it"),
    ]


HORIZON = Model(
    id="radio_horizon_v1",
    version="1.0",
    name="ADS-B radio horizon",
    summary=(
        "Approximate line-of-sight distance between an aircraft and a receiving "
        "station under standard atmospheric refraction."
    ),
    inputs=(
        InputSpec("aircraft_m", "Aircraft altitude", "m", 0, 30_000, 10_000),
        InputSpec("station_m", "Antenna height", "m", 0, 5_000, 30),
    ),
    outputs=(OutputSpec("horizon_km", "Radio horizon", "km"),),
    equations=("d = 4.12 (sqrt(h_aircraft) + sqrt(h_station)) km, heights in metres",),
    assumptions=(
        "Standard-refraction approximation over smooth terrain.",
        "Heights above the same reference surface.",
    ),
    not_inferred=(
        "Actual reception is not guaranteed. Terrain, buildings, receiver sensitivity and "
        "aircraft transmit power are not modelled. A single receiver cannot perform MLAT."
    ),
    evidence_needed=(
        "Surveyed station location and antenna height, terrain data, receiver coverage "
        "logs from an authorized station."
    ),
    solver=radio_horizon,
    verify=verify_horizon,
)
