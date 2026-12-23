"""Registry of qualified models. A model is only available once it is listed here."""

from dataclasses import dataclass
from typing import Any

from agx.core.specs import Model, ValidationError
from agx.models.cooling import COOLING
from agx.models.cycling import CYCLING
from agx.models.dc_bus import DC_BUS
from agx.models.drone import DRONE
from agx.models.horizon import HORIZON
from agx.models.pump import PUMP

MODELS: tuple[Model, ...] = (DC_BUS, CYCLING, COOLING, DRONE, HORIZON, PUMP)
_BY_ID = {m.id: m for m in MODELS}


def get_model(model_id: str) -> Model:
    try:
        return _BY_ID[model_id]
    except KeyError:
        raise ValidationError(f'Unknown model "{model_id}".', "model_id") from None


@dataclass(frozen=True)
class Domain:
    """A named grouping of qualified models, used to narrow a client's problem before it
    is read. Choosing a domain is a hint, not a guess: it only ever restricts which models
    the interpreter may propose, never which values it reports."""

    id: str
    name: str
    summary: str
    model_ids: tuple[str, ...]

    def info(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "summary": self.summary,
            "models": [{"id": m.id, "name": m.name, "summary": m.summary} for m in self.models()],
        }

    def models(self) -> tuple[Model, ...]:
        return tuple(get_model(mid) for mid in self.model_ids)


DOMAINS: tuple[Domain, ...] = (
    Domain(
        id="hvac",
        name="HVAC & Cooling",
        summary="Compressor duty cycles and cooling system efficiency.",
        model_ids=(CYCLING.id, COOLING.id),
    ),
    Domain(
        id="power",
        name="Power Systems",
        summary="Energy and power transients on DC buses and capacitor banks.",
        model_ids=(DC_BUS.id,),
    ),
    Domain(
        id="aerospace",
        name="Aerospace & Drones",
        summary="Rotorcraft thrust and hover balance.",
        model_ids=(DRONE.id,),
    ),
    Domain(
        id="surveillance",
        name="Aviation Surveillance",
        summary="Radio line-of-sight coverage for aircraft receivers.",
        model_ids=(HORIZON.id,),
    ),
    Domain(
        id="fluids",
        name="Pumps & Fluid Systems",
        summary="Pump and variable-frequency-drive affinity laws.",
        model_ids=(PUMP.id,),
    ),
)
_DOMAIN_BY_ID = {d.id: d for d in DOMAINS}


def get_domain(domain_id: str) -> Domain:
    try:
        return _DOMAIN_BY_ID[domain_id]
    except KeyError:
        raise ValidationError(f'Unknown domain "{domain_id}".', "domain_id") from None


def models_for_domain(domain_id: str | None) -> tuple[Model, ...]:
    """All models, or only those in `domain_id` when one is given."""
    return MODELS if domain_id is None else get_domain(domain_id).models()
