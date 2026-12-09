"""Build a themed static SVG map of the BUET area from an OSM XML extract."""
import math
import sys
import xml.etree.ElementTree as ET

SRC, OUT = sys.argv[1], sys.argv[2]
# View window (lon/lat)
W_LON, E_LON = 90.3850, 90.3958
S_LAT, N_LAT = 23.7236, 23.7296
WIDTH = 1000
K = math.cos(math.radians((S_LAT + N_LAT) / 2))
SCALE = WIDTH / ((E_LON - W_LON) * K)
HEIGHT = round((N_LAT - S_LAT) * SCALE)


def xy(lat, lon):
    return ((lon - W_LON) * K * SCALE, (N_LAT - lat) * SCALE)


r = ET.parse(SRC).getroot()
nodes = {n.get("id"): (float(n.get("lat")), float(n.get("lon"))) for n in r.iter("node")}
ways = []
for w in r.iter("way"):
    t = {x.get("k"): x.get("v") for x in w.iter("tag")}
    pts = [nodes[nd.get("ref")] for nd in w.iter("nd") if nd.get("ref") in nodes]
    if len(pts) >= 2:
        ways.append((w.get("id"), t, pts))


def path(pts, close=False):
    s = " ".join(f"{x:.1f},{y:.1f}" for x, y in (xy(*p) for p in pts))
    return f"M{s}{' Z' if close else ''}"


def inside(pts, pad=0.002):
    return any(S_LAT - pad < la < N_LAT + pad and W_LON - pad < lo < E_LON + pad for la, lo in pts)


ECE_ID = "96797010"
green, water, bldg, campus_bldg, major, minor, foot = [], [], [], [], [], [], []
labels = []
for wid, t, pts in ways:
    if not inside(pts):
        continue
    hw = t.get("highway")
    if hw in ("secondary", "primary", "tertiary", "trunk"):
        major.append((t, pts))
    elif hw in ("residential", "service", "living_street", "unclassified", "pedestrian"):
        minor.append(pts)
    elif hw in ("footway", "path"):
        foot.append(pts)
    elif t.get("natural") == "water":
        water.append(pts)
    elif t.get("leisure") in ("park", "garden", "pitch", "playground") or t.get("landuse") in ("grass", "forest") or t.get("natural") in ("wood", "grassland"):
        green.append(pts)
    elif "building" in t and wid != ECE_ID:
        (campus_bldg if "BUET" in t.get("name", "") else bldg).append(pts)
ece = next(pts for wid, t, pts in ways if wid == ECE_ID)

out = []
a = out.append
a(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}" class="venue-svg venue-svg--map" role="img" aria-labelledby="vm-title vm-desc">')
a('<title id="vm-title">Map: ECE Building, BUET, Dhaka</title>')
a('<desc id="vm-desc">Street map of the BUET campus area in Palashi, Dhaka, with the ECE Building (conference venue) highlighted and an arrow marking the campus entry from Polashi Road.</desc>')
a("""<style>
.venue-svg{--v-bg:var(--bg2,#fff);--v-ink:var(--text,rgba(10,12,18,.92));--v-mute:var(--muted,rgba(10,12,18,.62));--v-line:var(--line,rgba(10,12,18,.12));--v-hi:var(--brand,#0ea97a);--v-hi2:var(--brand2,#2f6bff);font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
@media (prefers-color-scheme:dark){.venue-svg{--v-bg:var(--bg2,#0f1420);--v-ink:var(--text,rgba(255,255,255,.92));--v-mute:var(--muted,rgba(255,255,255,.68));--v-line:var(--line,rgba(255,255,255,.12));--v-hi:var(--brand,#7cf7c6);--v-hi2:var(--brand2,#8bb7ff)}}
.vm-bg{fill:var(--v-bg)}
.vm-green{fill:var(--v-hi);fill-opacity:.10}
.vm-water{fill:var(--v-hi2);fill-opacity:.22}
.vm-bldg{fill:var(--v-ink);fill-opacity:.07}
.vm-cbldg{fill:var(--v-ink);fill-opacity:.15}
.vm-foot{fill:none;stroke:var(--v-mute);stroke-opacity:.35;stroke-width:1;stroke-dasharray:3 3}
.vm-minor{fill:none;stroke:var(--v-mute);stroke-opacity:.35;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.vm-major-case{fill:none;stroke:var(--v-mute);stroke-opacity:.5;stroke-width:17;stroke-linecap:round;stroke-linejoin:round}
.vm-major{fill:none;stroke:var(--v-bg);stroke-width:14;stroke-linecap:round;stroke-linejoin:round}
.vm-ece{fill:var(--v-hi);stroke:var(--v-hi);stroke-width:2}
.vm-pulse{fill:none;stroke:var(--v-hi);stroke-width:2;stroke-opacity:.5}
.vm-road{fill:var(--v-mute);font-size:10.5px;font-weight:600;letter-spacing:.03em}
.vm-place{fill:var(--v-mute);font-size:12.5px}
.vm-venue{fill:var(--v-bg);font-size:15.5px;font-weight:800;letter-spacing:.02em}
.vm-entry{fill:var(--v-hi);stroke:var(--v-bg);stroke-width:2;stroke-linejoin:round;paint-order:stroke}
.vm-entry-t{fill:var(--v-hi);font-size:12px;font-weight:800}
.vm-halo{stroke:var(--v-bg);stroke-width:4;stroke-linejoin:round;paint-order:stroke}
.vm-attr{fill:var(--v-mute);font-size:10.5px}
.vm-north{fill:var(--v-ink)}
</style>""")
a(f'<rect class="vm-bg" width="{WIDTH}" height="{HEIGHT}"/>')
a(f'<g class="vm-green">{"".join(f"<path d=\"{path(p, True)}\"/>" for p in green)}</g>')
a(f'<g class="vm-water">{"".join(f"<path d=\"{path(p, True)}\"/>" for p in water)}</g>')
a(f'<g class="vm-bldg">{"".join(f"<path d=\"{path(p, True)}\"/>" for p in bldg)}</g>')
a(f'<g class="vm-cbldg">{"".join(f"<path d=\"{path(p, True)}\"/>" for p in campus_bldg)}</g>')
a(f'<g class="vm-foot">{"".join(f"<path d=\"{path(p)}\"/>" for p in foot)}</g>')
a(f'<g class="vm-minor">{"".join(f"<path d=\"{path(p)}\"/>" for p in minor)}</g>')
a(f'<g class="vm-major-case">{"".join(f"<path d=\"{path(p)}\"/>" for t, p in major)}</g>')
a(f'<g class="vm-major">{"".join(f"<path d=\"{path(p)}\"/>" for t, p in major)}</g>')
cx = sum(xy(*p)[0] for p in ece[:-1]) / (len(ece) - 1)
cy = sum(xy(*p)[1] for p in ece[:-1]) / (len(ece) - 1)
a(f'<circle class="vm-pulse" cx="{cx:.1f}" cy="{cy:.1f}" r="34"/>')
a(f'<path class="vm-ece" d="{path(ece, True)}"/>')

# Road labels: longest in-view straight piece of each named road.
def norm(n):
    return {"Azimpur- Lalbagh road": "Azimpur–Lalbagh Road", "Azimpur- Lalbagh Road": "Azimpur–Lalbagh Road",
            "Zahir Raihan Sharani Road": "Zahir Raihan Road"}.get(n, n)

SKIP = {"Azimpur Chapra Mosjid Road", "Hussaini Dalan Road", "Sir Syed Road", "Mirpur Road"}
best = {}
for t, p in major:
    n = norm(t.get("name:en") or t.get("name") or "")
    if not n or n in SKIP:
        continue
    q = [xy(*pt) for pt in p]
    for (x1, y1), (x2, y2) in zip(q, q[1:]):
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        if not (40 < mx < WIDTH - 40 and 30 < my < HEIGHT - 30):
            continue
        L = math.hypot(x2 - x1, y2 - y1)
        if abs(mx - cx) < 90 and abs(my - cy) < 45:   # keep clear of the venue label
            continue
        if L > best.get(n, (0,))[0]:
            best[n] = (L, mx, my, math.degrees(math.atan2(y2 - y1, x2 - x1)))
for n, (L, mx, my, ang) in best.items():
    if ang > 90: ang -= 180
    if ang < -90: ang += 180
    a(f'<text class="vm-road" x="{mx:.1f}" y="{my:.1f}" dy="3.6" text-anchor="middle" transform="rotate({ang:.1f} {mx:.1f} {my:.1f})">{n}</text>')
    print("label", n, round(L), round(mx), round(my), round(ang))

# Place labels (positions from the OSM data).
def lbl(lat, lon, text, cls="vm-place", dx=0, dy=0, anchor="middle"):
    x, y = xy(lat, lon)
    a(f'<text class="{cls} vm-halo" x="{x + dx:.1f}" y="{y + dy:.1f}" text-anchor="{anchor}">{text}</text>')

rb = [xy(*p) for t, p in ways_rb] if (ways_rb := [(t, p) for _, t, p in ways if t.get("junction") in ("roundabout", "circular")]) else []
rb = [pt for pts in ([xy(*q) for q in p] for t, p in ways_rb) for pt in pts if 0 < pt[0] < WIDTH and 0 < pt[1] < HEIGHT]
if rb:
    rx = sum(x for x, y in rb) / len(rb); ry = sum(y for x, y in rb) / len(rb)
    a(f'<text class="vm-place vm-halo" x="{rx + 16:.1f}" y="{ry - 14:.1f}" font-weight="700">Palashi crossing</text>')
    print("roundabout", round(rx), round(ry))
lbl(23.72655, 90.39205, "BUET", "vm-place", 0, 0)
a('<text class="vm-place vm-halo" x="427" y="186" text-anchor="middle" font-weight="700">Palashi</text>')  # crossing at (427,215) in this view
a(f'<text class="vm-venue" x="{cx:.1f}" y="{cy + 5.5:.1f}" text-anchor="middle">ECE Building</text>')
# Campus entry: from Polashi Road, west along the internal service road that meets it beside the ECE Building
# (OSM service way ending on Polashi Road at map y ~312.4)
EY = 312.4
a(f'<path class="vm-entry" d="M452,{EY - 4} H410 V{EY - 10} L392,{EY} L410,{EY + 10} V{EY + 4} H452 Z"/>')
a(f'<text class="vm-entry-t vm-halo" x="455" y="{EY + 4}">Campus entry</text>')
# North arrow
a(f'<g class="vm-north" transform="translate({WIDTH - 40} 44)"><path d="M0,-22 L9,6 L0,1 L-9,6 Z"/><text x="0" y="22" text-anchor="middle" font-size="13" font-weight="700">N</text></g>')
a(f'<text class="vm-attr vm-halo" x="{WIDTH - 10}" y="{HEIGHT - 10}" text-anchor="end">Map data © OpenStreetMap contributors (ODbL)</text>')
a("</svg>")
open(OUT, "w", encoding="utf-8").write("\n".join(out))
print("size", WIDTH, HEIGHT, "ece centre", round(cx), round(cy))
for t, p in major:
    n = t.get("name:en") or t.get("name") or "?"
    mid = xy(*p[len(p) // 2])
    print("road", n, [round(v) for v in mid], "len", len(p))
