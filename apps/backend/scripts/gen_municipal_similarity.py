"""Build the backend's three-nearest-municipalities snapshot from CBS data."""

import csv
from math import isfinite
from pathlib import Path
from stat import S_IMODE
from tempfile import NamedTemporaryFile

from openpyxl import load_workbook

BACKEND = Path(__file__).resolve().parents[1]
SOURCE = BACKEND.parents[1] / "ignore" / "cities.xlsx"
OUTPUT = BACKEND / "static_files" / "municipal_similarity.csv"
POPULATION_SCALE = 80_000

# CBS table A1: https://www.cbs.gov.il/he/mediarelease/doclib/2024/230/24_24_230t1.xlsx
HEADER = (
    "מעמד מוניציפלי",
    "סמל יישוב",
    "שם רשות מקומית",
    "מחוז",
    "אוכלוסיית המדד 2021[1]",
    "ערך מדד 2021[2]",
)


def load_municipalities():
    workbook = load_workbook(SOURCE, read_only=True, data_only=True)
    municipalities = {}
    try:
        rows = workbook.worksheets[0].iter_rows(min_row=5, max_col=6, values_only=True)
        if next(rows, ()) != HEADER:
            raise ValueError(f"{SOURCE.name}: unexpected CBS headers")
        next(rows, None)
        for status, code, name, _, population, index in rows:
            if not name:
                continue
            # Ministry 55xx IDs use the CBS council number for regional councils.
            number = status if code is None else code
            if (
                not isinstance(number, (int, float))
                or isinstance(number, bool)
                or not isfinite(number)
                or number <= 0
                or int(number) != number
            ):
                raise ValueError(f"{name}: invalid authority number {number}")
            authority = int(number) + (5500 if code is None else 0)
            if authority in municipalities:
                raise ValueError(f"Duplicate authority ID {authority}: {name}")
            if population is None or index is None:
                continue
            if (
                not isinstance(population, (int, float))
                or isinstance(population, bool)
                or not isfinite(population)
                or population <= 0
                or not isinstance(index, (int, float))
                or isinstance(index, bool)
                or not isfinite(index)
            ):
                raise ValueError(f"Invalid population or index: {name}")
            municipalities[authority] = (population, index)
    finally:
        workbook.close()
    if len(municipalities) < 4:
        raise ValueError("Insufficient CBS data")
    return municipalities


def main():
    municipalities = load_municipalities()
    with NamedTemporaryFile(
        mode="w", encoding="utf-8", newline="", dir=OUTPUT.parent, delete=False
    ) as file:
        temp = Path(file.name)
        try:
            writer = csv.writer(file, lineterminator="\n")
            writer.writerow(("id", "similar_id_1", "similar_id_2", "similar_id_3"))
            for authority in sorted(municipalities):
                population, index = municipalities[authority]
                ranked = sorted(
                    (
                        (peer_index - index) ** 2
                        + ((peer_population - population) / POPULATION_SCALE) ** 2,
                        peer,
                    )
                    for peer, (peer_population, peer_index) in municipalities.items()
                    if peer != authority
                )
                row = [authority, *(peer for _, peer in ranked[:3])]
                assert len(set(row)) == 4, f"Invalid peers for {authority}"
                writer.writerow(row)
            file.close()
            if OUTPUT.exists():
                temp.chmod(S_IMODE(OUTPUT.stat().st_mode))
            temp.replace(OUTPUT)
        finally:
            temp.unlink(missing_ok=True)
    print(f"Wrote {len(municipalities)} municipality rankings")


if __name__ == "__main__":
    main()
