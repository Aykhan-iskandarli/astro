"""Composite chart (midpoint method): each point and house cusp is the shorter-arc midpoint of the two
natal positions. Calculated by kerykeion's CompositeSubjectFactory, then shaped like a natal chart."""
from __future__ import annotations

import warnings
from datetime import time

from ..common.birth import BirthData, HouseSystem, resolve_utc
from . import natal

from kerykeion import CompositeSubjectFactory  # noqa: E402

MODULE_ID = "western.composite"
MODULE_VERSION = "0.1.0"
SKIP = {"partOfFortune"}


def calculate(birth: BirthData, partner: BirthData, house_system: HouseSystem = "P") -> dict:
    subjects = [natal.build_subject(b, resolve_utc(b.date, b.time or time(12, 0), b.timezone).utc, house_system)
                for b in (birth, partner)]
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        comp = CompositeSubjectFactory(subjects[0], subjects[1]).get_midpoint_composite_subject_model()
    raw = {}
    for pid, attr, _ in natal.POINTS:
        p = getattr(comp, attr, None)
        if p is not None and pid not in SKIP:
            raw[pid] = (p.abs_pos, None, False)
    time_known = not (birth.time_unknown or partner.time_unknown)
    cusps = [getattr(comp, f"{h}_house").abs_pos for h in natal.HOUSE_ATTRS] if time_known else None
    angles = None
    if time_known:
        angles = {aid: getattr(comp, attr).abs_pos for aid, attr in natal.ANGLES}
    return {
        "module": MODULE_ID,
        "meta": {"engineVersion": MODULE_VERSION, "method": "midpoint", "timeUnknown": not time_known},
        "input": {"name": " & ".join(n for n in (birth.name, partner.name) if n) or None},
        **natal.assemble(raw, cusps, angles),
    }


# --- The couple's year: transits to the composite chart ------------------------------------------------------------
TIMELINE_TARGETS = ["sun", "moon", "venus", "mars", "jupiter", "saturn"]
TIMELINE_TRANSITING = ["jupiter", "saturn", "uranus", "neptune", "pluto"]
MAX_DAYS = 400


def timeline(birth: BirthData, partner: BirthData, start, days: int = 365, house_system: HouseSystem = "P") -> dict:
    """Exact aspects of the slow planets to the composite points (and the composite Ascendant/MC when both birth
    times are known) from `start` for `days`: the dates when the relationship as a whole is touched."""
    from datetime import datetime, timezone
    from ..sky.common import iso_from_jd, jd_of, longitude
    from .timeline import ASPECTS, _exact_times

    if not 1 <= days <= MAX_DAYS:
        raise ValueError(f"days must be between 1 and {MAX_DAYS}")
    chart = calculate(birth, partner, house_system=house_system)
    targets = {p["id"]: p["longitude"] for p in chart["points"] if p["id"] in TIMELINE_TARGETS}
    if chart["angles"]:
        targets.update({a: chart["angles"][a]["longitude"] for a in ("asc", "mc")})
    jd0 = jd_of(datetime(start.year, start.month, start.day, tzinfo=timezone.utc))
    events = []
    for pid in TIMELINE_TRANSITING:
        for tid, tlon in targets.items():
            for name, angle in ASPECTS.items():
                for jd in _exact_times(pid, tlon, angle, jd0, days):
                    events.append({"transit": pid, "composite": tid, "aspect": name, "at": iso_from_jd(jd),
                                   "retrograde": longitude(pid, jd)[1] < 0, "_jd": jd})
    events.sort(key=lambda e: e["_jd"])
    for e in events:
        del e["_jd"]
    return {"module": MODULE_ID, "kind": "timeline",
            "meta": {"engineVersion": MODULE_VERSION, "timeUnknown": chart["meta"]["timeUnknown"],
                     "transiting": TIMELINE_TRANSITING},
            "start": start.isoformat(), "days": days, "events": events}
