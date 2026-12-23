"""Mathematical Structure (MS): a typed, versioned contract between a problem and a solver.

Follows the JSON example in the manual (Part 02 and Part 04). Valid syntax is not the
same as valid physics, so running an MS also checks units and refuses silent conversion."""

from __future__ import annotations

import hashlib
import json
from typing import Any, Literal

from pydantic import BaseModel, Field

from agx.core.specs import STATUS_SIMULATED, Model, ValidationError, run_model


class Quantity(BaseModel):
    value: float
    unit: str


class MathematicalStructure(BaseModel):
    schema_version: Literal["1.0"]
    problem_id: str = Field(min_length=1)
    model_id: str = Field(min_length=1)
    data: dict[str, Quantity]
    states: list[str] = []
    inputs: list[str] = []
    equations: list[str] = []
    boundaries: dict[str, Any] = {}
    constraints: list[str] = []
    outputs: list[str] = []
    assumptions: list[str] = []
    evidence: dict[str, Any] = {}
    uncertainty: dict[str, Any] | None = None
    identifiability: dict[str, bool | None] = {}
    verification: list[str] = []


def canonical_sha256(ms: MathematicalStructure) -> str:
    """Hash of the canonical serialisation. Shows integrity, not accuracy or authority."""
    text = json.dumps(ms.model_dump(mode="json"), sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(text.encode()).hexdigest()


def run_structure(ms: MathematicalStructure, model: Model) -> dict[str, Any]:
    """Map the MS data block onto the model's inputs, check units, then run it."""
    expected = {(s.ms_key or s.key): s for s in model.inputs}

    for name in ms.data:
        if name not in expected:
            raise ValidationError(f'Unexpected data item "{name}" for model {model.id}.', name)

    values: dict[str, float] = {}
    for name, spec in expected.items():
        if name not in ms.data:
            raise ValidationError(f'{spec.label} ("{name}") is missing from data.', name)
        q = ms.data[name]
        if q.unit != spec.unit:
            raise ValidationError(
                f'"{name}" must be in {spec.unit}, got {q.unit}. Convert units before sending.',
                name,
            )
        values[spec.key] = q.value

    result = run_model(model, values)
    origin = ms.evidence.get("origin", "user_supplied")
    measured = bool(ms.evidence.get("measured", False))
    result["problem_id"] = ms.problem_id
    result["ms_sha256"] = canonical_sha256(ms)
    result["requested_outputs"] = list(ms.outputs)
    result["evidence"] = {"origin": origin, "measured": measured}
    result["status"] = STATUS_SIMULATED if not measured else "MEASURED_INPUTS_UNVERIFIED"
    return result


def structure_from_run(model: Model, inputs: dict[str, float], problem_id: str) -> MathematicalStructure:
    """Build the MS record for a run, so every executed problem has a typed, hashable contract."""
    return MathematicalStructure(
        schema_version="1.0",
        problem_id=problem_id,
        model_id=model.id,
        data={(s.ms_key or s.key): Quantity(value=inputs[s.key], unit=s.unit) for s in model.inputs},
        equations=list(model.equations),
        outputs=[o.key for o in model.outputs],
        assumptions=list(model.assumptions),
        evidence={"origin": "user_supplied", "measured": False},
        identifiability=dict(model.identifiability),
    )
