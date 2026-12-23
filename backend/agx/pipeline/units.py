"""Unit-aware number finding for the keyless interpreter.

Finds quantities like "35,000 ft" or "20 mF" in text and converts them to the unit a model
needs. Conversion is plain multiplication by a published factor. Anything it cannot place
with confidence is left for the person to enter."""

from __future__ import annotations

import re
from dataclasses import dataclass

NUM = r"\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?"

# target unit -> [(written form, factor to the target, case-sensitive)]
_UNITS: dict[str, list[tuple[str, float, bool]]] = {
    "V": [("kV", 1000, True), ("mV", 1e-3, True), ("V", 1, True), ("volts", 1, False), ("volt", 1, False)],
    "F": [("mF", 1e-3, True), ("uF", 1e-6, True), ("µF", 1e-6, True), ("μF", 1e-6, True),
          ("F", 1, True), ("farads", 1, False), ("farad", 1, False)],
    "s": [("milliseconds", 1e-3, False), ("millisecond", 1e-3, False), ("ms", 1e-3, False),
          ("seconds", 1, False), ("second", 1, False), ("secs", 1, False), ("sec", 1, False), ("s", 1, False),
          ("minutes", 60, False), ("minute", 60, False), ("mins", 60, False), ("min", 60, False)],
    "min": [("minutes", 1, False), ("minute", 1, False), ("mins", 1, False), ("min", 1, False),
            ("seconds", 1 / 60, False), ("second", 1 / 60, False), ("secs", 1 / 60, False),
            ("sec", 1 / 60, False), ("s", 1 / 60, False),
            ("hours", 60, False), ("hour", 60, False), ("hrs", 60, False), ("hr", 60, False), ("h", 60, False)],
    "kW": [("kW", 1, False), ("MW", 1000, True), ("W", 1e-3, True)],
    "W": [("kW", 1000, False), ("MW", 1e6, True), ("W", 1, True)],
    "m": [("kilometers", 1000, False), ("kilometres", 1000, False), ("km", 1000, False),
          ("meters", 1, False), ("metres", 1, False), ("meter", 1, False), ("metre", 1, False),
          ("feet", 0.3048, False), ("foot", 0.3048, False), ("ft", 0.3048, False), ("m", 1, False)],
    "kg": [("kg", 1, False), ("kilograms", 1, False), ("kilogram", 1, False),
           ("pounds", 0.45359237, False), ("pound", 0.45359237, False), ("lbs", 0.45359237, False),
           ("lb", 0.45359237, False), ("grams", 1e-3, False), ("g", 1e-3, False)],
    "K": [("°C", 1, False), ("° C", 1, False), ("degrees C", 1, False), ("degC", 1, False), ("K", 1, True),
          ("°F", 5 / 9, False), ("° F", 5 / 9, False), ("degrees F", 5 / 9, False)],
    "Hz": [("kHz", 1000, False), ("Hz", 1, False), ("hertz", 1, False)],
}


@dataclass
class Quantity:
    value: float  # in the target unit
    text: str  # exactly what was written, for the person to check
    converted_from: str | None  # e.g. "ft" when a conversion was applied
    start: int
    end: int


def _compile(target: str) -> tuple[re.Pattern[str], re.Pattern[str]]:
    """Two patterns: case-sensitive forms and case-insensitive forms."""
    cs = [re.escape(u) for u, _, c in sorted(_UNITS[target], key=lambda x: -len(x[0])) if c]
    ci = [re.escape(u) for u, _, c in sorted(_UNITS[target], key=lambda x: -len(x[0])) if not c]
    tail = r"(?![A-Za-z])"
    cs_re = re.compile(rf"(?P<num>{NUM})\s*(?P<unit>{'|'.join(cs) or '(?!)'}){tail}")
    ci_re = re.compile(rf"(?P<num>{NUM})\s*(?P<unit>{'|'.join(ci) or '(?!)'}){tail}", re.IGNORECASE)
    return cs_re, ci_re


_COMPILED = {t: _compile(t) for t in _UNITS}


def _factor(target: str, unit: str) -> float:
    for u, f, c in _UNITS[target]:
        if (u == unit) if c else (u.lower() == unit.lower()):
            return f
    raise KeyError(unit)


def convert(value: float, unit: str, target: str) -> float | None:
    """Convert a value written in `unit` to `target`, or None if the unit is not recognised."""
    unit = unit.strip()
    for u, f, c in _UNITS[target]:
        if (u == unit) if c else (u.lower() == unit.lower()):
            return value * f
    return None


def find_quantities(text: str, target: str) -> list[Quantity]:
    """Every number-with-unit in the text that can be expressed in the target unit, in order."""
    found: dict[int, Quantity] = {}
    for pattern in _COMPILED[target]:
        for m in pattern.finditer(text):
            unit = m.group("unit")
            try:
                factor = _factor(target, unit)
            except KeyError:
                continue
            value = float(m.group("num").replace(",", "")) * factor
            if m.start() not in found:
                found[m.start()] = Quantity(
                    value=value, text=m.group(0), start=m.start(), end=m.end(),
                    converted_from=unit if abs(factor - 1) > 1e-12 else None,
                )
    return [found[k] for k in sorted(found)]


def near_keyword(text: str, target: str, keywords: list[str], taken: set[int] | None = None) -> Quantity | None:
    """A quantity written just after (or just before) one of the keywords, within the same clause."""
    taken = taken if taken is not None else set()
    kw = r"\b(?:" + "|".join(re.escape(k) for k in sorted(keywords, key=len, reverse=True)) + r")\b"
    quantities = [q for q in find_quantities(text, target) if q.start not in taken]
    best: tuple[int, Quantity] | None = None
    for m in re.finditer(kw, text, flags=re.IGNORECASE):
        for q in quantities:
            if q.start >= m.end():
                gap = text[m.end():q.start]
            elif q.end <= m.start():
                gap = text[q.end:m.start()]
            else:
                continue
            if len(gap) <= 40 and not re.search(r"[.;\n]", gap) and not re.search(r"\d", gap):
                dist = len(gap)
                if best is None or dist < best[0]:
                    best = (dist, q)
    if best:
        taken.add(best[1].start)
        return best[1]
    return None
