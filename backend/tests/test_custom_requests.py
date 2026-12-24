"""Custom engineering requests: intake for problems with no qualified model.

Directive V3.0 sections 9 and 14. The critical property under test is separation:
an intake industry identifier must never leak into a run's computational domain.
"""

from fastapi.testclient import TestClient

from agx.api.main import app

client = TestClient(app)

BODY = {
    "industry_id": "structural-engineering",
    "industry_name": "Structural Engineering",
    "catalogue_version": "industry-catalogue-1.0",
    "problem_text": "A steel transfer beam deflects more than the design allowance under load.",
    "equipment": "Transfer beam",
    "technical_info": "Span 9 m, UB 610x229x125, imposed load unknown.",
    "requested_outputs": ["mathematical_analysis", "technical_report"],
    "missing_parameters": "Imposed load and support conditions.",
}


def test_custom_request_is_recorded_without_a_calculation():
    r = client.post("/custom-requests", json=BODY)
    assert r.status_code == 200
    d = r.json()
    assert d["state"] == "RECEIVED_FOR_ASSESSMENT"
    assert d["industry_id"] == "structural-engineering"
    assert d["requested_outputs"] == ["mathematical_analysis", "technical_report"]
    # No model, no inputs, no result, no verification: it is not a calculation.
    assert "result" not in d and "model_id" not in d and "verification" not in d


def test_custom_request_appears_in_its_own_list_not_in_runs():
    created = client.post("/custom-requests", json=BODY).json()
    ids = [c["id"] for c in client.get("/custom-requests").json()["custom_requests"]]
    assert created["id"] in ids
    assert created["id"] not in [r["id"] for r in client.get("/runs").json()["runs"]]


def test_custom_request_records_an_append_only_event():
    d = client.post("/custom-requests", json=BODY).json()
    assert [e["type"] for e in d["events"]] == ["custom_request_received"]
    assert d["events"][0]["payload"]["industry_id"] == "structural-engineering"


def test_problem_statement_is_required():
    r = client.post("/custom-requests", json={**BODY, "problem_text": "   "})
    assert r.status_code == 422 and r.json()["field"] == "problem_text"


def test_industry_is_required():
    r = client.post("/custom-requests", json={**BODY, "industry_id": ""})
    assert r.status_code == 422 and r.json()["field"] == "industry_id"


def test_unknown_requested_output_is_rejected():
    r = client.post("/custom-requests", json={**BODY, "requested_outputs": ["telepathy"]})
    assert r.status_code == 422 and r.json()["field"] == "requested_outputs"


def test_unknown_custom_request_is_404():
    assert client.get("/custom-requests/REQ-NOPE").status_code == 404


def test_an_intake_industry_id_is_never_accepted_as_a_computational_domain():
    """Section 14: intake identifiers and domain identifiers are separate namespaces."""
    intake_ids = [BODY["industry_id"], "financial-modeling", "academic-scheduling"]
    domain_ids = {d["id"] for d in client.get("/domains").json()["domains"]}
    for intake in intake_ids:
        assert intake not in domain_ids
        r = client.post("/analyze", data={"problem_text": "test", "domain_id": intake})
        assert r.status_code == 422 and r.json()["field"] == "domain_id"
