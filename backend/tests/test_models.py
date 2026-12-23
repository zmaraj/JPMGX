"""Each model is checked against answers worked out by hand in the AGX manual."""

import math

import pytest

from agx.core.specs import ValidationError, run_model
from agx.models import MODELS, get_model


def run(model_id, **inputs):
    return run_model(get_model(model_id), inputs)["outputs"]


# --- DC bus: 800 V -> 744 V, 20 mF, 8 ms (manual Part 07 worked case) ---------------


def test_dc_bus_manual_example():
    o = run("ideal_capacitor_endpoint_v1", v0_v=800, vf_v=744, c_f=0.020, dt_s=0.008)
    assert o["e0_j"] == pytest.approx(6400)
    assert o["ef_j"] == pytest.approx(5535.36)
    assert o["delta_e_j"] == pytest.approx(-864.64, abs=1e-8)
    assert o["delta_q_c"] == pytest.approx(-1.12)
    assert o["avg_current_a"] == pytest.approx(-140)
    assert o["avg_net_power_w"] == pytest.approx(-108_080, abs=1e-6)


def test_dc_bus_refuses_to_claim_a_cause():
    o = run("ideal_capacitor_endpoint_v1", v0_v=800, vf_v=744, c_f=0.020, dt_s=0.008)
    assert o["root_cause"] == "UNKNOWN"
    assert o["waveform"] == "NOT_IDENTIFIABLE"
    ident = run_model(get_model("ideal_capacitor_endpoint_v1"),
                      dict(v0_v=800, vf_v=744, c_f=0.020, dt_s=0.008))["identifiability"]
    assert ident["avg_net_power_w"] is True and ident["root_cause"] is False


def test_dc_bus_zero_change():
    o = run("ideal_capacitor_endpoint_v1", v0_v=800, vf_v=800, c_f=0.020, dt_s=0.008)
    assert o["delta_e_j"] == 0 and o["delta_q_c"] == 0 and o["avg_net_power_w"] == 0


def test_dc_bus_energy_is_conserved_arithmetic():
    o = run("ideal_capacitor_endpoint_v1", v0_v=500, vf_v=420, c_f=0.5, dt_s=2)
    assert o["ef_j"] - o["e0_j"] == pytest.approx(o["delta_e_j"])


# --- Compressor cycling: 3 min on, 7 min off, 2.5 kW (manual Part 07) ------------------


def test_cycling_manual_example():
    o = run("cycling_v1", on_min=3, off_min=7, kw=2.5)
    assert o["duty_pct"] == pytest.approx(30)
    assert o["cycles_per_h"] == pytest.approx(6)
    assert o["avg_kw"] == pytest.approx(0.75)
    assert o["period_min"] == pytest.approx(10)


def test_cycling_always_on_and_bounds():
    o = run("cycling_v1", on_min=5, off_min=0, kw=4)
    assert o["duty_pct"] == pytest.approx(100) and o["avg_kw"] == pytest.approx(4)
    for on, off in [(0.1, 1440), (1440, 0.1), (10, 10)]:
        r = run("cycling_v1", on_min=on, off_min=off, kw=7)
        assert 0 < r["avg_kw"] <= 7


# --- Cooling: hand calculation ------------------------------------------------------------


def test_cooling_hand_calculation():
    # 0.5 kg/s x 1005 J/(kg K) x 10 K = 5025 W; 5025 / 1500 W = 3.35
    o = run("cooling_cop_v1", mdot_kg_s=0.5, cp_j_kgk=1005, delta_t_k=10, electric_w=1500)
    assert o["q_w"] == pytest.approx(5025)
    assert o["q_kw"] == pytest.approx(5.025)
    assert o["cop"] == pytest.approx(3.35)
    assert o["q_tons"] == pytest.approx(5025 / 3516.85)


def test_three_ton_is_about_10_55_kw_thermal():
    # Manual: 3 tons nominal is about 10.55 kW thermal.
    assert 3 * 3516.85 / 1000 == pytest.approx(10.55, abs=0.01)


# --- Drone: 3800 RPM, 1 kg, f = 0.5 (manual Part 07 drone table) ----------------------


def test_drone_manual_example():
    o = run("drone_hover_v1", rpm=3800, mass_kg=1, fault_factor=0.5)
    assert o["per_rotor_thrust_n"] == pytest.approx(1.29, abs=0.005)
    assert o["total_thrust_n"] == pytest.approx(4.51, abs=0.005)
    assert o["weight_n"] == pytest.approx(9.81)
    assert o["thrust_to_weight"] == pytest.approx(0.46, abs=0.005)
    assert o["vertical_accel_ms2"] == pytest.approx(-5.30, abs=0.005)


def test_drone_edges():
    o = run("drone_hover_v1", rpm=0, mass_kg=1, fault_factor=0)
    assert o["total_thrust_n"] == 0 and o["vertical_accel_ms2"] == pytest.approx(-9.81)
    full = run("drone_hover_v1", rpm=5500, mass_kg=1, fault_factor=1)
    assert full["total_thrust_n"] == pytest.approx(4 * 2.7)
    nofault = run("drone_hover_v1", rpm=5500, mass_kg=1, fault_factor=0)
    assert nofault["total_thrust_n"] < full["total_thrust_n"]


# --- Radio horizon ---------------------------------------------------------------------------


def test_radio_horizon_hand_calculation():
    o = run("radio_horizon_v1", aircraft_m=10_000, station_m=30)
    assert o["horizon_km"] == pytest.approx(4.12 * (100 + math.sqrt(30)))
    assert o["horizon_km"] == pytest.approx(434.56, abs=0.01)


# --- Pump / VFD: 45 Hz (manual Part 07 table) -----------------------------------------------


def test_pump_manual_example():
    o = run("pump_affinity_v1", freq_hz=45)
    assert o["flow_m3h"] == pytest.approx(150)
    assert o["head_m"] == pytest.approx(22.5)
    assert o["power_kw"] == pytest.approx(14.77, abs=0.005)


def test_pump_at_rated_speed_matches_rating():
    o = run("pump_affinity_v1", freq_hz=60)
    assert (o["flow_m3h"], o["head_m"], o["power_kw"]) == (200, 40, 35)


# --- Input validation applies to every model --------------------------------------------------


@pytest.mark.parametrize("model", MODELS, ids=lambda m: m.id)
def test_defaults_run_for_every_model(model):
    defaults = {i.key: i.default for i in model.inputs}
    result = run_model(model, defaults)
    assert result["status"] == "SIMULATED_FROM_SUPPLIED_INPUTS"
    assert result["evidence"] == {"origin": "user_supplied", "measured": False}
    for spec in model.outputs:
        assert spec.key in result["outputs"]


@pytest.mark.parametrize("model", MODELS, ids=lambda m: m.id)
def test_every_model_rejects_bad_input(model):
    defaults = {i.key: i.default for i in model.inputs}
    first = model.inputs[0]
    for bad in (float("nan"), float("inf"), "3", None, True, first.max * 10 + 1):
        with pytest.raises(ValidationError):
            run_model(model, {**defaults, first.key: bad})
    missing = dict(defaults)
    del missing[first.key]
    with pytest.raises(ValidationError):
        run_model(model, missing)
    with pytest.raises(ValidationError):
        run_model(model, {**defaults, "surprise": 1})
    with pytest.raises(ValidationError):
        run_model(model, [1, 2, 3])


def test_dc_bus_rejects_nonpositive_capacitance_and_zero_time():
    base = dict(v0_v=800, vf_v=744, c_f=0.02, dt_s=0.008)
    for patch in ({"c_f": 0}, {"c_f": -0.02}, {"dt_s": 0}, {"dt_s": -1}):
        with pytest.raises(ValidationError):
            run_model(get_model("ideal_capacitor_endpoint_v1"), {**base, **patch})


def test_cycling_rejects_negative_and_zero_run_time():
    for patch in ({"on_min": 0}, {"on_min": -1}, {"off_min": -1}, {"kw": -1}):
        with pytest.raises(ValidationError):
            run_model(get_model("cycling_v1"), {"on_min": 3, "off_min": 7, "kw": 2.5, **patch})


def test_unknown_model():
    with pytest.raises(ValidationError):
        get_model("nope")


def test_model_ids_are_unique():
    ids = [m.id for m in MODELS]
    assert len(ids) == len(set(ids))


@pytest.mark.parametrize("model", MODELS, ids=lambda m: m.id)
def test_verification_catches_a_tampered_answer(model):
    """A check that cannot fail is worthless: nudge each numeric output and expect a failure."""
    inputs = {i.key: i.default for i in model.inputs}
    good = model.solver(**inputs)
    for spec in model.outputs:
        if spec.kind != "number":
            continue
        tampered = dict(good)
        tampered[spec.key] = good[spec.key] * 1.05 + 0.01
        checks = model.verify(inputs, tampered)
        assert any(not c.passed and c.severity == "fail" for c in checks), (model.id, spec.key)
