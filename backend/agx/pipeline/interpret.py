"""Step 1 of the pipeline: understand the problem.

An interpreter reads a problem statement (and optional files) and PROPOSES which qualified
model fits and which input values the evidence states. It never calculates anything and it
can only choose from the registry. A person reviews every proposal before anything runs.

Two interpreters:
- rules (default, free, no API key): keyword routing plus unit-aware number finding, with
  files read locally (text, PDF, and photos through offline OCR if installed)
- llm (optional, needs ANTHROPIC_API_KEY): a language model fills the same form"""

from __future__ import annotations

import os
import re
from dataclasses import asdict, dataclass, field
from typing import Any

from agx.models import MODELS, models_for_domain
from agx.pipeline import files as filereader
from agx.pipeline import units


@dataclass
class Attachment:
    filename: str
    content_type: str
    data: bytes


@dataclass
class Extracted:
    value: float
    unit: str | None
    source_text: str | None = None
    note: str | None = None  # e.g. "converted from ft"


@dataclass
class Proposal:
    interpreter: str  # "llm" or "rules"
    model_id: str | None  # None means no qualified model fits: capture for custom assessment
    values: dict[str, Extracted]
    missing: list[str]
    rationale: str
    warnings: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


# --- Rule-based interpreter: free, works offline, no AI -------------------------------------

_KEYWORDS: dict[str, tuple[str, ...]] = {
    "ideal_capacitor_endpoint_v1": ("dc bus", "capacitor", "bus voltage", "capacitance", "voltage drop", "voltage sag"),
    "cycling_v1": ("compressor", "short cycl", "cycling", "shuts down", "runs for", "duty cycle"),
    "cooling_cop_v1": ("cooling capacity", "cop", "airflow", "coil", "tons", "air conditioner", "chiller"),
    "drone_hover_v1": ("drone", "quadcopter", "rotor", "hover", "thrust", "uav"),
    "radio_horizon_v1": ("ads-b", "adsb", "mlat", "radio horizon", "antenna", "receiver coverage", "aircraft"),
    "pump_affinity_v1": ("pump", "vfd", "variable frequency", "affinity", "drive frequency"),
}

_NUM = units.NUM


def _put(out: dict[str, Extracted], key: str, q: units.Quantity | None, target: str) -> None:
    if q is not None and key not in out:
        note = f"converted from {q.converted_from}" if q.converted_from else None
        out[key] = Extracted(q.value, target, q.text, note)


def _extract_dc_bus(text: str) -> dict[str, Extracted]:
    out: dict[str, Extracted] = {}
    m = re.search(
        rf"from\s+(?P<a>{_NUM})\s*(?P<ua>[A-Za-zµμ]*)\s+(?:down\s+|up\s+)?to\s+(?P<b>{_NUM})\s*(?P<ub>[A-Za-zµμ]*)",
        text, flags=re.IGNORECASE)
    if m:
        unit = next((u for u in (m["ub"], m["ua"]) if u and units.convert(1, u, "V") is not None), None)
        if unit:
            ua = m["ua"] if m["ua"] and units.convert(1, m["ua"], "V") is not None else unit
            for key, num, u in (("v0_v", m["a"], ua), ("vf_v", m["b"], unit)):
                value = units.convert(float(num.replace(",", "")), u, "V")
                note = f"converted from {u}" if u != "V" else None
                out[key] = Extracted(value, "V", f"{num} {u}", note)
    _put(out, "c_f", next(iter(units.find_quantities(text, "F")), None), "F")
    _put(out, "dt_s", units.near_keyword(text, "s", ["in", "over", "within", "during", "after", "lasting", "for"]), "s")
    return out


def _extract_cycling(text: str) -> dict[str, Extracted]:
    out: dict[str, Extracted] = {}
    taken: set[int] = set()
    _put(out, "on_min", units.near_keyword(
        text, "min", ["runs for", "runs", "running for", "running", "turns on for", "stays on for", "on for", "on"], taken), "min")
    _put(out, "off_min", units.near_keyword(
        text, "min", ["shuts down for", "shuts off for", "shuts down", "shuts off", "off for", "off",
                      "stops for", "stops", "rests for", "idle for", "idle"], taken), "min")
    kw = units.near_keyword(text, "kW", ["draws", "draw", "uses", "consumes", "power", "input", "rated", "consumption"])
    _put(out, "kw", kw or next(iter(units.find_quantities(text, "kW")), None), "kW")
    return out


def _extract_cooling(text: str) -> dict[str, Extracted]:
    out: dict[str, Extracted] = {}
    m = re.search(rf"(?P<n>{_NUM})\s*kg\s*/\s*s\b", text, flags=re.IGNORECASE)
    if m:
        out["mdot_kg_s"] = Extracted(float(m["n"].replace(",", "")), "kg/s", m.group(0))
    m = re.search(rf"(?P<n>{_NUM})\s*J\s*/\s*\(?\s*kg\s*[*·.\- ]?\s*K\s*\)?", text, flags=re.IGNORECASE)
    if m:
        out["cp_j_kgk"] = Extracted(float(m["n"].replace(",", "")), "J/(kg*K)", m.group(0))
    _put(out, "delta_t_k", units.near_keyword(
        text, "K", ["temperature drop", "drop of", "drop", "difference", "delta", "ΔT", "dT", "cools by", "cooled by", "across"]), "K")
    _put(out, "electric_w", units.near_keyword(
        text, "W", ["electrical input", "electric input", "electrical power", "electric power", "input power",
                    "draws", "consumes", "uses", "input"]), "W")
    return out


def _extract_drone(text: str) -> dict[str, Extracted]:
    out: dict[str, Extracted] = {}
    m = re.search(rf"(?P<n>{_NUM})\s*rpm\b", text, flags=re.IGNORECASE)
    if m:
        out["rpm"] = Extracted(float(m["n"].replace(",", "")), "RPM", m.group(0))
    q = units.near_keyword(text, "kg", ["weighs", "weighing", "weight", "mass"]) or next(iter(units.find_quantities(text, "kg")), None)
    _put(out, "mass_kg", q, "kg")
    return out


def _extract_horizon(text: str) -> dict[str, Extracted]:
    out: dict[str, Extracted] = {}
    taken: set[int] = set()
    _put(out, "aircraft_m", units.near_keyword(
        text, "m", ["altitude", "flying at", "flying", "cruising at", "cruise", "at an altitude of"], taken), "m")
    _put(out, "station_m", units.near_keyword(
        text, "m", ["antenna", "mast", "tower", "receiver", "station", "mounted"], taken), "m")
    return out


def _extract_pump(text: str) -> dict[str, Extracted]:
    out: dict[str, Extracted] = {}
    _put(out, "freq_hz", next(iter(units.find_quantities(text, "Hz")), None), "Hz")
    return out


_EXTRACTORS = {
    "ideal_capacitor_endpoint_v1": _extract_dc_bus,
    "cycling_v1": _extract_cycling,
    "cooling_cop_v1": _extract_cooling,
    "drone_hover_v1": _extract_drone,
    "radio_horizon_v1": _extract_horizon,
    "pump_affinity_v1": _extract_pump,
}


def read_attachments(attachments: list[Attachment]) -> tuple[str, list[str]]:
    """Plain text from every readable file (no AI), plus warnings for anything that was not."""
    chunks: list[str] = []
    warnings: list[str] = []
    for a in attachments:
        text, w = filereader.extract_text(a.filename, a.content_type, a.data)
        warnings.extend(w)
        if text.strip():
            chunks.append(text)
    return "\n".join(chunks), warnings


def rules_interpret(
    text: str, attachments: list[Attachment] | None = None, domain_id: str | None = None,
) -> Proposal:
    file_text, warnings = read_attachments(attachments or [])
    combined = "\n".join(t for t in (text, file_text) if t.strip())
    lowered = combined.lower()
    candidate_ids = {m.id for m in models_for_domain(domain_id)}
    scores = {mid: sum(lowered.count(k) for k in kws) for mid, kws in _KEYWORDS.items() if mid in candidate_ids}
    best_id, best = max(scores.items(), key=lambda kv: kv[1], default=(None, 0))
    if not best_id or best == 0:
        rationale = (
            "No qualified model in this domain matches this problem. It can be captured for custom assessment."
            if domain_id
            else "No qualified model matches this problem. It can be captured for custom assessment."
        )
        return Proposal(
            interpreter="rules", model_id=None, values={}, missing=[], rationale=rationale, warnings=warnings,
        )
    model = next(m for m in MODELS if m.id == best_id)
    values = _EXTRACTORS[best_id](combined)
    missing = [i.key for i in model.inputs if i.key not in values]
    return Proposal(
        interpreter="rules", model_id=best_id, values=values, missing=missing,
        rationale=f"Keywords in the statement point to: {model.name}.",
        warnings=warnings,
    )


def propose_for_model(model_id: str, text: str, attachments: list[Attachment] | None = None) -> Proposal:
    """The model is already known (chosen through guided sector/equipment selection, not read
    from the problem statement), so no routing is needed. Only reads whatever values the
    evidence, if any, states for it; the caller has already validated `model_id`."""
    model = next(m for m in MODELS if m.id == model_id)
    file_text, warnings = read_attachments(attachments or [])
    combined = "\n".join(t for t in (text, file_text) if t.strip())
    values = _EXTRACTORS[model_id](combined) if combined.strip() else {}
    missing = [i.key for i in model.inputs if i.key not in values]
    return Proposal(
        interpreter="rules", model_id=model_id, values=values, missing=missing,
        rationale=f"{model.name} was chosen directly from the guided selection.",
        warnings=warnings,
    )


def interpreter_mode() -> str:
    """'llm' when an API key is configured and the SDK is installed, else 'rules'."""
    if not os.environ.get("ANTHROPIC_API_KEY"):
        return "rules"
    try:
        import anthropic  # noqa: F401
    except ImportError:
        return "rules"
    return "llm"


def capabilities() -> dict[str, Any]:
    mode = interpreter_mode()
    images = "ai" if mode == "llm" else ("ocr" if filereader.ocr_available() else None)
    return {"interpreter": mode, "reads_images": images, "reads_pdf": True, "reads_text": True}


def interpret(
    text: str, attachments: list[Attachment] | None = None, domain_id: str | None = None,
) -> Proposal:
    """Use the AI interpreter when enabled, falling back to the free reader if it is unavailable.
    When `domain_id` is given, only models in that domain may be proposed."""
    attachments = attachments or []
    if interpreter_mode() == "llm":
        from agx.pipeline.llm import LLMInterpreter

        try:
            return LLMInterpreter().propose(text, attachments, domain_id=domain_id)
        except Exception:  # network, quota, bad key: never block the user
            proposal = rules_interpret(text, attachments, domain_id=domain_id)
            proposal.warnings.insert(0, "The AI interpreter was unavailable, so the built-in reader was used.")
            return proposal
    return rules_interpret(text, attachments, domain_id=domain_id)
