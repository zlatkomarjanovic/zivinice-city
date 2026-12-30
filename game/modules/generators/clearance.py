"""Check mapped solids against the installed road mesh, in metres, x east and z south.

Run from Source with Python 3.11+, shapely 2 and numpy. The default window is
the main city inset in app.js. The exported road triangles determine overlap,
not the buffer alone. Each row concerns one solid and one road, so areas at
junctions may overlap. No project or asset updates are made by this script.
"""
import argparse
import csv
from collections import Counter
from pathlib import Path
import json
import math

import numpy as np
import shapely as sh

FIELDS = ("status", "block", "object_id", "object_name", "model", "building",
          "road_index", "road_id", "street", "highway", "width_m", "bridge",
          "conflict_x", "conflict_z", "area_m2", "centreline_inside_m",
          "signed_edge_m", "rendered_gap_m", "walk_buffer_m", "nearest_segment",
          "chainage_m", "direction_x", "direction_z", "side", "note")
DEFAULT_BOUNDS = (-1000, -1200, 550, 350)
WALK = math.sqrt(.23)  # app.js blocked() inflates each wall for player width


def read_json(path):
    return json.loads(path.read_text(encoding="utf8"))


def local_road_surface(assets, data, bounds):
    # export.py packs xyz as signed mm plus two UV coordinates in 16 bytes.
    mesh = np.memmap(assets / "mesh.bin", dtype="<i4", mode="r").reshape(-1, 4)
    cursor = 0
    road = []
    for mat, count, *_ in data["parts"]:
        if mat == "road":
            xy = mesh[cursor:cursor+count, :3:2].reshape(-1, 3, 2) / 1000
            keep = ((xy.max(axis=1) >= bounds[:2]) &
                    (xy.min(axis=1) <= bounds[2:])).all(axis=1)
            road.append(xy[keep])
        cursor += count
    if cursor != len(mesh):
        raise ValueError("mesh.bin length disagrees with world.json part sizes")
    triangles = sh.polygons(np.concatenate(road))
    return sh.STRtree(triangles[sh.area(triangles) > 1e-7])


def solids(data):
    for idx, (polygon, oid) in enumerate(data["blocks"]):
        if oid not in data["openSites"]:
            yield idx, oid, sh.Polygon(polygon).buffer(0)
    # In addition to footprints, app.js inserts a kiosk and 16-sided solids.
    kiosk = [(136.6+u*.674+v*1.081, -300.1-u*1.46+v*.498)
             for u, v in ((1, 1), (1, -1), (-1, -1), (-1, 1))]
    yield "kiosk", "", sh.Polygon(kiosk)
    for i, (x, z, r) in enumerate(data.get("circles", [])):
        yield f"circle{i}", "", sh.Point(x, z).buffer(r, quad_segs=4)


def metadata(records):
    buildings, segments = {}, {}
    for oid, tags, path in records:
        if tags.get("building"):
            buildings[oid] = tags
        if tags.get("highway"):
            for a, b in zip(path, path[1:]):
                segments[tuple(a), tuple(b)] = (oid, tags)
    return buildings, segments


def roads(data, region, segments):
    for idx, (kind, width, path, name, bridge) in enumerate(data["roads"]):
        if kind != "road":
            continue
        line = sh.LineString(path)
        if not region.intersects(line):
            continue
        keys = ((tuple(a), tuple(b)) for a, b in zip(path, path[1:]))
        oid, tags = next((segments[k] for k in keys if k in segments), ("", {}))
        # city.py mitres successive strips but emits no half-circle at a dead end.
        mask = line.buffer(width / 2, cap_style="flat", join_style="mitre", mitre_limit=2)
        yield idx, oid, name, tags, width, bridge, line, mask


def run(root, region, clearance):
    assets = root / "../Assets/Street"
    data = read_json(assets / "world.json")
    labels = {row[0]: row[1:3] for row in read_json(assets / "directory.json")}
    tags, segments = metadata(read_json(root / "../Reference/city.json"))
    search = region.buffer(15 + clearance)
    triangles = local_road_surface(assets, data, search.bounds)
    ways = list(roads(data, search, segments))
    roads_index = sh.STRtree([w[-1] for w in ways])
    tested, rows = 0, []
    for block, oid, footprint in solids(data):
        if footprint.is_empty or not region.intersects(footprint):
            continue
        tested += 1
        footprint = footprint.intersection(region)
        for k in roads_index.query(footprint, predicate="dwithin", distance=clearance+.002):
            ri, rid, name, attrib, width, bridge, line, strip = ways[k]
            local = footprint.buffer(clearance+.01, join_style="mitre")
            selector = strip.intersection(local)
            indices = triangles.query(selector, predicate="intersects")
            if not len(indices):
                continue
            pavement = sh.union_all(triangles.geometries[indices]).intersection(selector)
            gap = footprint.distance(pavement)
            if not math.isfinite(gap) or gap > clearance+.001:
                continue
            hit = pavement.intersection(footprint)
            centre = line.intersection(footprint)
            witness = (hit.representative_point() if hit.area > 1e-5
                       else sh.shortest_line(footprint, pavement).boundary.centroid)
            if witness.is_empty:
                witness = hit.centroid
            chain = line.project(witness)
            a = line.interpolate(max(0, chain-.15))
            b = line.interpolate(min(line.length, chain+.15))
            dx, dz = (b.x-a.x)/(a.distance(b) or 1), (b.y-a.y)/(a.distance(b) or 1)
            side = (footprint.centroid.y-a.y)*dx - (footprint.centroid.x-a.x)*dz
            seq = np.array(line.coords)
            station = np.cumsum(np.linalg.norm(np.diff(seq, axis=0), axis=1))
            seg = min(int(np.searchsorted(station, chain)), len(seq)-2)
            # Broad-side signed margin is a guide only at bends and terminals.
            margin = footprint.distance(line) - width/2
            status = ("centreline" if centre.length>.01 and hit.area>.001 else
                      "overlap" if hit.area>.001 else
                      "walk_buffer" if gap<WALK else "near")
            note = ("Check vertical separation" if bridge else
                    "Inspect passage, canopy or endpoint" if status == "centreline" else
                    "Check local width or wall position" if status == "overlap" else
                    "No substantial road area inside footprint")
            label, model = labels.get(block, ("", ""))
            building = tags.get(oid, {})
            rows.append((status, block, oid, label or building.get("name", ""), model,
                         building.get("building", ""), ri, rid, name,
                         attrib.get("highway", ""), width, int(bridge),
                         round(witness.x, 3), round(witness.y, 3), round(hit.area, 4),
                         round(centre.length, 3), round(margin, 3), round(gap, 3),
                         round(WALK-gap, 3), seg, round(chain, 3), round(dx, 5),
                         round(dz, 5), "right" if side>0 else "left", note))
    rows.sort(key=lambda row: (-row[15], -row[14], row[17], str(row[1]), row[6]))
    print(f"Checked {tested} solids and {len(ways)} roads including the search margin.")
    print("Pair counts", dict(Counter(r[0] for r in rows)))
    overlaps = [r for r in rows if r[0] in ("centreline", "overlap")]
    print("Solid count with over 10 cm2 of mapped intrusion", len({r[1] for r in overlaps}))
    print("By road class", dict(Counter(r[9] for r in overlaps)))
    return rows


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--source", type=Path, default=Path.cwd())
    cli.add_argument("--bounds", nargs=4, type=float, default=DEFAULT_BOUNDS,
                     metavar=("MIN_X", "MIN_Z", "MAX_X", "MAX_Z"))
    cli.add_argument("--clearance", type=float, default=WALK,
                     help="Report near misses within this distance in metres")
    cli.add_argument("--output", type=Path, default=Path(__file__).with_suffix(".csv"))
    args = cli.parse_args()
    if args.clearance < 0 or any(a >= b for a, b in zip(args.bounds[:2], args.bounds[2:])):
        cli.error("Provide positive bounds extents and non-negative clearance.")
    if args.output.suffix.lower() != ".csv":
        cli.error("The output must be a CSV file.")
    rows = run(args.source, sh.box(*args.bounds), args.clearance)
    with args.output.open("w", newline="", encoding="utf-8-sig") as target:
        writer = csv.writer(target)
        writer.writerow(FIELDS)
        writer.writerows(rows)
    print(args.output)


if __name__ == "__main__":
    main()
