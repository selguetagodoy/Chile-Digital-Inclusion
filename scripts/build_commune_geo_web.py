"""Build the web-optimized communal geometry used by the interactive dashboard.

The analytical layer ``geo/chile_communes.geojson`` is preserved unchanged.
This script derives ``geo/chile_communes_web.geojson`` with topology-preserving
Visvalingam simplification (mapshaper, shared borders kept) and coordinate
precision of 1e-4 degrees (about 11 m). It validates that every polygon of the
source survives with the same commune code before writing the output.

Usage: python scripts/build_commune_geo_web.py  (requires Node.js / npx)
"""
from __future__ import annotations

import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "geo/chile_communes.geojson"
TARGET = ROOT / "geo/chile_communes_web.geojson"
SIMPLIFY = "12%"
PRECISION = "0.0001"


def codes(path: Path) -> list[int]:
    data = json.loads(path.read_text(encoding="utf-8"))
    return sorted(int(f["properties"]["commune_code"]) for f in data["features"])


def main() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "web.geojson"
        cmd = [
            "npx", "--yes", "mapshaper@0.6", str(SOURCE),
            "-simplify", SIMPLIFY, "weighted", "keep-shapes",
            "-filter-fields", "commune_code,commune,region_code",
            "-o", str(out), f"precision={PRECISION}", "format=geojson",
        ]
        subprocess.run(cmd, check=True)
        src_codes, web_codes = codes(SOURCE), codes(out)
        if src_codes != web_codes:
            missing = sorted(set(src_codes) - set(web_codes))
            sys.exit(f"Simplified geometry lost communes: {missing}")
        data = json.loads(out.read_text(encoding="utf-8"))
        data["metadata"] = {
            "derived_from": "geo/chile_communes.geojson",
            "source_sha256": hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
            "method": f"mapshaper Visvalingam weighted {SIMPLIFY}, keep-shapes, precision {PRECISION} deg",
            "purpose": "Interactive web map only; use chile_communes.geojson for spatial analysis.",
            "features": len(web_codes),
        }
        TARGET.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{TARGET.relative_to(ROOT)}: {len(web_codes)} polygons, {TARGET.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
