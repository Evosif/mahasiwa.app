"""Extract the official PDDikti college list into the small app catalogue.

Download "Perguruan Tinggi.xlsx" from
https://data.kemdiktisaintek.go.id/dataset/perguruan-tinggi, then run:
    python scripts/update-campus-data.py path/to/Perguruan-Tinggi.xlsx
"""

import json
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from urllib.parse import urlsplit


NS = {"x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def site_domain(value: str) -> str:
    site = value.strip()
    if not site:
        return ""
    if "://" not in site:
        site = "https://" + site
    host = (urlsplit(site).hostname or "").lower().removeprefix("www.")
    return host if re.fullmatch(r"(?:[a-z0-9-]+\.)+[a-z]{2,}", host) else ""


def main(source: Path) -> None:
    with zipfile.ZipFile(source) as book:
        strings_xml = ET.fromstring(book.read("xl/sharedStrings.xml"))
        strings = [
            "".join(text.text or "" for text in item.findall(".//x:t", NS))
            for item in strings_xml.findall("x:si", NS)
        ]
        sheet = ET.fromstring(book.read("xl/worksheets/sheet1.xml"))
        rows = sheet.findall(".//x:sheetData/x:row", NS)

    def values(row):
        result = {}
        for cell in row.findall("x:c", NS):
            value = cell.find("x:v", NS)
            if value is None:
                continue
            column = re.match(r"[A-Z]+", cell.attrib["r"]).group()
            result[column] = strings[int(value.text)] if cell.attrib.get("t") == "s" else value.text
        return result

    headers = values(rows[0])
    if (headers.get("A"), headers.get("E"), headers.get("H")) != ("npsn", "nama_pt", "provinsi_pt"):
        raise ValueError("Kolom daftar kampus berubah; periksa berkas sumber.")

    campuses = []
    codes = set()
    for row in rows[1:]:
        fields = values(row)
        code = (fields.get("A") or "").strip()
        name = " ".join((fields.get("E") or "").split())
        province = " ".join((fields.get("H") or "").split())
        domain = site_domain(fields.get("L") or "")
        if not code or not name:
            continue
        if code in codes:
            raise ValueError(f"Kode kampus ganda: {code}")
        codes.add(code)
        campuses.append({"code": code, "name": name, "province": province, **({"domain": domain} if domain else {})})

    campuses.sort(key=lambda item: (item["name"].casefold(), item["code"]))
    target = Path(__file__).resolve().parents[1] / "src" / "data" / "campuses.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(campuses, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(campuses)} kampus ditulis ke {target}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
