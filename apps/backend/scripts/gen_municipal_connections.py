"""Build the backend connections snapshot from the municipal installations export."""

import csv
import re
from datetime import date
from pathlib import Path
from stat import S_IMODE
from tempfile import NamedTemporaryFile

BACKEND = Path(__file__).resolve().parents[1]
SOURCE = BACKEND.parents[1] / "ignore" / "files_netunei_hashmal.csv"
OUTPUT = BACKEND / "static_files" / "municipal_connections.csv"
COLUMNS = {
    "מחוז": "district",
    "מעמד מוניציפלי": "municipal_status",
    "מועצה/ עירייה": "council_city",
    "יישוב": "locality",
    "סמל יישוב": "locality_code",
    "טכנולוגיה": "technology",
    "סיווג של הטכנולוגיה": "technology_classification",
    "שם הסדרה": "regulation_name",
    "מועד הפעלה מסחרית בפועל": "commercial_operation_date",
    "הספק MW": "capacity_mw",
}


def main():
    kept = excluded = 0
    with NamedTemporaryFile(
        mode="w", encoding="utf-8", newline="", dir=OUTPUT.parent, delete=False
    ) as target:
        temp = Path(target.name)
        try:
            with SOURCE.open(encoding="cp1255", newline="") as file:
                reader = csv.reader(file, skipinitialspace=True, strict=True)
                header = next(reader, [])
                if [" ".join(field.split()) for field in header] != list(COLUMNS):
                    raise ValueError(f"{SOURCE.name}: unexpected CSV headers")

                writer = csv.writer(target, lineterminator="\n")
                writer.writerow(COLUMNS.values())
                for row in reader:
                    if not row or (len(row) == 1 and not row[0].strip()):
                        continue
                    record = f"{SOURCE.name}:{reader.line_num}"
                    if len(row) != len(COLUMNS):
                        raise ValueError(f"{record}: wrong number of columns")
                    row = [field.strip() for field in row]
                    if row[1] == "אחר":
                        excluded += 1
                        continue
                    if not all(row):
                        raise ValueError(f"{record}: missing field")
                    if not re.fullmatch(r"[0-9]+", row[4]):
                        raise ValueError(f"{record}: invalid locality code")
                    if not re.fullmatch(r"[0-9]+(?:\.[0-9]{1,6})?", row[9]):
                        raise ValueError(f"{record}: invalid MW")

                    # Only strip midnight; non-midnight times need review.
                    match = re.fullmatch(r"([0-9]{2})/([0-9]{2})/([0-9]{4})(?: 00:00)?", row[8])
                    if not match:
                        raise ValueError(f"{record}: unexpected date or time")
                    day, month, year = map(int, match.groups())
                    try:
                        row[8] = date(year, month, day).isoformat()
                    except ValueError as exc:
                        raise ValueError(f"{record}: invalid date: {row[8]}") from exc
                    writer.writerow(row)
                    kept += 1

            if not kept:
                raise ValueError("No municipal connections to write")
            target.close()
            if OUTPUT.exists():
                temp.chmod(S_IMODE(OUTPUT.stat().st_mode))
            temp.replace(OUTPUT)
        finally:
            temp.unlink(missing_ok=True)
    print(f"Wrote {kept} installation records; excluded {excluded} marked אחר")


if __name__ == "__main__":
    main()
