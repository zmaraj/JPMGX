"""Model contract: every calculation model declares its inputs, outputs, equations
and limits, so results are traceable and inputs are validated the same way everywhere."""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from math import isclose, isfinite
from typing import Any, Callable, Literal

STATUS_SIMULATED = "SIMULATED_FROM_SUPPLIED_INPUTS"


class ValidationError(ValueError):
    """Bad input or unknown model. Carries the offending field name when known."""

    def __init__(self, message: str, field: str | None = None):
        super().__init__(message)
        self.message = message
        self.field = field


@dataclass(frozen=True)
class Check:
    """One verification check on a result. A failed 'fail' check blocks approval."""

    name: str
    passed: bool
    detail: str
    severity: Literal["fail", "warn"] = "fail"


def close(a: float, b: float) -> bool:
    """Numeric agreement for recomputation checks."""
    return isclose(a, b, rel_tol=1e-9, abs_tol=1e-9)


@dataclass(frozen=True)
class InputSpec:
    key: str
    label: str
    unit: str
    min: float
    max: float
    default: float
    #: True when the minimum itself is not allowed (e.g. capacitance must be > 0).
    min_exclusive: bool = False
    #: Name used for this quantity in a Mathematical Structure's data block.
    ms_key: str | None = None

    def describe(self) -> str:
        lo = ">" if self.min_exclusive else ">="
        return f"{self.label} must be {lo} {self.min:g} and <= {self.max:g} {self.unit}."


@dataclass(frozen=True)
class OutputSpec:
    key: str
    label: str
    unit: str
    decimals: int = 2
    kind: Literal["number", "text"] = "number"


@dataclass(frozen=True)
class Model:
    id: str
    version: str
    name: str
    summary: str
    inputs: tuple[InputSpec, ...]
    outputs: tuple[OutputSpec, ...]
    equations: tuple[str, ...]
    assumptions: tuple[str, ...]
    not_inferred: str
    evidence_needed: str
    solver: Callable[..., dict[str, Any]] = field(repr=False, compare=False)
    #: Independent recomputation and sanity checks: (inputs, outputs) -> checks.
    verify: Callable[[dict[str, float], dict[str, Any]], list[Check]] | None = field(
        default=None, repr=False, compare=False
    )
    #: Which requested quantities the supplied evidence can actually determine.
    identifiability: dict[str, bool] = field(default_factory=dict)

    def info(self) -> dict[str, Any]:
        """Description safe to send to a client (no functions)."""
        return {
            "id": self.id,
            "version": self.version,
            "name": self.name,
            "summary": self.summary,
            "inputs": [vars(i) for i in self.inputs],
            "outputs": [vars(o) for o in self.outputs],
            "equations": list(self.equations),
            "assumptions": list(self.assumptions),
            "not_inferred": self.not_inferred,
            "evidence_needed": self.evidence_needed,
            "identifiability": dict(self.identifiability),
        }


def validate_inputs(model: Model, raw: Any) -> dict[str, float]:
    """Every declared input must be present, a finite number, and inside its range."""
    if not isinstance(raw, dict):
        raise ValidationError("Inputs must be an object.")
    clean: dict[str, float] = {}
    for spec in model.inputs:
        value = raw.get(spec.key)
        if value is None:
            raise ValidationError(f"{spec.label} is required.", spec.key)
        # bool is a subclass of int in Python; never accept True/False as a number.
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValidationError(f"{spec.label} must be a number.", spec.key)
        value = float(value)
        if not isfinite(value):
            raise ValidationError(f"{spec.label} must be a finite number.", spec.key)
        too_low = value <= spec.min if spec.min_exclusive else value < spec.min
        if too_low or value > spec.max:
            raise ValidationError(spec.describe(), spec.key)
        clean[spec.key] = value
    unknown = set(raw) - {s.key for s in model.inputs}
    if unknown:
        raise ValidationError(f"Unexpected input: {sorted(unknown)[0]}.", sorted(unknown)[0])
    return clean


def verify_result(model: Model, inputs: dict[str, float], outputs: dict[str, Any]) -> dict[str, Any]:
    """Run the generic and model-specific checks. These test internal consistency only.
    They are not independent engineering validation."""
    numeric = [v for v in outputs.values() if isinstance(v, (int, float))]
    checks = [
        Check(
            "all numeric outputs are finite",
            all(isfinite(v) for v in numeric),
            f"{len(numeric)} numeric outputs checked",
        )
    ]
    if model.verify is not None:
        checks.extend(model.verify(inputs, outputs))
    return {
        "passed": all(c.passed for c in checks if c.severity == "fail"),
        "scope": "internal consistency of the calculation; not independent engineering validation",
        "checks": [asdict(c) for c in checks],
    }


def run_model(model: Model, raw_inputs: Any) -> dict[str, Any]:
    """Validate, solve, verify, and return the result with its provenance."""
    inputs = validate_inputs(model, raw_inputs)
    outputs = model.solver(**inputs)
    return {
        "model_id": model.id,
        "model_version": model.version,
        "inputs": inputs,
        "outputs": outputs,
        "verification": verify_result(model, inputs, outputs),
        "identifiability": dict(model.identifiability),
        "evidence": {"origin": "user_supplied", "measured": False},
        "status": STATUS_SIMULATED,
    }
