"""Astra API: thin HTTP layer over astra_engine. Stateless — birth data is never stored or logged."""
from __future__ import annotations

import os
from datetime import date as Date, datetime as DateTime, time as Time, timezone as TimeZone
from typing import Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import BaseModel, ConfigDict, Field, ValidationError
from pydantic.alias_generators import to_camel

from astra_engine import MODULES, SKY, BirthData
from astra_engine._backend import LIBRARY_VERSION
from astra_engine.chinese import bazi as bazi_module
from astra_engine.other import systems as other_systems
from astra_engine.vedic import match as vedic_match
from astra_engine.numerology import core as numerology_core

from .geo import load_index

CITIES_PATH = os.environ.get("ASTRA_CITIES_PATH", "/data/cities.json")
SOURCE_URL = os.environ.get("ASTRA_SOURCE_URL", "https://github.com/Aykhan-iskandarli/astro")  # AGPL §13

app = FastAPI(title="Astra API", version="0.1.0", docs_url="/api/docs", openapi_url="/api/openapi.json")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o for o in os.environ.get("ASTRA_CORS_ORIGINS", "").split(",") if o],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class NatalRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    name: str | None = Field(default=None, max_length=80)
    date: Date
    time: Time | None = None
    latitude: float
    longitude: float
    timezone: str
    place: str | None = Field(default=None, max_length=160)
    house_system: Literal["P", "K", "W", "A"] = "P"


class TransitRequest(NatalRequest):
    at: DateTime | None = None  # ISO 8601; naive values are treated as UTC; default: now


class SynastryRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    first: NatalRequest
    second: NatalRequest
    house_system: Literal["P", "K", "W", "A"] = "P"


def _birth(req: NatalRequest) -> BirthData:
    try:
        return BirthData(**req.model_dump(include={"name", "date", "time", "latitude", "longitude", "timezone",
                                                   "place"}))
    except ValidationError as e:
        raise HTTPException(status_code=422, detail=[err["msg"] for err in e.errors()]) from e


class BaziRequest(NatalRequest):
    gender: Literal["male", "female"] = "male"


class BaziYearsRequest(BaziRequest):
    start_year: int = Field(default=2027, ge=1900, le=2090)
    years: int = Field(default=5, ge=1, le=30)


class PlaceInput(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    timezone: str
    name: str | None = Field(default=None, max_length=160)


class ReturnRequest(NatalRequest):
    kind: Literal["solar", "lunar"] = "solar"
    year: int | None = Field(default=None, ge=1800, le=2998)
    after: Date | None = None
    relocate: PlaceInput | None = None


class ProgressionRequest(NatalRequest):
    target: DateTime | None = None


class AstrocartographyRequest(NatalRequest):
    probe: PlaceInput | None = None  # optional place to list the lines passing near it


class TimelineRequest(NatalRequest):
    start: Date | None = None
    days: int = Field(default=365, ge=1, le=400)
    fast: bool = False  # also the Sun, Mercury and Venus (for days and weeks)


class LifelineRequest(NatalRequest):
    start: Date | None = None
    years: int = Field(default=15, ge=1, le=30)


class RetrogradesRequest(NatalRequest):
    start: Date | None = None
    days: int = Field(default=365, ge=1, le=800)


class YearRequest(NatalRequest):
    year: int | None = Field(default=None, ge=1800, le=2998)


class MoonDayRequest(NatalRequest):
    start: DateTime | None = None  # ISO 8601; naive values are treated as UTC; default: now
    hours: int = Field(default=24, ge=1, le=72)


class MoonLunationsRequest(NatalRequest):
    start: Date | None = None
    days: int = Field(default=90, ge=1, le=400)


class LifetimeRequest(NatalRequest):
    gender: Literal["male", "female"] = "male"


class TransformationsRequest(NatalRequest):
    start_year: int | None = Field(default=None, ge=1800, le=2960)
    years: int = Field(default=5, ge=1, le=30)


class RectificationRequest(NatalRequest):
    events: list[Date] = Field(min_length=1, max_length=12)
    window_start: Time | None = None
    window_end: Time | None = None


class ElectionalRequest(NatalRequest):
    start: Date | None = None
    days: int = Field(default=30, ge=1, le=62)
    viewer_timezone: str = "UTC"  # the time zone in which the days are cut (not the birth time zone)


class NumerologyRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    full_name: str | None = Field(default=None, max_length=120)
    date: Date


class NumerologyPerson(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    full_name: str | None = Field(default=None, max_length=120)
    date: Date


class NumerologyCompatibilityRequest(BaseModel):
    first: NumerologyPerson
    second: NumerologyPerson


class NameAnalysisRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    full_name: str = Field(min_length=1, max_length=120)
    date: Date | None = None


class ChineseCompatibilityRequest(BaseModel):
    first: Date
    second: Date


class GunaMilanRequest(BaseModel):
    groom: NatalRequest
    bride: NatalRequest


class OtherSystemsRequest(BaseModel):
    date: Date
    gender: Literal["male", "female"] = "male"


class CyclesRequest(NatalRequest):
    on: Date | None = None  # default: today


class DestinyMatrixRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    name: str | None = Field(default=None, max_length=80)
    date: Date


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "library": LIBRARY_VERSION, "modules": sorted(MODULES), "source": SOURCE_URL}


@app.get("/api/places")
def places(q: str = Query(min_length=2, max_length=80), limit: int = Query(8, ge=1, le=20)) -> list[dict]:
    return load_index(CITIES_PATH).search(q, limit)


@app.post("/api/charts/natal")
def natal_chart(req: NatalRequest) -> dict:
    try:
        birth = BirthData(**req.model_dump(exclude={"house_system"}))
    except ValidationError as e:
        raise HTTPException(status_code=422, detail=[err["msg"] for err in e.errors()]) from e
    return MODULES["western.natal"].calculate(birth, house_system=req.house_system)


@app.post("/api/charts/destiny-matrix")
def destiny_matrix(req: DestinyMatrixRequest) -> dict:
    # Only the birth date matters; place/time fields are filled with neutral values for BirthData
    try:
        birth = BirthData(name=req.name, date=req.date, latitude=0, longitude=0, timezone="UTC")
    except ValidationError as e:
        raise HTTPException(status_code=422, detail=[err["msg"] for err in e.errors()]) from e
    return MODULES["destiny.matrix"].calculate(birth)


@app.post("/api/charts/transits")
def transit_chart(req: TransitRequest) -> dict:
    at = req.at
    if at is not None and at.tzinfo is None:
        at = at.replace(tzinfo=TimeZone.utc)
    if at is not None and not 1800 <= at.year <= 2999:
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    return MODULES["western.transits"].calculate(_birth(req), at=at, house_system=req.house_system)


@app.post("/api/charts/synastry")
def synastry_chart(req: SynastryRequest) -> dict:
    return MODULES["western.synastry"].calculate(_birth(req.first), _birth(req.second),
                                                 house_system=req.house_system)


@app.post("/api/charts/vedic")
def vedic_chart(req: NatalRequest) -> dict:
    return MODULES["vedic.chart"].calculate(_birth(req))


@app.post("/api/numerology")
def numerology(req: NumerologyRequest) -> dict:
    try:
        birth = BirthData(date=req.date, latitude=0, longitude=0, timezone="UTC")
    except ValidationError as e:
        raise HTTPException(status_code=422, detail=[err["msg"] for err in e.errors()]) from e
    return MODULES["numerology.core"].calculate(birth, full_name=req.full_name)


@app.post("/api/numerology/name")
def name_analysis(req: NameAnalysisRequest) -> dict:
    """Name analysis from the full name alone; the birth date is optional (adds life path and maturity)."""
    if req.date is not None and not 1800 <= req.date.year <= 2999:
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    return numerology_core.name_analysis(req.full_name, req.date)


@app.post("/api/numerology/compatibility")
def numerology_compatibility(req: NumerologyCompatibilityRequest) -> dict:
    for p in (req.first, req.second):
        try:
            BirthData(date=p.date, latitude=0, longitude=0, timezone="UTC")
        except ValidationError as e:
            raise HTTPException(status_code=422, detail=[err["msg"] for err in e.errors()]) from e
    return numerology_core.compatibility((req.first.date, req.first.full_name), (req.second.date, req.second.full_name))


@app.post("/api/charts/cycles")
def life_cycles(req: CyclesRequest) -> dict:
    if req.on is not None and not 1800 <= req.on.year <= 2999:
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    return MODULES["western.cycles"].calculate(_birth(req), on=req.on)


@app.post("/api/charts/bazi")
def bazi_chart(req: BaziRequest) -> dict:
    return MODULES["chinese.bazi"].calculate(_birth(req), gender=req.gender)


@app.post("/api/charts/bazi-years")
def bazi_years(req: BaziYearsRequest) -> dict:
    return bazi_module.annual(_birth(req), gender=req.gender, start_year=req.start_year, years=req.years)


@app.post("/api/charts/returns")
def return_chart(req: ReturnRequest) -> dict:
    place = req.relocate.model_dump() if req.relocate else None
    if place:
        try:
            BirthData(date=req.date, latitude=place["latitude"], longitude=place["longitude"], timezone=place["timezone"])
        except ValidationError as e:
            raise HTTPException(status_code=422, detail=[err["msg"] for err in e.errors()]) from e
    return MODULES["western.returns"].calculate(_birth(req), kind=req.kind, year=req.year, after=req.after,
                                                place=place, house_system=req.house_system)


@app.post("/api/charts/progressions")
def progression_chart(req: ProgressionRequest) -> dict:
    target = req.target
    if target is not None and target.tzinfo is None:
        target = target.replace(tzinfo=TimeZone.utc)
    if target is not None and not 1800 <= target.year <= 2999:
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    return MODULES["western.progressions"].calculate(_birth(req), target=target, house_system=req.house_system)


@app.post("/api/charts/composite")
def composite_chart(req: SynastryRequest) -> dict:
    return MODULES["western.composite"].calculate(_birth(req.first), _birth(req.second),
                                                  house_system=req.house_system)


class CompositeTimelineRequest(SynastryRequest):
    start: Date | None = None
    days: int = Field(default=365, ge=1, le=400)


@app.post("/api/charts/composite-timeline")
def composite_timeline(req: CompositeTimelineRequest) -> dict:
    """The couple's year: exact transits of the slow planets to the composite chart. Nothing is stored."""
    from astra_engine.western import composite
    start = req.start or DateTime.now(TimeZone.utc).date()
    try:
        return composite.timeline(_birth(req.first), _birth(req.second), start, req.days, house_system=req.house_system)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=[str(e)]) from e


def _utc(at: DateTime | None) -> DateTime | None:
    if at is not None and at.tzinfo is None:
        at = at.replace(tzinfo=TimeZone.utc)
    if at is not None and not 1800 <= at.year <= 2999:
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    return at


@app.get("/api/sky")
def sky_now(at: DateTime | None = None) -> dict:
    """The sky at a moment (default: now). Not personal: no birth data involved."""
    return SKY["sky.now"].calculate(_utc(at))


@app.get("/api/sky/calendar")
def sky_calendar(start: Date, end: Date) -> dict:
    if not (1800 <= start.year and end.year <= 2999):
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    try:
        return SKY["sky.calendar"].calculate(start, end)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=[str(e)]) from e


@app.get("/api/sky/collective")
def sky_collective(year: int = Query(ge=1801, le=2997)) -> dict:
    """The collective sky of a year: slow planets' signs, their mutual aspects, eclipses, retrogrades. Not personal."""
    try:
        return SKY["sky.collective"].calculate(year)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=[str(e)]) from e


@app.get("/api/sky/moon")
def sky_moon(start: Date, end: Date, lat: float = Query(ge=-90, le=90), lon: float = Query(ge=-180, le=180),
             tz: str = Query(max_length=64)) -> dict:
    """Moon calendar for a place: lunar days (from moonrise), Moon sign, phase, void-of-course periods."""
    if not (1800 <= start.year and end.year <= 2999):
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    try:
        BirthData(date=start, latitude=lat, longitude=lon, timezone=tz)  # validates the IANA zone
        return SKY["sky.moon"].calculate(start, end, lat, lon, tz)
    except ValidationError as e:
        raise HTTPException(status_code=422, detail=[err["msg"] for err in e.errors()]) from e
    except ValueError as e:
        raise HTTPException(status_code=422, detail=[str(e)]) from e


@app.post("/api/chinese/compatibility")
def chinese_compatibility(req: ChineseCompatibilityRequest) -> dict:
    for d in (req.first, req.second):
        if not 1800 <= d.year <= 2999:
            raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    return bazi_module.compatibility(req.first, req.second)


@app.post("/api/charts/details")
def chart_details(req: NatalRequest) -> dict:
    """Declinations, antiscia, mutual receptions, dominants and prenatal eclipses."""
    return MODULES["western.details"].calculate(_birth(req))


@app.post("/api/charts/timing")
def chart_timing(req: CyclesRequest) -> dict:
    """Firdaria, zodiacal releasing and solar arc directions (for the date 'on', default today)."""
    if req.on is not None and not 1800 <= req.on.year <= 2999:
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    return MODULES["western.timing"].calculate(_birth(req), on=req.on)


@app.post("/api/charts/davison")
def davison_chart(req: SynastryRequest) -> dict:
    return MODULES["western.davison"].calculate(_birth(req.first), _birth(req.second), house_system=req.house_system)


@app.post("/api/charts/guna-milan")
def guna_milan(req: GunaMilanRequest) -> dict:
    return vedic_match.calculate(_birth(req.groom), _birth(req.bride))


@app.post("/api/other")
def other(req: OtherSystemsRequest) -> dict:
    """Tarot birth cards, Maya Tzolkin and Kua number from the birth date."""
    if not 1800 <= req.date.year <= 2999:
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    return other_systems.calculate(req.date, req.gender)


@app.get("/api/sky/day")
def sky_day(date: Date, lat: float = Query(ge=-66, le=66), lon: float = Query(ge=-180, le=180),
            tz: str = Query(max_length=64)) -> dict:
    """Planetary hours and Panchang for a day at a place (needs a sunrise, so polar latitudes are excluded)."""
    if not 1800 <= date.year <= 2999:
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    try:
        BirthData(date=date, latitude=lat, longitude=lon, timezone=tz)
    except ValidationError as e:
        raise HTTPException(status_code=422, detail=[err["msg"] for err in e.errors()]) from e
    return SKY["sky.day"].calculate(date, lat, lon, tz)


@app.post("/api/charts/timeline")
def transit_timeline(req: TimelineRequest) -> dict:
    if req.start is not None and not 1800 <= req.start.year <= 2998:
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    return MODULES["western.timeline"].calculate(_birth(req), start=req.start, days=req.days,
                                                 house_system=req.house_system, fast=req.fast)


@app.post("/api/charts/lifeline")
def lifeline(req: LifelineRequest) -> dict:
    """The natal house and sign of Jupiter-Pluto over the coming years, as dated segments."""
    if req.start is not None and not 1800 <= req.start.year <= 2960:
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2960"])
    return MODULES["western.forecast"].calculate(_birth(req), kind="lifeline", start=req.start, years=req.years,
                                                 house_system=req.house_system)


@app.post("/api/charts/retrogrades")
def retrograde_calendar(req: RetrogradesRequest) -> dict:
    """Retrograde periods with the natal house of each station."""
    if req.start is not None and not 1800 <= req.start.year <= 2998:
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    return MODULES["western.forecast"].calculate(_birth(req), kind="retrogrades", start=req.start, days=req.days,
                                                 house_system=req.house_system)


@app.post("/api/charts/year")
def year_forecast(req: YearRequest) -> dict:
    """One calendar year read in the natal chart (profections, solar return, transits by month, eclipses, ...)."""
    return MODULES["western.forecast"].calculate(_birth(req), kind="year", year=req.year,
                                                 house_system=req.house_system)


@app.post("/api/charts/moon-day")
def personal_moon_day(req: MoonDayRequest) -> dict:
    """The Moon's path through the natal chart: house and sign changes and exact aspects to natal points."""
    start = req.start
    if start is not None and start.tzinfo is None:
        start = start.replace(tzinfo=TimeZone.utc)
    if start is not None and not 1800 <= start.year <= 2998:
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    return MODULES["western.personalmoon"].calculate(_birth(req), kind="day", start=start, hours=req.hours,
                                                     house_system=req.house_system)


@app.post("/api/charts/moon-lunations")
def personal_moon_lunations(req: MoonLunationsRequest) -> dict:
    """Lunations and eclipses with the natal house and natal points they touch."""
    if req.start is not None and not 1800 <= req.start.year <= 2998:
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    return MODULES["western.personalmoon"].calculate(_birth(req), kind="lunations", start=req.start, days=req.days,
                                                     house_system=req.house_system)


@app.post("/api/charts/transformations")
def transformations(req: TransformationsRequest) -> dict:
    """Long transits of Jupiter-Pluto to the natal chart as episodes (all exact passes), over several years."""
    return MODULES["western.transformations"].calculate(_birth(req), start_year=req.start_year, years=req.years,
                                                        house_system=req.house_system)


@app.post("/api/charts/rectification")
def rectification(req: RectificationRequest) -> dict:
    """Candidate birth times of the birth day ranked by how well they fit the dated events. Nothing is stored."""
    try:
        return MODULES["western.rectification"].calculate(_birth(req), events=req.events, start=req.window_start,
                                                         end=req.window_end)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=[str(e)]) from e


@app.post("/api/charts/directions")
def directions(req: TransformationsRequest) -> dict:
    """Solar Arc hits and secondary-progression aspects and sign changes over several years."""
    return MODULES["western.directions"].calculate(_birth(req), start_year=req.start_year, years=req.years,
                                                   house_system=req.house_system)


@app.post("/api/charts/generation")
def generation(req: NatalRequest) -> dict:
    """How long Saturn, Uranus, Neptune, Pluto and the North Node stood in the birth sign (only the date is used)."""
    return MODULES["western.generation"].calculate(_birth(req))


@app.post("/api/charts/lifetime")
def lifetime(req: LifetimeRequest) -> dict:
    """Firdaria, Vimshottari dasha, Chinese luck pillars and the planetary life cycles over 90 years."""
    return MODULES["western.forecast"].calculate(_birth(req), kind="lifetime", gender=req.gender,
                                                 house_system=req.house_system)


@app.post("/api/charts/electional")
def electional_days(req: ElectionalRequest) -> dict:
    """Day-by-day facts for choosing a day: Moon phase, natal house windows, void-of-course periods, retrogrades."""
    if req.start is not None and not 1800 <= req.start.year <= 2998:
        raise HTTPException(status_code=422, detail=["date must be between 1800 and 2999"])
    try:
        ZoneInfo(req.viewer_timezone)
    except (ZoneInfoNotFoundError, ValueError) as e:
        raise HTTPException(status_code=422, detail=["unknown time zone"]) from e
    return MODULES["western.electional"].calculate(_birth(req), start=req.start, days=req.days,
                                                   timezone_name=req.viewer_timezone, house_system=req.house_system)


@app.post("/api/charts/astrocartography")
def astrocartography(req: AstrocartographyRequest) -> dict:
    if req.time is None:
        raise HTTPException(status_code=422, detail=["astrocartography needs an exact birth time"])
    probe = (req.probe.latitude, req.probe.longitude) if req.probe else None
    return MODULES["western.astrocartography"].calculate(_birth(req), probe=probe)
