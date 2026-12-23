"""The full pipeline through the API: analyze, execute, decide, with saved runs and audit trail."""

import dataclasses

import pytest
from fastapi.testclient import TestClient

import agx.models as registry
from agx.api.main import app
from agx.core.specs import Check, run_model

client = TestClient(app)
PORTAL = "My AC compressor runs for 3 minutes, shuts down for 7 minutes and draws 2.5 kW."


def analyze(text=PORTAL, files=None):
    return client.post("/analyze", data={"problem_text": text}, files=files or [])


def test_health_reports_interpreter_mode():
    assert client.get("/health").json()["interpreter"] == "rules"


def test_happy_path_analyze_execute_approve():
    run = analyze().json()
    assert run["state"] == "AWAITING_REVIEW" and run["id"].startswith("RUN-")
    assert run["proposal"]["model_id"] == "cycling_v1"
    values = {k: v["value"] for k, v in run["proposal"]["values"].items()}

    done = client.post(f"/runs/{run['id']}/execute", json={"values": values}).json()
    assert done["state"] == "EXECUTED"
    assert done["result"]["outputs"]["avg_kw"] == pytest.approx(0.75)
    assert done["result"]["verification"]["passed"] is True
    assert len(done["ms_sha256"]) == 64 and done["ms"]["problem_id"] == run["id"]

    approved = client.post(f"/runs/{run['id']}/decision", json={"decision": "approve", "note": "ok"}).json()
    assert approved["state"] == "APPROVED" and approved["decided_at"]
    assert [e["type"] for e in approved["events"]] == ["created", "executed", "approve"]


def test_person_can_correct_the_proposed_values():
    run = analyze().json()
    done = client.post(f"/runs/{run['id']}/execute",
                       json={"values": {"on_min": 4, "off_min": 6, "kw": 2.5}}).json()
    assert done["result"]["outputs"]["duty_pct"] == pytest.approx(40)


def test_person_can_pick_a_different_model_when_none_matched():
    run = analyze("Something unusual with our compressor").json()
    run2 = analyze("Should we hire an accountant?").json()
    assert run2["proposal"]["model_id"] is None
    r = client.post(f"/runs/{run2['id']}/execute", json={"values": {}})
    assert r.status_code == 422 and r.json()["field"] == "model_id"
    r = client.post(f"/runs/{run2['id']}/execute",
                    json={"model_id": "pump_affinity_v1", "values": {"freq_hz": 45}})
    assert r.json()["result"]["outputs"]["flow_m3h"] == pytest.approx(150)
    assert run["id"] != run2["id"]


def test_bad_values_are_rejected_and_nothing_is_recorded():
    run = analyze().json()
    r = client.post(f"/runs/{run['id']}/execute", json={"values": {"on_min": -3, "off_min": 7, "kw": 2.5}})
    assert r.status_code == 422
    assert client.get(f"/runs/{run['id']}").json()["state"] == "AWAITING_REVIEW"


def test_empty_request_is_rejected():
    r = client.post("/analyze", data={"problem_text": "  "})
    assert r.status_code == 422


def test_unknown_run_is_404():
    assert client.get("/runs/RUN-NOPE").status_code == 404
    assert client.post("/runs/RUN-NOPE/decision", json={"decision": "approve"}).status_code == 404


def test_cannot_decide_before_calculating():
    run = analyze().json()
    r = client.post(f"/runs/{run['id']}/decision", json={"decision": "approve"})
    assert r.status_code == 409


def test_decided_runs_are_locked():
    run = analyze().json()
    vals = {"on_min": 3, "off_min": 7, "kw": 2.5}
    client.post(f"/runs/{run['id']}/execute", json={"values": vals})
    client.post(f"/runs/{run['id']}/decision", json={"decision": "reject", "note": "wrong equipment"})
    assert client.post(f"/runs/{run['id']}/execute", json={"values": vals}).status_code == 409
    assert client.post(f"/runs/{run['id']}/decision", json={"decision": "approve"}).status_code == 409
    assert client.get(f"/runs/{run['id']}").json()["state"] == "REJECTED"


def test_invalid_decision_value_is_rejected():
    run = analyze().json()
    client.post(f"/runs/{run['id']}/execute", json={"values": {"on_min": 3, "off_min": 7, "kw": 2.5}})
    assert client.post(f"/runs/{run['id']}/decision", json={"decision": "yolo"}).status_code == 422


def test_failed_check_blocks_approval(monkeypatch):
    broken = dataclasses.replace(
        registry._BY_ID["cycling_v1"],
        verify=lambda i, o: [Check("deliberately failing check", False, "test")],
    )
    monkeypatch.setitem(registry._BY_ID, "cycling_v1", broken)
    run = analyze().json()
    done = client.post(f"/runs/{run['id']}/execute", json={"values": {"on_min": 3, "off_min": 7, "kw": 2.5}}).json()
    assert done["result"]["verification"]["passed"] is False
    r = client.post(f"/runs/{run['id']}/decision", json={"decision": "approve"})
    assert r.status_code == 409 and "cannot be approved" in r.json()["detail"]
    # Rejecting or asking for revision is still allowed.
    assert client.post(f"/runs/{run['id']}/decision", json={"decision": "revise", "note": "recheck"}).status_code == 200


def test_warning_checks_do_not_block_approval():
    run = analyze("cooling capacity of our coil").json()
    # COP of 20 is flagged as unusual but is only a warning.
    done = client.post(f"/runs/{run['id']}/execute", json={
        "model_id": "cooling_cop_v1",
        "values": {"mdot_kg_s": 1, "cp_j_kgk": 1005, "delta_t_k": 20, "electric_w": 1000}}).json()
    checks = {c["name"]: c for c in done["result"]["verification"]["checks"]}
    unusual = next(c for n, c in checks.items() if "range usually seen" in n)
    assert unusual["passed"] is False and unusual["severity"] == "warn"
    assert done["result"]["verification"]["passed"] is True
    assert client.post(f"/runs/{run['id']}/decision", json={"decision": "approve"}).status_code == 200


def test_file_metadata_is_saved_but_not_contents():
    files = [("files", ("plate.txt", b"secret nameplate data", "text/plain"))]
    run = analyze(files=files).json()
    meta = run["files"][0]
    assert meta["filename"] == "plate.txt" and meta["bytes"] == 21 and len(meta["sha256"]) == 64
    assert "secret nameplate data" not in str(run)
    assert run["proposal"]["warnings"] == []  # a plain text file is read, so no warning


def test_file_only_request_is_accepted():
    r = analyze(text="", files=[("files", ("photo.png", b"\x89PNG", "image/png"))])
    assert r.status_code == 200 and r.json()["proposal"]["model_id"] is None


def test_runs_list_newest_first():
    a = analyze().json()["id"]
    b = analyze().json()["id"]
    ids = [r["id"] for r in client.get("/runs").json()["runs"]]
    assert ids[:2] == [b, a]


def test_every_model_reports_checks_and_they_pass_on_defaults():
    for m in registry.MODELS:
        res = run_model(m, {i.key: i.default for i in m.inputs})
        assert res["verification"]["passed"], (m.id, res["verification"]["checks"])
        assert len(res["verification"]["checks"]) >= 3
