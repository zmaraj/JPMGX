import copy

import pytest
from fastapi.testclient import TestClient

from agx.api.main import app

client = TestClient(app)

# The Mathematical Structure example from the manual (Part 04).
MS_EXAMPLE = {
    "schema_version": "1.0",
    "problem_id": "DC-BUS-001",
    "model_id": "ideal_capacitor_endpoint_v1",
    "data": {
        "V0": {"value": 800, "unit": "V"},
        "Vf": {"value": 744, "unit": "V"},
        "C": {"value": 0.020, "unit": "F"},
        "dt": {"value": 0.008, "unit": "s"},
    },
    "states": ["V", "Q", "E"],
    "inputs": [],
    "equations": ["CAP_E", "CAP_Q", "CAP_AVG_P"],
    "boundaries": {"time": [0, 0.008]},
    "constraints": ["C_positive", "dt_positive"],
    "outputs": ["delta_E", "avg_net_power"],
    "assumptions": ["constant_C", "ideal_lumped_model"],
    "evidence": {"origin": "user_supplied", "measured": False},
    "uncertainty": None,
    "identifiability": {"avg_net_power": True, "root_cause": False},
    "verification": ["independent_endpoint_check"],
}


def test_health_and_model_list():
    health = client.get("/health").json()
    assert health["status"] == "ok" and health["models"] == 6
    assert health["interpreter"] == "rules" and health["reads_pdf"] is True
    models = client.get("/models").json()["models"]
    assert {m["id"] for m in models} >= {"ideal_capacitor_endpoint_v1", "cycling_v1"}
    assert all("solver" not in m for m in models)


def test_model_detail_and_404_style_error():
    assert client.get("/models/cycling_v1").json()["version"] == "CYCLE-ACCOUNTING-v1.0"
    r = client.get("/models/nope")
    assert r.status_code == 422 and r.json()["field"] == "model_id"


def test_simulate_portal_example():
    r = client.post("/simulate", json={"model_id": "cycling_v1",
                                       "inputs": {"on_min": 3, "off_min": 7, "kw": 2.5}})
    assert r.status_code == 200
    body = r.json()
    assert body["outputs"]["avg_kw"] == pytest.approx(0.75)
    assert body["status"] == "SIMULATED_FROM_SUPPLIED_INPUTS"
    assert body["evidence"]["measured"] is False


@pytest.mark.parametrize("payload", [
    {"model_id": "cycling_v1", "inputs": {"on_min": -1, "off_min": 7, "kw": 2.5}},
    {"model_id": "cycling_v1", "inputs": {"on_min": 3, "off_min": 7}},
    {"model_id": "cycling_v1", "inputs": {"on_min": "3", "off_min": 7, "kw": 2.5}},
    {"model_id": "unknown", "inputs": {}},
])
def test_simulate_rejects_bad_requests(payload):
    r = client.post("/simulate", json=payload)
    assert r.status_code == 422
    assert "error" in r.json() or "detail" in r.json()


def test_simulate_rejects_non_json_body():
    r = client.post("/simulate", content="nope", headers={"content-type": "application/json"})
    assert r.status_code == 422


def test_ms_run_manual_example():
    r = client.post("/ms/run", json=MS_EXAMPLE)
    assert r.status_code == 200
    body = r.json()
    assert body["outputs"]["delta_e_j"] == pytest.approx(-864.64, abs=1e-8)
    assert body["outputs"]["avg_net_power_w"] == pytest.approx(-108_080, abs=1e-6)
    assert body["outputs"]["root_cause"] == "UNKNOWN"
    assert body["problem_id"] == "DC-BUS-001"
    assert len(body["ms_sha256"]) == 64
    assert body["requested_outputs"] == ["delta_E", "avg_net_power"]


def test_ms_hash_is_stable_and_changes_with_content():
    a = client.post("/ms/run", json=MS_EXAMPLE).json()["ms_sha256"]
    b = client.post("/ms/run", json=copy.deepcopy(MS_EXAMPLE)).json()["ms_sha256"]
    changed = copy.deepcopy(MS_EXAMPLE)
    changed["data"]["Vf"]["value"] = 700
    c = client.post("/ms/run", json=changed).json()["ms_sha256"]
    assert a == b and a != c


def test_ms_rejects_wrong_units_missing_and_extra_data():
    wrong_unit = copy.deepcopy(MS_EXAMPLE)
    wrong_unit["data"]["V0"]["unit"] = "kV"
    r = client.post("/ms/run", json=wrong_unit)
    assert r.status_code == 422 and r.json()["field"] == "V0"

    missing = copy.deepcopy(MS_EXAMPLE)
    del missing["data"]["dt"]
    assert client.post("/ms/run", json=missing).status_code == 422

    extra = copy.deepcopy(MS_EXAMPLE)
    extra["data"]["bonus"] = {"value": 1, "unit": "V"}
    assert client.post("/ms/run", json=extra).status_code == 422


def test_ms_rejects_bad_schema_and_unknown_model():
    bad_version = copy.deepcopy(MS_EXAMPLE)
    bad_version["schema_version"] = "9.9"
    assert client.post("/ms/run", json=bad_version).status_code == 422

    unknown = copy.deepcopy(MS_EXAMPLE)
    unknown["model_id"] = "made_up"
    assert client.post("/ms/run", json=unknown).status_code == 422

    nonphysical = copy.deepcopy(MS_EXAMPLE)
    nonphysical["data"]["C"]["value"] = -0.02
    assert client.post("/ms/run", json=nonphysical).status_code == 422


def test_ms_marks_measured_inputs_as_unverified():
    measured = copy.deepcopy(MS_EXAMPLE)
    measured["evidence"] = {"origin": "oscilloscope", "measured": True}
    body = client.post("/ms/run", json=measured).json()
    assert body["status"] == "MEASURED_INPUTS_UNVERIFIED"
