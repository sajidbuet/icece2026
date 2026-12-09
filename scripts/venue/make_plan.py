"""Themed 6th-floor plan of the ECE Building. Geometry in millimetres, read from '6th floor.dwg'
(converted with LibreDWG): wall lines, partitions, columns, lift core and stair. Simplified: no
dimensions, fixtures or furniture. EEE 634 includes the former EEE 635 (partition removed)."""
import sys

OUT = sys.argv[1]
S = 25.0                      # mm per SVG unit
XMIN, YMAX = -25700, 19100    # drawing coordinates of the SVG origin
W = round((26300 - XMIN) / S)
H = round((YMAX - -14600) / S)


def X(v): return round((v - XMIN) / S, 1)
def Y(v): return round((YMAX - v) / S, 1)


def P(*pts):
    """Path through drawing points. ('A', r, x, y) = quarter-round corner to (x, y)."""
    d = []
    for i, p in enumerate(pts):
        if p[0] == "A":
            _, r, x, y = p
            d.append(f"A{r / S:.1f},{r / S:.1f} 0 0 1 {X(x)},{Y(y)}")
        else:
            d.append(("M" if i == 0 else "L") + f"{X(p[0])},{Y(p[1])}")
    return " ".join(d)


o = []
a = o.append
a(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" class="venue-svg venue-svg--plan" role="img" aria-labelledby="vp-title vp-desc">')
a('<title id="vp-title">ECE Building, 6th floor plan</title>')
a('<desc id="vp-desc">Conference rooms EEE 625, 627 and 629 on the north side of the corridor; EEE 633 at the north-east end; '
  'EEE 632 and 634 on the south side, with the refreshment area between them. Gents toilets at the west end, ladies toilets at the north-east. '
  'Lifts are at the west end of the corridor; the stairs and fire exit are at the east end.</desc>')
a("""<style>
.venue-svg{--v-bg:var(--bg2,#fff);--v-ink:var(--text,rgba(10,12,18,.92));--v-mute:var(--muted,rgba(10,12,18,.62));--v-hi:var(--brand,#0ea97a);--v-exit:#e5531a;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
@media (prefers-color-scheme:dark){.venue-svg{--v-bg:var(--bg2,#0f1420);--v-ink:var(--text,rgba(255,255,255,.92));--v-mute:var(--muted,rgba(255,255,255,.68));--v-hi:var(--brand,#7cf7c6);--v-exit:#ff8a4c}}
:root[data-mode="light"] .venue-svg{--v-exit:#e5531a}
:root[data-mode="dark"] .venue-svg{--v-exit:#ff8a4c}
.vp-bg{fill:var(--v-bg)}
.vp-floor{fill:var(--v-ink);fill-opacity:.035}
.vp-room{fill:var(--v-ink);fill-opacity:.06;stroke:var(--v-ink);stroke-opacity:.45;stroke-width:4;stroke-linejoin:round}
.vp-svc{fill:var(--v-ink);fill-opacity:.11;stroke:var(--v-ink);stroke-opacity:.45;stroke-width:4;stroke-linejoin:round}
.vp-conf{fill:var(--v-hi);fill-opacity:.16;stroke:var(--v-hi);stroke-width:6;stroke-linejoin:round}
.vp-outline{fill:none;stroke:var(--v-ink);stroke-opacity:.85;stroke-width:8;stroke-linejoin:round}
.vp-openend{fill:none;stroke:var(--v-ink);stroke-opacity:.4;stroke-width:3;stroke-dasharray:8 8}
.vp-col{fill:var(--v-ink);fill-opacity:.55}
.vp-door{fill:var(--v-bg)}
.vp-open{fill:var(--v-ink);fill-opacity:.035}
.vp-wall{fill:none;stroke:var(--v-ink);stroke-opacity:.45;stroke-width:4;stroke-linejoin:round}
.vp-pict{fill:var(--v-ink);fill-opacity:.8}
.vp-k{fill:var(--v-hi);font-size:24px;font-weight:700;letter-spacing:.14em}
.vp-n{fill:var(--v-ink);font-size:52px;font-weight:800}
.vp-small{fill:var(--v-mute);font-size:23px;font-weight:600}
.vp-tiny{fill:var(--v-mute);font-size:20px}
.vp-corr{fill:var(--v-mute);font-size:22px;font-weight:600;letter-spacing:.5em}
.vp-lift{fill:var(--v-bg);stroke:var(--v-ink);stroke-opacity:.6;stroke-width:3}
.vp-lift-i{fill:var(--v-ink);fill-opacity:.7}
.vp-stair{stroke:var(--v-ink);stroke-opacity:.35;stroke-width:3}
.vp-exit{fill:var(--v-exit)}
.vp-exit-t{fill:#fff;font-size:22px;font-weight:800;letter-spacing:.06em}
.vp-exit-l{fill:var(--v-exit);font-size:24px;font-weight:800}
.vp-north{fill:var(--v-ink)}
.vp-est{fill:var(--v-ink);fill-opacity:.07;stroke:var(--v-ink);stroke-opacity:.6;stroke-width:4;stroke-dasharray:12 8;stroke-linejoin:round}
.vp-estfloor{fill:var(--v-ink);fill-opacity:.035}
.vp-arrow{fill:var(--v-mute)}
.vp-note{fill:var(--v-mute);font-size:21px}
.vp-halo{stroke:var(--v-bg);stroke-width:6;stroke-linejoin:round;paint-order:stroke}
</style>""")
a(f'<rect class="vp-bg" width="{W}" height="{H}"/>')

# Key lines (mm)
N_WALL, CN, CS, S_WALL = 16600, 4900, 1940, -9850     # north facade, corridor north/south walls, south facade
E_WALL = 25820                                        # east facade (633 and stair)
OUTLINE = P((-18000, CS), (-18000, 18400), (-13400, 18400), (-13400, N_WALL), (18830, N_WALL), (18830, 18500),
            (21000, 18500), ("A", 1370, 22370, 17130), (22370, 12500), (24400, 12500), ("A", 1420, E_WALL, 11080),
            (E_WALL, -3530), ("A", 1420, 24400, -4950), (22370, -4950), (22370, -10360), ("A", 1370, 21000, -11730),
            (18830, -11730), (18830, S_WALL), (-13400, S_WALL), (-13400, -11730), (-16400, -11730), (-16400, CS), (-18000, CS))
a(f'<path class="vp-floor" d="{OUTLINE} Z"/>')


def room(cls, *pts):
    a(f'<path class="{cls}" d="{P(*pts)} Z"/>')


def box(cls, x1, y1, x2, y2):
    room(cls, (x1, y1), (x2, y1), (x2, y2), (x1, y2))


# West of this wing (estimated from the typical-floor plan): corridor to the central block,
# lift lobby and the main staircase bay
box("vp-estfloor", -25000, CS, -18000, CN)
box("vp-estfloor", -20500, S_WALL, -16400, CS)
room("vp-est", (-24100, CS), (-20500, CS), (-20500, -11300), ("A", 1500, -22000, -12800), (-22600, -12800), ("A", 1500, -24100, -11300))
for i in range(12):
    y = -1000 - i * 800
    a(f'<line class="vp-stair" x1="{X(-23800)}" y1="{Y(y)}" x2="{X(-20800)}" y2="{Y(y)}"/>')
a(f'<line class="vp-stair" x1="{X(-22300)}" y1="{Y(-700)}" x2="{X(-22300)}" y2="{Y(-10000)}"/>')
# North side
box("vp-svc", -18000, CN, -13400, 18400)                       # gents
box("vp-conf", -13400, CN, -2900, N_WALL)                      # 625
box("vp-conf", -2900, CN, 6100, N_WALL)                        # 627
box("vp-conf", 6100, CN, 15170, N_WALL)                        # 629
box("vp-room", 15170, CN, 18830, N_WALL)                       # 631
room("vp-svc", (18830, 12500), (18830, 18500), (21000, 18500), ("A", 1370, 22370, 17130), (22370, 12500))  # ladies
room("vp-conf", (20455, CN), (20455, 12500), (24400, 12500), ("A", 1420, E_WALL, 11080), (E_WALL, CN))       # 633
# South side
box("vp-svc", -16400, -11730, -13400, CS)                      # lift core
box("vp-room", -13400, S_WALL, -6430, CS)                      # 630
box("vp-conf", -6430, S_WALL, 770, CS)                         # 632
box("vp-open", 770, S_WALL, 7970, CS)                          # refreshment
a(f'<path class="vp-wall" d="{P((770, CS), (770, S_WALL), (7970, S_WALL), (7970, CS))}"/>')
room("vp-conf", (7970, CS), (22370, CS), (22370, -10360), ("A", 1370, 21000, -11730), (18830, -11730), (18830, S_WALL), (7970, S_WALL))  # 634
room("vp-svc", (22370, CS), (E_WALL, CS), (E_WALL, -3530), ("A", 1420, 24400, -4950), (22370, -4950))       # stair

# Columns (from the drawing's column grid)
cols = [(-6430, 16300), (800, 16300), (8000, 16300), (15200, 16300), (-13300, 5200), (-6430, 5200), (800, 5200),
        (8000, 5200), (15200, 5200), (21900, 5200), (-6430, 1600), (800, 1600), (8000, 1600), (15200, 1600),
        (21900, 1600), (800, -9500), (8000, -9500), (15200, -9500), (-6430, -9500)]
for cx, cy in cols:
    a(f'<rect class="vp-col" x="{X(cx) - 15}" y="{Y(cy) - 15}" width="30" height="30"/>')

a(f'<path class="vp-outline" d="{P((-18000, CN), (-18000, 18400), (-13400, 18400), (-13400, N_WALL), (18830, N_WALL), (18830, 18500), (21000, 18500), ("A", 1370, 22370, 17130), (22370, 12500), (24400, 12500), ("A", 1420, E_WALL, 11080), (E_WALL, -3530), ("A", 1420, 24400, -4950), (22370, -4950), (22370, -10360), ("A", 1370, 21000, -11730), (18830, -11730), (18830, S_WALL), (-13400, S_WALL), (-13400, -11730), (-16400, -11730), (-16400, CS))}"/>')
a(f'<path class="vp-openend" d="{P((-25000, CS), (-25000, CN))}"/>')


def door(x, y, w=900):
    a(f'<rect class="vp-door" x="{X(x) - w / S / 2}" y="{Y(y) - 7}" width="{w / S}" height="14"/>')


for x in (-14650, -12850, -2350, 7100, 18350, 21100):
    door(x, CN)
door(19640, CN, 1500)                                          # passage to ladies toilets
for x in (-12850, -5600, 8900, 16150, 25300):
    door(x, CS)

# Stair treads
for i in range(10):
    y = -800 - i * 330
    a(f'<line class="vp-stair" x1="{X(22650)}" y1="{Y(y)}" x2="{X(25500)}" y2="{Y(y)}"/>')
a(f'<line class="vp-stair" x1="{X(24070)}" y1="{Y(-600)}" x2="{X(24070)}" y2="{Y(-4100)}"/>')


def lift(y1, y2):
    x1, x2 = -16150, -13650
    a(f'<rect class="vp-lift" x="{X(x1)}" y="{Y(y2)}" width="{(x2 - x1) / S}" height="{(y2 - y1) / S}" rx="6"/>')
    cx, cy = X((x1 + x2) / 2), Y((y1 + y2) / 2)
    a(f'<path class="vp-lift-i" d="M{cx - 14},{cy - 6} l14,-18 l14,18 Z M{cx - 14},{cy + 6} l14,18 l14,-18 Z"/>')


for y1, y2 in ((-1200, 850), (-6000, -3500), (-8700, -6200), (-11300, -8900)):
    lift(y1, y2)


def text(x, y, s, cls, anchor="middle", extra=""):
    a(f'<text class="{cls}" x="{X(x)}" y="{Y(y)}" text-anchor="{anchor}"{extra}>{s}</text>')


def conf(cx, cy, num, size=52):
    text(cx, cy + 750, "ROOM", "vp-k")
    text(cx, cy - 650, f"EEE {num}", "vp-n", extra=f' style="font-size:{size}px"')


conf(-8150, 10750, 625)
conf(1600, 10750, 627)
conf(10635, 10750, 629)
conf(23140, 8700, 633, 44)
conf(-2830, -3950, 632)
conf(15170, -3950, 634, 60)
text(-9915, -4200, "IICT 630", "vp-small")
text(4370, -4200, "Refreshment", "vp-small", extra=' style="font-size:28px;font-weight:800"')
a(f'<text class="vp-small" transform="translate({X(17200)} {Y(10750)}) rotate(-90)" text-anchor="middle">EEE 631</text>')
text(4000, 3150, "C O R R I D O R", "vp-corr")

# Restroom pictograms (ISO 7001 style figures)
MAN = ("M-9,-36 a9,9 0 1,0 18,0 a9,9 0 1,0 -18,0 Z "
       "M-16,-22 h32 a4,4 0 0,1 4,4 v30 a3.5,3.5 0 0,1 -7,0 v-26 h-2 v70 a4.5,4.5 0 0,1 -9,0 v-40 h-4 v40 "
       "a4.5,4.5 0 0,1 -9,0 v-70 h-2 v26 a3.5,3.5 0 0,1 -7,0 v-30 a4,4 0 0,1 4,-4 Z")
WOMAN = ("M-9,-36 a9,9 0 1,0 18,0 a9,9 0 1,0 -18,0 Z "
         "M-12,-22 h24 a4,4 0 0,1 4,3 l8,28 a3.5,3.5 0 0,1 -6.7,2 l-7,-24 h-1.5 l12,42 h-10 v23 a4,4 0 0,1 -8,0 v-23 h-4 v23 "
         "a4,4 0 0,1 -8,0 v-23 h-10 l12,-42 h-1.5 l-7,24 a3.5,3.5 0 0,1 -6.7,-2 l8,-28 a4,4 0 0,1 4,-3 Z")
a(f'<path class="vp-pict" transform="translate({X(-15700)} {Y(12200)}) scale(1.2)" d="{MAN}"/>')
text(-15700, 9700, "Gents", "vp-small")
a(f'<path class="vp-pict" transform="translate({X(20600)} {Y(16000)}) scale(0.95)" d="{WOMAN}"/>')
text(20600, 13700, "Ladies", "vp-small")

text(-14900, -12700, "LIFTS", "vp-small", extra=' font-weight="800"')
text(-22300, -4300, "MAIN", "vp-small vp-halo", extra=' font-weight="800"')
a(f'<text class="vp-small vp-halo" x="{X(-22300)}" y="{Y(-5300)}" text-anchor="middle" font-weight="800">STAIRS</text>')
text(-22300, -14200, "(position estimated)", "vp-note")
a(f'<text class="vp-small" transform="translate({X(-18450)} {Y(-4000)}) rotate(-90)" text-anchor="middle">LIFT LOBBY</text>')
a(f'<path class="vp-arrow" d="M{X(-25000) + 4},{Y(3420)} l22,-13 v26 Z"/>')
text(-24200, 3150, "To central block &amp; main entrance", "vp-note", anchor="start")

# Fire exit
a(f'<g transform="translate({X(24070)} {Y(-1500)})"><rect class="vp-exit" x="-56" y="-21" width="112" height="42" rx="8"/>'
  f'<text class="vp-exit-t" x="0" y="8" text-anchor="middle">EXIT</text></g>')
text(E_WALL, -6200, "STAIRS", "vp-exit-l", anchor="end")
text(E_WALL, -7300, "FIRE EXIT", "vp-exit-l", anchor="end")

# North arrow, title, legend
a(f'<g class="vp-north" transform="translate({X(-10800)} {Y(-12400)})"><path d="M0,-34 L14,8 L0,1 L-14,8 Z"/>'
  f'<text x="0" y="34" text-anchor="middle" font-size="22" font-weight="800">N</text></g>')
text(-9600, -12950, "6th floor · ECE Building, BUET", "vp-small", anchor="start", extra=' style="font-size:28px"')
a(f'<rect class="vp-conf" x="{X(6000)}" y="{Y(-12400)}" width="42" height="32" rx="4"/>')
text(7900, -13050, "Conference session rooms", "vp-small", anchor="start")
a("</svg>")
open(OUT, "w", encoding="utf-8").write("\n".join(o))
print(W, H)
