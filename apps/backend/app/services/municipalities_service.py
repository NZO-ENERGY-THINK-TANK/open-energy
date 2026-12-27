import csv
import logging
import re
from collections import defaultdict
from datetime import date
from decimal import Decimal, InvalidOperation
from functools import cache
from pathlib import Path
from threading import Lock

from pydantic import BaseModel

logger = logging.getLogger(__name__)
STATIC = Path(__file__).resolve().parents[2] / "static_files"
_load_lock = Lock()


class Category(BaseModel):
    category: str
    installed_mw: float
    remaining_mw: float
    potential_mw: float
    share_percent: float | None
    utilization_percent: float | None
    national_utilization_percent: float | None


class SolarProfile(BaseModel):
    id: int
    name: str
    installed_mw: float
    remaining_mw: float
    potential_mw: float
    categories: list[Category]


class AnnualConnections(BaseModel):
    year: int
    installation_count: int
    installed_mw: float
    national_mean_installation_count: float
    national_mean_installed_mw: float


class Coverage(BaseModel):
    first_connection_date: date
    last_connection_date: date
    national_authority_count: int


class Municipality(SolarProfile):
    similar: list[SolarProfile]
    history: list[AnnualConnections]
    coverage: Coverage


def _rows(filename: str, fields: str, *, nullable: tuple[str, ...] = ()):
    required = set(fields.split())
    with (STATIC / filename).open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        headers = reader.fieldnames or []
        missing = required.union(nullable).difference(headers)
        if missing or len(headers) != len(set(headers)):
            raise ValueError(f"{filename}: missing {missing} or duplicate headers")
        for row in reader:
            if None in row or None in row.values():
                raise ValueError(f"{filename}:{reader.line_num}: incorrect field count")
            for key in required:
                if not row[key].strip():
                    raise ValueError(f"{filename}:{reader.line_num}: missing {key}")
            yield row


def _mw(row, key):
    try:
        value = Decimal(row[key])
    except InvalidOperation as exc:
        raise ValueError(f"Invalid {key}: {row[key]}") from exc
    if not value.is_finite() or value < 0:
        raise ValueError(f"Invalid {key}: {value}")
    return value


def _percent(part, total):
    return float(100 * part / total) if total else None


def _solar():
    names = {}
    capacities = defaultdict(dict)
    national_installed = defaultdict(Decimal)
    national_potential = defaultdict(Decimal)
    fields = "id municipality_name source category installed_mw remaining_mw"
    for row in _rows("municipal_solar_potential.csv", fields, nullable=("usage_level",)):
        source, level = row["source"], row["usage_level"]
        if source == "roof" and level == "secondary":
            continue
        if (source, level) not in {("roof", "primary"), ("canopy", "")}:
            raise ValueError(f"Invalid solar source/usage_level: {source}/{level}")
        mid = int(row["id"])
        name = row["municipality_name"].strip()
        category = row["category"].strip()
        if mid <= 0 or names.setdefault(mid, name) != name or category in capacities[mid]:
            raise ValueError(f"Invalid solar authority or duplicate category: {mid}, {name}, {category}")
        installed = _mw(row, "installed_mw")
        remaining = _mw(row, "remaining_mw")
        capacities[mid][category] = (installed, remaining)
        national_installed[category] += installed
        national_potential[category] += installed + remaining

    profiles = {}
    for mid, values in capacities.items():
        installed = sum(i for i, _ in values.values())
        remaining = sum(r for _, r in values.values())
        total = installed + remaining
        categories = [
            Category(
                category=key, installed_mw=float(i), remaining_mw=float(r), potential_mw=float(i + r),
                share_percent=_percent(i + r, total), utilization_percent=_percent(i, i + r),
                national_utilization_percent=_percent(national_installed[key], national_potential[key]),
            )
            for key, (i, r) in values.items()
        ]
        profiles[mid] = SolarProfile(
            id=mid, name=names[mid], installed_mw=float(installed), remaining_mw=float(remaining),
            potential_mw=float(total), categories=categories,
        )
    return profiles


def _similar(profiles):
    similar = {}
    for row in _rows("municipal_similarity.csv", "id similar_id_1 similar_id_2 similar_id_3"):
        mid = int(row["id"])
        ids = [int(row[f"similar_id_{rank}"]) for rank in (1, 2, 3)]
        if mid in similar or mid not in profiles or len({mid, *ids}) != 4:
            raise ValueError(f"Invalid similarity ranking for {mid}: {ids}")
        similar[mid] = [profiles[peer] for peer in ids]
    if not similar:
        raise ValueError("Empty municipal_similarity.csv")
    return similar


def _normalize(name):
    return re.sub(r"[\s־–\"׳״'-]", "", name).replace("יי", "י")


# Connection export names that differ from the Ministry authority directory.
_ALIASES = {
    "ערבות הירדן": 5575, "גן רווה": 5527, "באקה אל-גרביה": 6000,
    "ג'ולס": 485, "ג'ש (גוש חלב)": 487, "בוסתן אל-מרג'": 5566,
    "מודיעין עילית": 3797, "עין קנייא": 4502, "עספיא": 534,
    "שבלי - אום אל-גנם": 913, "שוהם": 1304,
}


def _connections(profiles):
    ids = {_normalize(profile.name): mid for mid, profile in profiles.items()}
    if len(ids) != len(profiles):
        raise ValueError("Ambiguous normalized municipality names")
    for name, mid in _ALIASES.items():
        if mid not in profiles or ids.setdefault(_normalize(name), mid) != mid:
            raise ValueError(f"Invalid council_city alias: {name}")

    counts = defaultdict(int)
    capacity = defaultdict(Decimal)
    national_counts = defaultdict(int)
    national_capacity = defaultdict(Decimal)
    authorities = set()
    first, last = date.max, date.min
    for row in _rows("municipal_connections.csv", "council_city commercial_operation_date capacity_mw"):
        mid = ids.get(_normalize(row["council_city"]))
        if mid is None:
            raise ValueError(f"Unmatched municipal_connections.csv council_city: {row['council_city']}")
        day = date.fromisoformat(row["commercial_operation_date"])
        mw = _mw(row, "capacity_mw")
        first, last = min(first, day), max(last, day)
        authorities.add(mid)
        counts[mid, day.year] += 1
        capacity[mid, day.year] += mw
        national_counts[day.year] += 1
        national_capacity[day.year] += mw

    n = len(authorities)
    if not n:
        raise ValueError("Empty municipal_connections.csv")
    # A missing year is zero only for authorities represented in this export.
    history = {
        mid: [
            AnnualConnections(
                year=year, installation_count=counts[mid, year], installed_mw=float(capacity[mid, year]),
                national_mean_installation_count=national_counts[year] / n,
                national_mean_installed_mw=float(national_capacity[year] / n),
            )
            for year in sorted(national_counts)
        ]
        for mid in authorities
    }
    return history, Coverage(first_connection_date=first, last_connection_date=last, national_authority_count=n)


@cache
def _snapshot() -> dict[int, Municipality]:
    profiles = _solar()
    similar = _similar(profiles)
    history, coverage = _connections(profiles)
    return {
        mid: Municipality(
            id=mid, name=profile.name, installed_mw=profile.installed_mw,
            remaining_mw=profile.remaining_mw, potential_mw=profile.potential_mw,
            categories=profile.categories, similar=similar.get(mid, []),
            history=history.get(mid, []), coverage=coverage,
        )
        for mid, profile in profiles.items()
    }


def get_municipality(mid: int) -> Municipality | None:
    try:
        with _load_lock:
            return _snapshot().get(mid)
    except (OSError, csv.Error, ValueError, ArithmeticError, KeyError) as exc:
        logger.exception("Cannot load municipal CSV snapshot")
        raise RuntimeError("Municipal data unavailable") from exc
