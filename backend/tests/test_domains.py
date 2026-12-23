"""Domains group the model registry and narrow (but never guess for) /analyze."""

from fastapi.testclient import TestClient

import agx.models as registry
from agx.api.main import app

client = TestClient(app)

COMPRESSOR_TEXT = "The compressor runs for 3 minutes, shuts down for 7 minutes, and draws 2.5 kW."


def analyze(text="", domain_id=None, model_id=None):
    data = {"problem_text": text}
    if domain_id is not None:
        data["domain_id"] = domain_id
    if model_id is not None:
        data["model_id"] = model_id
    return client.post("/analyze", data=data)


def test_every_model_belongs_to_exactly_one_domain():
    domains = client.get("/domains").json()["domains"]
    all_ids = [mid for d in domains for mid in (m["id"] for m in d["models"])]
    assert sorted(all_ids) == sorted(m.id for m in registry.MODELS)
    assert len(all_ids) == len(set(all_ids))


def test_domain_detail_matches_list():
    domains = client.get("/domains").json()["domains"]
    hvac = next(d for d in domains if d["id"] == "hvac")
    assert client.get("/domains/hvac").json() == hvac
    assert {m["id"] for m in hvac["models"]} == {"cycling_v1", "cooling_cop_v1"}


def test_unknown_domain_is_422():
    r = client.get("/domains/not-a-domain")
    assert r.status_code == 422 and r.json()["field"] == "domain_id"


def test_health_reports_domain_count():
    assert client.get("/health").json()["domains"] == len(registry.DOMAINS)


def test_matching_domain_narrows_correctly():
    run = analyze(COMPRESSOR_TEXT, domain_id="hvac").json()
    assert run["domain_id"] == "hvac"
    assert run["proposal"]["model_id"] == "cycling_v1"


def test_wrong_domain_never_borrows_a_model_from_another_domain():
    run = analyze(COMPRESSOR_TEXT, domain_id="fluids").json()
    assert run["domain_id"] == "fluids"
    assert run["proposal"]["model_id"] is None
    assert "domain" in run["proposal"]["rationale"].lower()


def test_unknown_domain_on_analyze_is_422_and_rejected_before_reading():
    r = analyze(COMPRESSOR_TEXT, domain_id="not-a-domain")
    assert r.status_code == 422 and r.json()["field"] == "domain_id"


def test_no_domain_still_works_like_before():
    run = analyze(COMPRESSOR_TEXT).json()
    assert run["domain_id"] is None
    assert run["proposal"]["model_id"] == "cycling_v1"


# --- Guided equipment selection: model_id bypasses routing entirely --------------------------


def test_guided_equipment_needs_no_text_at_all():
    run = analyze(model_id="cycling_v1").json()
    assert run["proposal"]["model_id"] == "cycling_v1"
    assert run["proposal"]["interpreter"] == "rules"
    assert set(run["proposal"]["missing"]) == {"on_min", "off_min", "kw"}
    assert "guided selection" in run["proposal"]["rationale"].lower()


def test_guided_equipment_still_reads_any_text_given():
    run = analyze(COMPRESSOR_TEXT, model_id="cycling_v1").json()
    assert run["proposal"]["model_id"] == "cycling_v1"
    assert run["proposal"]["missing"] == []


def test_guided_equipment_is_never_overridden_by_keywords():
    # The text screams "pump", but the person explicitly chose the compressor model.
    run = analyze("Our pump on a VFD runs at 45 Hz instead of 60 Hz.", model_id="cycling_v1").json()
    assert run["proposal"]["model_id"] == "cycling_v1"


def test_guided_equipment_must_belong_to_the_chosen_sector():
    r = analyze(model_id="pump_affinity_v1", domain_id="hvac")
    assert r.status_code == 422 and r.json()["field"] == "model_id"


def test_unknown_guided_equipment_is_422():
    r = analyze(model_id="not-a-model")
    assert r.status_code == 422 and r.json()["field"] == "model_id"
