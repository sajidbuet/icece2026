"""Themed south elevation of the ECE Building (the entrance side), simplified from the SOUTH
ELEVATION in '15-17ELE.dwg'. Horizontal positions measured off the drawing (mm from the left/west
end); floor levels from the sections in '13-14SEC.dwg' (G +0, 1st +4200, then 3600 per floor,
roof +43800). Seen from the south, the east wing is on the right."""
import sys

OUT = sys.argv[1]
K = 100.0          # mm per SVG unit
ML, GY = 40, 560   # left margin, ground line y
W, H = 1520, 640


def X(mm): return round(ML + mm / K, 1)
def Y(mm): return round(GY - mm / K, 1)


def level(n):      # slab level of floor n (0 = ground)
    return 0 if n == 0 else 4200 + (n - 1) * 3600


ROOF = 43800
F6, F7 = level(6), level(7)

o = []
a = o.append
a(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" class="venue-svg venue-svg--elev" role="img" aria-labelledby="ve-title ve-desc">')
a('<title id="ve-title">ECE Building, south elevation</title>')
a('<desc id="ve-desc">South side of the ECE Building, BUET, where the main entrance is: ground floor plus eleven floors, two classroom '
  'wings either side of a glazed central block, with the entrance canopy in the middle. The 6th floor of the east wing (right), '
  'where the conference rooms are, is highlighted.</desc>')
a("""<style>
.venue-svg{--v-bg:var(--bg2,#fff);--v-ink:var(--text,rgba(10,12,18,.92));--v-mute:var(--muted,rgba(10,12,18,.62));--v-hi:var(--brand,#0ea97a);--v-hi2:var(--brand2,#2f6bff);font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
@media (prefers-color-scheme:dark){.venue-svg{--v-bg:var(--bg2,#0f1420);--v-ink:var(--text,rgba(255,255,255,.92));--v-mute:var(--muted,rgba(255,255,255,.68));--v-hi:var(--brand,#7cf7c6);--v-hi2:var(--brand2,#8bb7ff)}}
.ve-bg{fill:var(--v-bg)}
.ve-mass{fill:var(--v-ink);fill-opacity:.06;stroke:var(--v-ink);stroke-opacity:.7;stroke-width:1.6}
.ve-tower{fill:var(--v-ink);fill-opacity:.11;stroke:var(--v-ink);stroke-opacity:.7;stroke-width:1.6}
.ve-glass{fill:var(--v-hi2);fill-opacity:.16}
.ve-win{fill:var(--v-hi2);fill-opacity:.28}
.ve-line{stroke:var(--v-ink);stroke-opacity:.28;stroke-width:1}
.ve-slab{stroke:var(--v-ink);stroke-opacity:.45;stroke-width:1.4}
.ve-ground{stroke:var(--v-ink);stroke-opacity:.7;stroke-width:2}
.ve-hi{fill:var(--v-hi);fill-opacity:.42}
.ve-hi-box{fill:none;stroke:var(--v-hi);stroke-width:2.5}
.ve-truss{fill:none;stroke:var(--v-ink);stroke-opacity:.75;stroke-width:1.3}
.ve-post{fill:var(--v-ink);fill-opacity:.6}
.ve-fl{fill:var(--v-mute);font-size:11px}
.ve-ent{fill:var(--v-ink);font-size:13px;font-weight:800}
.ve-dir{fill:var(--v-mute);font-size:12px;font-weight:600;letter-spacing:.06em}
.ve-step{stroke:var(--v-ink);stroke-opacity:.6;stroke-width:1}
.ve-halo{stroke:var(--v-bg);stroke-width:4;stroke-linejoin:round;paint-order:stroke}
</style>""")
a(f'<rect class="ve-bg" width="{W}" height="{H}"/>')


def rect(cls, x1, y1, x2, y2):
    a(f'<rect class="{cls}" x="{X(x1)}" y="{Y(y2)}" width="{round((x2 - x1) / K, 1)}" height="{round((y2 - y1) / K, 1)}"/>')


def hline(cls, x1, x2, y):
    a(f'<line class="{cls}" x1="{X(x1)}" y1="{Y(y)}" x2="{X(x2)}" y2="{Y(y)}"/>')


def vline(cls, x, y1, y2):
    a(f'<line class="{cls}" x1="{X(x)}" y1="{Y(y1)}" x2="{X(x)}" y2="{Y(y2)}"/>')


# Building parts (mm from the west end, as seen from the south)
END_W, WING_W, CORE_W, LINK_W = (0, 7300), (7300, 39100), (39100, 50650), (50650, 53720)
CENTRAL = (53720, 89810)
LINK_E, CORE_E, WING_E, END_E = (89810, 92940), (92940, 104370), (104370, 136300), (136300, 143500)
SLOT_W, SLOT_E = (42340, 46950), (96510, 101230)      # glazed slots in the cores
TOWER_TOP, WING_TOP, CENTRAL_TOP, PILASTER_TOP = 49500, 46800, 46800, 48000
PIL = 1900                                            # pilaster width

# Wings: ribbon windows on floors 1-11, shopfront glazing on the ground floor
for x1, x2 in (WING_W, WING_E):
    rect("ve-mass", x1, 0, x2, WING_TOP)
    for n in range(1, 12):
        y = level(n)
        top = level(n + 1) if n < 11 else ROOF
        rect("ve-win", x1, y + 1100, x2, top - 500)
        m = x1
        while m < x2:
            vline("ve-line", m, y + 1100, top - 500)
            m += 1800
        hline("ve-slab", x1, x2, y)
    rect("ve-glass", x1, 0, x2, level(1) - 900)
    m = x1
    while m < x2:
        vline("ve-line", m, 0, level(1) - 900)
        m += 1800
    hline("ve-slab", x1, x2, ROOF)
# Links (glazed)
for x1, x2 in (LINK_W, LINK_E):
    rect("ve-mass", x1, 0, x2, CENTRAL_TOP)
    rect("ve-glass", x1 + 200, 300, x2 - 200, ROOF - 700)
    for n in range(1, 12):
        hline("ve-slab", x1, x2, level(n))
# Central block: curtain wall from floor 2 up, punched windows at the top, band on floor 1
rect("ve-mass", CENTRAL[0], 0, CENTRAL[1], CENTRAL_TOP)
cw1, cw2 = CENTRAL[0] + PIL, CENTRAL[1] - PIL
rect("ve-glass", cw1, level(2) + 1400, cw2, level(11) + 900)
m = cw1
while m <= cw2:
    vline("ve-line", m, level(2) + 1400, level(11) + 900)
    m += 1800
for n in range(3, 12):
    hline("ve-slab", cw1, cw2, level(n))
for i in range(8):                                    # punched windows on the top floor
    x = cw1 + 2600 + i * 3900
    rect("ve-win", x, ROOF - 3000, x + 1800, ROOF - 1200)
for i in range(7):                                    # first-floor band
    x = cw1 + 1200 + i * 4700
    rect("ve-win", x, level(1) + 1100, x + 2400, level(1) + 2700)
rect("ve-glass", cw1, 0, cw2, level(1) - 1100)        # ground-floor glazing
rect("ve-tower", CENTRAL[0], 0, cw1, PILASTER_TOP)    # pilasters
rect("ve-tower", cw2, 0, CENTRAL[1], PILASTER_TOP)
# Cores (with a tall glazed slot) and end towers (with fins on the outer edge)
for (x1, x2), (s1, s2) in ((CORE_W, SLOT_W), (CORE_E, SLOT_E)):
    rect("ve-tower", x1, 0, x2, TOWER_TOP)
    rect("ve-glass", s1, 400, s2, TOWER_TOP - 4300)
    for n in range(1, 12):
        hline("ve-line", s1, s2, level(n))
    vline("ve-line", (s1 + s2) / 2, 400, TOWER_TOP - 4300)
for (x1, x2), fins in ((END_W, (600, 1100, 3000, 3500)), (END_E, (3700, 4200, 6100, 6600))):
    rect("ve-tower", x1, 0, x2, TOWER_TOP)
    for f in fins:
        vline("ve-line", x1 + f, 300, TOWER_TOP - 300)

# Entrance: canopy (truss on two posts) over steps, centre of the south side
C1, C2 = 62700, 80600            # canopy
P1, P2 = 64600, 78600            # posts
rect("ve-glass", P1, 0, P2, level(1) - 300)
for i in range(5):
    hline("ve-step", P1 + 600, P2 - 600, 120 + i * 260)
TB, TT = 5000, 6100              # truss bottom/top
n = 14
pts = [(C1 + (C2 - C1) * i / n, TT if i % 2 else TB) for i in range(n + 1)]
a(f'<path class="ve-truss" d="M{X(C1)},{Y(TT)} H{X(C2)} M{X(C1)},{Y(TB)} H{X(C2)} M'
  + " L".join(f"{X(x)},{Y(y)}" for x, y in pts) + '"/>')
for p in (P1, P2):
    rect("ve-post", p - 250, 0, p + 250, TB)

# 6th floor of the east wing (right): its core, the wing and the end tower
EAST = (CORE_E[0], END_E[1])
rect("ve-hi", EAST[0], F6, EAST[1], F7)
rect("ve-hi-box", EAST[0], F6, EAST[1], F7)

# Ground, floor numbers, labels
a(f'<line class="ve-ground" x1="10" y1="{GY}" x2="{W - 10}" y2="{GY}"/>')
for n in range(1, 12):
    a(f'<text class="ve-fl" x="{X(END_E[1]) + 8}" y="{Y(level(n) + 1800) + 4}">{n}</text>')
a(f'<text class="ve-fl" x="{X(END_E[1]) + 8}" y="{Y(1800) + 4}">G</text>')
a(f'<text class="ve-ent ve-halo" x="{X((C1 + C2) / 2)}" y="{GY + 22}" text-anchor="middle">Main entrance</text>')
a(f'<text class="ve-dir" x="{X(0)}" y="{GY + 22}">WEST</text>')
a(f'<text class="ve-dir" x="{X(END_E[1])}" y="{GY + 22}" text-anchor="end">EAST</text>')
a(f'<text class="ve-fl" x="{W - 12}" y="{H - 12}" text-anchor="end">South elevation (simplified)</text>')
a("</svg>")
open(OUT, "w", encoding="utf-8").write("\n".join(o))
