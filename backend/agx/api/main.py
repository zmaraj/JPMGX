"""AGX API. Local demo: no authentication, no live control, no private data.

Run from the backend folder:  python -m uvicorn agx.api.main:app --reload --port 8000

Pipeline (one run per customer problem):
  POST /analyze          read the problem (text, photo, file) and PROPOSE a model and values
  POST /runs/{id}/execute  person confirms the values; validate, calculate, verify, record
  POST /runs/{id}/decision person approves, rejects or asks for revision
"""

from __future__ import annotations

import hashlib
import os
import uuid
from typing import Annotated, Any, Literal

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from agx.core.ms import MathematicalStructure, canonical_sha256, run_structure, structure_from_run
from agx.core.specs import ValidationError, run_model
from agx.models import DOMAINS, MODELS, get_domain, get_model
from agx.pipeline import store
from agx.pipeline.interpret import Attachment, capabilities, interpret, propose_for_model
from agx.pipeline.limits import MAX_FILE_BYTES, MAX_FILES, MAX_TEXT_CHARS

app = FastAPI(title="AGX Platform", version="0.2.0")

# The website runs on another port in development, so allow it explicitly.
_origins = os.environ.get("AGX_CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in _origins],
    allow_methods=["GET", "POST"],
    allow_headers=["content-type"],
)


@app.exception_handler(ValidationError)
async def validation_error_handler(_: Request, exc: ValidationError):
    return JSONResponse(status_code=422, content={"error": exc.message, "field": exc.field})


# --- Models and one-shot calculation ---------------------------------------------------------


class SimulateRequest(BaseModel):
    model_id: str
    inputs: dict[str, Any]


@app.get("/health")
def health():
    return {"status": "ok", "models": len(MODELS), "domains": len(DOMAINS), **capabilities()}


@app.get("/models")
def list_models():
    return {"models": [m.info() for m in MODELS]}


@app.get("/models/{model_id}")
def model_detail(model_id: str):
    return get_model(model_id).info()


@app.get("/domains")
def list_domains():
    """Groups of qualified models. Choosing one narrows, but never guesses, what /analyze proposes."""
    return {"domains": [d.info() for d in DOMAINS]}


@app.get("/domains/{domain_id}")
def domain_detail(domain_id: str):
    return get_domain(domain_id).info()


@app.post("/simulate")
def simulate(req: SimulateRequest):
    """Run one registered model on validated inputs."""
    return run_model(get_model(req.model_id), req.inputs)


@app.post("/ms/run")
def run_ms(ms: MathematicalStructure):
    """Run a Mathematical Structure: checks model, data items and units before solving."""
    return run_structure(ms, get_model(ms.model_id))


# --- The pipeline: analyze, execute, decide --------------------------------------------------


@app.post("/analyze")
async def analyze(
    problem_text: Annotated[str, Form()] = "",
    domain_id: Annotated[str, Form()] = "",
    model_id: Annotated[str, Form()] = "",
    files: Annotated[list[UploadFile], File()] = [],
):
    """Step 1. Read the problem and propose a model and values. Nothing is calculated yet.
    `domain_id`, if given, must name a registered domain and narrows which models may be
    proposed; it is a filter on the catalogue, never a hint toward a particular answer.
    `model_id`, if given, names the equipment chosen directly through guided selection:
    routing is skipped entirely and only values are read, so a request needs no problem
    text or file at all once equipment has been chosen."""
    problem_text = problem_text.strip()
    domain_id = domain_id.strip() or None
    model_id = model_id.strip() or None
    if domain_id is not None:
        get_domain(domain_id)  # raises ValidationError on an unknown domain
    if model_id is not None:
        get_model(model_id)  # raises ValidationError on an unknown model
        if domain_id is not None and model_id not in get_domain(domain_id).model_ids:
            raise ValidationError("This equipment is not part of the chosen sector.", "model_id")
    if not problem_text and not files and model_id is None:
        raise ValidationError("Describe the problem, attach a file, or choose equipment.", "problem_text")
    if len(problem_text) > MAX_TEXT_CHARS:
        raise ValidationError(f"The problem statement is limited to {MAX_TEXT_CHARS:,} characters.", "problem_text")

    attachments: list[Attachment] = []
    file_meta: list[dict[str, Any]] = []
    for f in files[:MAX_FILES]:
        data = await f.read(MAX_FILE_BYTES + 1)
        attachments.append(Attachment(f.filename or "file", f.content_type or "", data))
        file_meta.append({
            "filename": f.filename, "content_type": f.content_type, "bytes": len(data),
            "sha256": hashlib.sha256(data).hexdigest(),
        })

    proposal = (
        propose_for_model(model_id, problem_text, attachments)
        if model_id is not None
        else interpret(problem_text, attachments, domain_id=domain_id)
    )
    run_id = f"RUN-{uuid.uuid4().hex[:8].upper()}"
    store.create_run(run_id, problem_text, file_meta, proposal.to_dict(), domain_id)
    return store.get_run(run_id)


class ExecuteRequest(BaseModel):
    model_id: str | None = None
    values: dict[str, Any]


def _require_run(run_id: str) -> dict[str, Any]:
    run = store.get_run(run_id)
    if run is None:
        raise HTTPException(status_code=404, detail="Run not found.")
    return run


@app.post("/runs/{run_id}/execute")
def execute(run_id: str, req: ExecuteRequest):
    """Step 2. The person confirms values; validate, calculate, verify and record."""
    run = _require_run(run_id)
    if run["state"] not in ("AWAITING_REVIEW", "EXECUTED"):
        raise HTTPException(status_code=409, detail=f"This run is already {run['state']} and can no longer be changed.")
    model_id = req.model_id or run["proposal"]["model_id"]
    if not model_id:
        raise ValidationError("Choose a model to run.", "model_id")
    model = get_model(model_id)
    result = run_model(model, req.values)
    ms = structure_from_run(model, result["inputs"], run_id)
    store.record_execution(run_id, model.id, result["inputs"], result, ms.model_dump(mode="json"), canonical_sha256(ms))
    return store.get_run(run_id)


class DecisionRequest(BaseModel):
    decision: Literal["approve", "reject", "revise"]
    note: str = ""


@app.post("/runs/{run_id}/decision")
def decide(run_id: str, req: DecisionRequest):
    """Step 3. A person approves, rejects or asks for revision. Approval is blocked if a check failed."""
    run = _require_run(run_id)
    if run["state"] != "EXECUTED":
        raise HTTPException(status_code=409, detail="Only a calculated run can receive a decision.")
    if req.decision == "approve" and not run["result"]["verification"]["passed"]:
        raise HTTPException(status_code=409, detail="A verification check failed, so this result cannot be approved.")
    store.record_decision(run_id, req.decision, req.note.strip()[:1000])
    return store.get_run(run_id)


# --- Custom engineering requests -------------------------------------------------------


class CustomRequest(BaseModel):
    """Intake for a problem with no qualified mathematical model (directive V3.0 §9).

    `industry_id` is a client-intake catalogue identifier, NOT a computational domain.
    It is stored with the custom request and is never written into a run's domain_id,
    which accepts registered domain identifiers only (§14)."""

    industry_id: str
    industry_name: str
    catalogue_version: str
    problem_text: str
    equipment: str = ""
    technical_info: str = ""
    requested_outputs: list[str] = []
    missing_parameters: str = ""


ALLOWED_OUTPUTS = {
    "mathematical_analysis",
    "engineering_diagnostics",
    "simulation",
    "performance_optimization",
    "interactive_visualization",
    "technical_report",
    "independent_verification",
}


@app.post("/custom-requests")
def create_custom_request(req: CustomRequest):
    """Record a problem for custom engineering assessment.

    This does not calculate anything and returns no result. It exists so that a need
    outside the qualified model registry is captured rather than force-fitted to a
    model that does not apply."""
    problem = req.problem_text.strip()
    if not problem:
        raise ValidationError("Describe the problem.", "problem_text")
    if len(problem) > MAX_TEXT_CHARS:
        raise ValidationError(
            f"The problem statement is limited to {MAX_TEXT_CHARS:,} characters.", "problem_text"
        )
    if not req.industry_id.strip():
        raise ValidationError("Choose an industry.", "industry_id")

    unknown = [o for o in req.requested_outputs if o not in ALLOWED_OUTPUTS]
    if unknown:
        raise ValidationError(f"Unknown requested output: {unknown[0]}.", "requested_outputs")

    request_id = f"REQ-{uuid.uuid4().hex[:8].upper()}"
    store.create_custom_request(
        request_id=request_id,
        industry_id=req.industry_id.strip()[:120],
        industry_name=req.industry_name.strip()[:200],
        catalogue_version=req.catalogue_version.strip()[:60],
        equipment=req.equipment.strip()[:200],
        problem_text=problem,
        technical_info=req.technical_info.strip()[:MAX_TEXT_CHARS],
        requested_outputs=req.requested_outputs,
        missing_parameters=req.missing_parameters.strip()[:2000],
        files=[],
    )
    return store.get_custom_request(request_id)


@app.get("/custom-requests")
def list_custom_requests():
    return {"custom_requests": store.list_custom_requests()}


@app.get("/custom-requests/{request_id}")
def custom_request_detail(request_id: str):
    record = store.get_custom_request(request_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Custom request not found.")
    return record


@app.get("/runs")
def runs():
    return {"runs": store.list_runs()}


@app.get("/runs/{run_id}")
def run_detail(run_id: str):
    return _require_run(run_id)
