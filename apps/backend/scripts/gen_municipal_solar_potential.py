"""Build the backend solar snapshot from the two source CSVs in ignore/."""

import csv
import re
from math import isfinite
from pathlib import Path
from stat import S_IMODE
from tempfile import NamedTemporaryFile

BACKEND = Path(__file__).resolve().parents[1]
INPUT_DIR = BACKEND.parents[1] / "ignore"
OUTPUT = BACKEND / "static_files" / "municipal_solar_potential.csv"
INPUTS = {"roof": "פונטנציאל גגות", "canopy": "פוטנציאל קירוי"}
COLUMNS = {
    "סמל רשות": "id",
    "מספר סידורי": "serial_number",
    "שם רשות מקומית": "municipality_name",
    "סיווג שימוש": "category",
    "שטח שיפוט (דונם)": "jurisdiction_area_dunams",
    "שטח תפוס על ידי לוחות סולאריים (דונם)": "panel_area_dunams",
    "שטח לא פנוי (דונם)": "unavailable_area_dunams",
    "הספק מותקן מוערך קיים (MW)": "installed_mw",
    "הספק פוטנציאל מוערך (MW)": "remaining_mw",
    "הספק פוטנציאל מוערך לקירוי סולארי (MW)": "remaining_mw",
    "אחוז מימוש": "utilization_percent",
    "מספר מבנים": "building_count",
    "שטח גגות כולל (דונם)": "total_roof_area_dunams",
    "שטח פוטנציאל שנמצא מתאים לסולארי (דונם)": "suitable_roof_area_dunams",
    "מספר מתחמים לקירוי": "canopy_site_count",
    "שטח מתחמים לקירוי": "canopy_site_area",
    "שטח פוטנציאל שנמצא מתאים לקירוי סולארי (דונם)": "suitable_canopy_area_dunams",
    "הערות": "usage_level",
}
EXTRA = {14: "unnamed_15", 15: "additional_notes"}
FIELDS = ["source", *dict.fromkeys(COLUMNS.values()), *EXTRA.values()]
USAGE = {
    "usg code is main usage": "primary",
    "usg code is secondary usage, which is included in main usage": "secondary",
}


def load(source, label, names):
    path = INPUT_DIR / f"detailsRoofSetlEnergyTBL - {label}.csv"
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.reader(file, strict=True)
        keys = [
            EXTRA.get(i, "") if source == "roof" and not name.strip()
            else COLUMNS.get(name.strip(), "")
            for i, name in enumerate(next(reader, []))
        ]
        expected = (
            {key for key in FIELDS[1:] if not key.startswith(("canopy_", "suitable_canopy_"))}
            if source == "roof"
            else set(FIELDS[1:11] + FIELDS[14:17])
        )
        if len(keys) != len(expected) or set(keys) != expected:
            raise ValueError(f"{path.name}: unexpected or duplicate CSV headers")

        kept = []
        seen, ids, categories = set(), set(), set()
        for row in reader:
            if not row:
                continue
            record = f"{path.name}:{reader.line_num}"
            if len(row) != len(keys):
                raise ValueError(f"{record}: wrong number of columns")
            data = dict(zip(keys, row))
            for key, value in data.items():
                if key in EXTRA.values():
                    continue
                if key in {"category", "municipality_name"}:
                    valid = bool(value.strip())
                elif key == "usage_level":
                    valid = value in USAGE
                else:
                    integer = key in {"id", "serial_number"} or key.endswith("_count")
                    pattern = r"[0-9]+" if integer else r"[0-9]+(?:\.[0-9]+)?"
                    valid = re.fullmatch(pattern, value) and isfinite(float(value))
                if not valid:
                    raise ValueError(f"{record}: invalid {key}")

            authority, name, category = data["id"], data["municipality_name"], data["category"]
            if int(authority) <= 0 or float(data["utilization_percent"]) > 100:
                raise ValueError(f"{record}: invalid ID or utilization percentage")
            if names.setdefault(authority, name) != name:
                raise ValueError(f"{record}: conflicting name for {authority}")
            if (authority, category) in seen:
                raise ValueError(f"{record}: duplicate authority and category")
            seen.add((authority, category))
            ids.add(authority)
            categories.add(category)

            if source == "roof":
                data["usage_level"] = USAGE[data["usage_level"]]
                if data["usage_level"] == "secondary":
                    continue
            kept.append({"source": source, **data})

        if not seen or len(seen) != len(ids) * len(categories):
            raise ValueError(f"{path.name}: incomplete authority/category combinations")
        if {row["id"] for row in kept} != ids:
            raise ValueError(f"{path.name}: an authority has no retained rows")
        return ids, kept


def main():
    names = {}
    roof_ids, roofs = load("roof", INPUTS["roof"], names)
    canopy_ids, canopies = load("canopy", INPUTS["canopy"], names)
    if roof_ids != canopy_ids:
        raise ValueError("Authority IDs differ between sources")
    assert all(row["usage_level"] == "primary" for row in roofs)

    with NamedTemporaryFile(
        mode="w", encoding="utf-8", newline="", dir=OUTPUT.parent, delete=False
    ) as file:
        temp = Path(file.name)
        try:
            writer = csv.DictWriter(file, FIELDS, lineterminator="\n")
            writer.writeheader()
            writer.writerows(roofs)
            writer.writerows(canopies)
            file.close()
            if OUTPUT.exists():
                temp.chmod(S_IMODE(OUTPUT.stat().st_mode))
            temp.replace(OUTPUT)
        finally:
            temp.unlink(missing_ok=True)
    print(f"Wrote {len(roofs)} roof and {len(canopies)} canopy rows to {OUTPUT}")


if __name__ == "__main__":
    main()
