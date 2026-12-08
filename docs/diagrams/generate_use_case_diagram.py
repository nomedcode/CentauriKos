"""Generate the CentauriKos UML use case diagram.

Run: python3 docs/diagrams/generate_use_case_diagram.py
Output: docs/diagrams/use-case.svg
PNG copy: render the SVG with Chrome, which honours the embedded Amazon Ember font
(rsvg-convert ignores @font-face and falls back to Arial):
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1600,1560 --screenshot=docs/diagrams/use-case.png "file://$PWD/docs/diagrams/use-case.svg"

Standard UML 2.5 notation: stick-figure actors outside the system boundary, one
association line per actor and use case, «extend» as a dashed line with an open
arrowhead pointing at the base use case, and actor generalization as a solid line
with a hollow triangle. Use case IDs (UC-xx) are not drawn; they key the table in docs/use-cases.md.
The script fails if a line crosses a use case it does not belong to.
"""

from base64 import b64encode
from html import escape
from math import cos, hypot, radians, sin
from pathlib import Path

HERE = Path(__file__).resolve().parent
FONT_FILES = HERE / "fonts"
FONT_CSS = "".join(
    '@font-face{font-family:"Amazon Ember";font-style:normal;'
    f'font-weight:{weight};src:url("data:font/woff2;base64,'
    f'{b64encode((FONT_FILES / f"amazon-ember-{style}.woff2").read_bytes()).decode()}"'
    ') format("woff2");}'
    for weight, style in [(400, "regular"), (700, "bold")]
)
INK = "#232f3e"
MUTED = "#596775"
WIDTH, HEIGHT = 1600, 1560

# AWS-style gradients (top, bottom), one per use case group.
GROUPS = [
    ("Jelajahi kos", ("#1b96bb", "#006c92"), ["UC-01", "UC-02", "UC-03", "UC-04", "UC-05"]),
    ("Akun", ("#eb398b", "#bc1063"), ["UC-06", "UC-07"]),
    ("Sewa & pembayaran", ("#e94463", "#bb2340"), ["UC-08", "UC-09", "UC-10", "UC-11", "UC-12", "UC-13"]),
    ("Kelola kos", ("#b17f55", "#845837"), ["UC-14", "UC-15", "UC-16"]),
    ("Sewa & keuangan pemilik", ("#91af34", "#658313"), ["UC-17", "UC-18", "UC-19", "UC-20"]),
    ("Administrasi", ("#a967dd", "#783baa"), [f"UC-{n}" for n in range(21, 28)]),
]
GROUP_OF = {uc: index for index, (_, _, ucs) in enumerate(GROUPS) for uc in ucs}
RX, RY = 130, 29  # use case ellipse radii

L, C, R = 490, 800, 1110  # use case column centres

# id: (name, cx, cy)
USE_CASES = {
    "UC-01": ("Cari kos", L, 240),
    "UC-02": ("Filter kos", C, 160),
    "UC-03": ("Lihat detail kos", L, 330),
    "UC-04": ("Daftar akun", L, 420),
    "UC-05": ("Langganan newsletter", L, 510),
    "UC-06": ("Login", C, 700),
    "UC-07": ("Kelola profil", C, 790),
    "UC-08": ("Simpan kos favorit", L, 900),
    "UC-09": ("Ajukan sewa", L, 980),
    "UC-10": ("Lihat riwayat sewa", L, 1100),
    "UC-11": ("Batalkan sewa", C, 1020),
    "UC-12": ("Bayar sewa via QRIS", L, 1260),
    "UC-13": ("Beri ulasan", C, 1180),
    "UC-14": ("Kelola data kos", R, 130),
    "UC-15": ("Kelola foto kos", R, 210),
    "UC-16": ("Kelola tipe kamar", R, 290),
    "UC-17": ("Kelola pengajuan sewa", R, 370),
    "UC-18": ("Lihat dashboard & saldo", R, 450),
    "UC-19": ("Kelola rekening bank", R, 530),
    "UC-20": ("Ajukan penarikan dana", R, 610),
    "UC-21": ("Lihat dashboard admin", R, 930),
    "UC-22": ("Kelola pengguna", R, 1010),
    "UC-23": ("Moderasi kos", R, 1090),
    "UC-24": ("Pantau transaksi", R, 1170),
    "UC-25": ("Proses penarikan dana", R, 1250),
    "UC-26": ("Kelola fasilitas", R, 1330),
    "UC-27": ("Kelola pengaturan", R, 1410),
}

# key: (name, subtitle, cx, top of figure)
ACTORS = {
    "pengunjung": ("Pengunjung", None, 120, 330),
    "pencari": ("Pencari Kos", None, 120, 700),
    "doku": ("DOKU", "(Payment Gateway)", 120, 1224),
    "pemilik": ("Pemilik Kos", None, 1480, 640),
    "admin": ("Admin", None, 1480, 820),
}

# Each actor and its association lines share one colour (darker AWS tones, readable as thin lines).
ACTOR_COLORS = {
    "pengunjung": "#006c92",  # blue
    "pencari": "#bb2340",     # red
    "doku": "#c45500",        # orange
    "pemilik": "#5c7a10",     # green
    "admin": "#783baa",       # purple
}

ASSOCIATIONS = {
    "pengunjung": ["UC-01", "UC-03", "UC-04", "UC-05"],
    "pencari": ["UC-06", "UC-07", "UC-08", "UC-09", "UC-10"],
    "doku": ["UC-12"],
    "pemilik": ["UC-06", "UC-07"] + [f"UC-{n}" for n in range(14, 21)],
    "admin": ["UC-06", "UC-07"] + [f"UC-{n}" for n in range(21, 28)],
}

# (extension, base): the extension is optional behaviour inserted into the base.
# (extension, base, angle on extension, angle on base, bend, label dx, label dy)
# Angles are degrees around the ellipse (0 = right, 90 = bottom); bend is how far the
# curve leaves each oval before turning (0 = straight line).
EXTENDS = [
    ("UC-02", "UC-01", 180, -35, 70, 4, -26),
    ("UC-11", "UC-10", 180, -30, 50, 70, 22),
    ("UC-13", "UC-10", 180, 30, 50, 70, -22),
    ("UC-12", "UC-10", -90, 90, 0, 44, 0),
]

# (child, parent, route): the child inherits every use case of the parent. A route of
# None is a straight line between the figures; otherwise it is the corner points of a
# path drawn around the outside of the system boundary.
GENERALIZATIONS = [("pencari", "pengunjung", None)]

# Pemilik and Admin both sit on the right and both use Login and Kelola profil, so
# Pemilik -> Kelola profil must cross Admin -> Login (the graph K2,3 cannot be drawn
# otherwise without a line looping around the outside). That one crossing is accepted.
ALLOWED_CROSSINGS = {frozenset({"pemilik-UC-07", "admin-UC-06"})}


def hand(actor, toward_x):
    """Where association lines leave an actor: the end of the arm facing the use case."""
    _, _, cx, top = ACTORS[actor]
    return (cx + 26 if toward_x > cx else cx - 26), top + 36


def on_ellipse(uc, degrees):
    """Point on a use case outline and the outward normal there."""
    _, cx, cy = USE_CASES[uc]
    t = radians(degrees)
    nx, ny = cos(t) * RY, sin(t) * RX
    length = hypot(nx, ny)
    return (cx + RX * cos(t), cy + RY * sin(t)), (nx / length, ny / length)


def bezier(p0, p1, p2, p3, t):
    u = 1 - t
    return tuple(u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d
                 for a, b, c, d in zip(p0, p1, p2, p3))


def extend_curve(ext, base, ext_angle, base_angle, bend):
    """Control points of the «extend» curve, leaving and entering the ovals at right angles."""
    p0, n0 = on_ellipse(ext, ext_angle)
    p3, n3 = on_ellipse(base, base_angle)
    p1 = (p0[0] + n0[0] * bend, p0[1] + n0[1] * bend)
    p2 = (p3[0] + n3[0] * bend, p3[1] + n3[1] * bend)
    return p0, p1, p2, p3


def rounded(points, radius=18):
    """SVG path through the points with rounded corners."""
    path = f"M {points[0][0]} {points[0][1]}"
    for prev, corner, nxt in zip(points, points[1:], points[2:]):
        def toward(a, b):
            length = hypot(b[0] - a[0], b[1] - a[1])
            r = min(radius, length / 2)
            return a[0] + (b[0] - a[0]) * r / length, a[1] + (b[1] - a[1]) * r / length
        enter, leave = toward(corner, prev), toward(corner, nxt)
        path += f" L {enter[0]:.1f} {enter[1]:.1f} Q {corner[0]} {corner[1]} {leave[0]:.1f} {leave[1]:.1f}"
    return path + f" L {points[-1][0]} {points[-1][1]}"


def intersection(a, b, c, d):
    """Point where segments ab and cd cross, or None."""
    den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0])
    if den == 0:
        return None
    t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den
    u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den
    if 0 <= t <= 1 and 0 <= u <= 1:
        return a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])
    return None


def line_crossings(lines):
    """Pairs of lines that cross. Lines that share an actor or use case may meet at it."""
    found = []
    for i, (name_a, ends_a, pts_a) in enumerate(lines):
        for name_b, ends_b, pts_b in lines[i + 1:]:
            shared = ends_a & ends_b
            meets = [p for p in (pts_a[0], pts_a[-1], pts_b[0], pts_b[-1])] if shared else []
            hit = None
            for a, b in zip(pts_a, pts_a[1:]):
                for c, d in zip(pts_b, pts_b[1:]):
                    point = intersection(a, b, c, d)
                    if point and all(hypot(point[0] - m[0], point[1] - m[1]) > 30 for m in meets):
                        hit = point
                        break
                if hit:
                    break
            if hit and frozenset({name_a, name_b}) not in ALLOWED_CROSSINGS:
                found.append(f"{name_a} crosses {name_b} at ({hit[0]:.0f}, {hit[1]:.0f})")
    return found


def crosses(points, skip):
    """Use cases (other than skip) that a polyline passes through, with a small margin."""
    hits = set()
    for uc, (_, cx, cy) in USE_CASES.items():
        if uc in skip:
            continue
        for x, y in points:
            if ((x - cx) / (RX + 6)) ** 2 + ((y - cy) / (RY + 6)) ** 2 < 1:
                hits.add(uc)
                break
    return hits


class Diagram:
    def __init__(self, title, description):
        self.parts = [
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{HEIGHT}" '
            f'viewBox="0 0 {WIDTH} {HEIGHT}" role="img" aria-labelledby="title description">',
            f'<title id="title">{escape(title)}</title>',
            f'<desc id="description">{escape(description)}</desc>',
            f'<style>{FONT_CSS}</style>',
            '<defs>',
            # Open arrowhead for «extend» dependencies.
            '<marker id="open-arrow" viewBox="0 0 20 20" refX="18" refY="10" markerWidth="20" '
            'markerHeight="20" markerUnits="userSpaceOnUse" orient="auto">'
            f'<path d="M3 3L18 10L3 17" fill="none" stroke="{INK}" stroke-width="2.2" '
            'stroke-linecap="round" stroke-linejoin="round"/></marker>',
            # Hollow triangle for generalization.
            '<marker id="generalize" viewBox="0 0 24 24" refX="22" refY="12" markerWidth="24" '
            'markerHeight="24" markerUnits="userSpaceOnUse" orient="auto">'
            f'<path d="M2 2L22 12L2 22z" fill="white" stroke="{INK}" stroke-width="2" '
            'stroke-linejoin="round"/></marker>',
            '<filter id="uc-shadow" x="-10%" y="-20%" width="120%" height="160%" '
            'color-interpolation-filters="sRGB"><feDropShadow dx="0" dy="3" '
            'stdDeviation="2.5" flood-color="#232f3e" flood-opacity="0.24"/></filter>',
            *(f'<linearGradient id="uc-{index}" x1="0%" y1="0%" x2="0%" y2="100%">'
              f'<stop offset="0%" stop-color="{top}"/><stop offset="100%" stop-color="{bottom}"/>'
              '</linearGradient>'
              for index, (_, (top, bottom), _) in enumerate(GROUPS)),
            '</defs>',
            f'<rect width="{WIDTH}" height="{HEIGHT}" fill="white"/>',
        ]

    def text(self, x, y, value, size=17, color=INK, weight=400, anchor="middle", halo=False):
        # A white halo keeps a label readable where it sits on a line.
        outline = ' stroke="white" stroke-width="5" paint-order="stroke"' if halo else ""
        self.parts.append(
            f'<text x="{x}" y="{y}" fill="{color}" font-family="Amazon Ember, Arial, sans-serif" '
            f'font-size="{size}" font-weight="{weight}" text-anchor="{anchor}" '
            f'dominant-baseline="central"{outline}>{escape(value)}</text>'
        )

    def generalization(self, path):
        """Solid line with a hollow triangle at the parent actor."""
        self.parts.append(f'<path d="{path}" fill="none" stroke="{INK}" stroke-width="2" '
                          'marker-end="url(#generalize)"/>')

    def association(self, p0, p1, p2, p3, color):
        """Solid, curved actor–use case association (no arrowhead in UML)."""
        points = " ".join(f"{x:.1f} {y:.1f}" for x, y in (p1, p2, p3))
        self.parts.append(f'<path d="M {p0[0]:.1f} {p0[1]:.1f} C {points}" fill="none" '
                          f'stroke="{color}" stroke-width="1.8"/>')

    def curve(self, p0, p1, p2, p3):
        """Dashed «extend» dependency with an open arrowhead at the base use case."""
        points = " ".join(f"{x:.1f} {y:.1f}" for x, y in (p1, p2, p3))
        self.parts.append(f'<path d="M {p0[0]:.1f} {p0[1]:.1f} C {points}" fill="none" '
                          f'stroke="{INK}" stroke-width="2" stroke-dasharray="9 6" '
                          'marker-end="url(#open-arrow)"/>')

    def boundary(self, x, y, w, h, name):
        self.parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="white" '
                          f'stroke="{INK}" stroke-width="1.8"/>')
        self.text(x + w / 2, y + 30, name, 22, weight=700)

    def actor(self, key):
        name, subtitle, cx, top = ACTORS[key]
        self.parts.append(
            f'<g fill="white" stroke="{ACTOR_COLORS[key]}" stroke-width="2.4" stroke-linecap="round">'
            f'<circle cx="{cx}" cy="{top + 12}" r="12"/>'
            f'<path d="M{cx} {top + 24}V{top + 58}M{cx - 26} {top + 36}H{cx + 26}'
            f'M{cx - 20} {top + 86}L{cx} {top + 58}L{cx + 20} {top + 86}" fill="none"/></g>'
        )
        self.text(cx, top + 108, name, 19, ACTOR_COLORS[key], weight=700)
        if subtitle:
            self.text(cx, top + 130, subtitle, 15, MUTED)

    def use_case(self, uc):
        name, cx, cy = USE_CASES[uc]
        group = GROUP_OF[uc]
        bottom = GROUPS[group][1][1]
        self.parts.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{RX}" ry="{RY}" '
                          f'fill="url(#uc-{group})" stroke="{bottom}" stroke-width="1.5" '
                          'filter="url(#uc-shadow)"/>')
        self.text(cx, cy, name, 17, "white", weight=700)

    def legend(self, y):
        """One swatch per use case group, centred under the system boundary."""
        items = [(index, name, 30 + len(name) * 7.4) for index, (name, _, _) in enumerate(GROUPS)]
        gap = 36
        x = WIDTH / 2 - (sum(w for _, _, w in items) + gap * (len(items) - 1)) / 2
        for index, name, w in items:
            self.parts.append(f'<ellipse cx="{x + 11}" cy="{y}" rx="11" ry="8" '
                              f'fill="url(#uc-{index})" stroke="{GROUPS[index][1][1]}" stroke-width="1"/>')
            self.text(x + 30, y, name, 15, MUTED, anchor="start")
            x += w + gap

    def save(self, name):
        (HERE / name).write_text("\n".join(self.parts + ["</svg>"]) + "\n")


def use_case_diagram():
    names = {uc: name for uc, (name, _, _) in USE_CASES.items()}
    actor_names = {key: name for key, (name, _, _, _) in ACTORS.items()}
    description = " ".join(
        [f"{actor_names[a]}: " + ", ".join(f"{uc} {names[uc]}" for uc in ucs) + "."
         for a, ucs in ASSOCIATIONS.items()]
        + [f"{ext} {names[ext]} «extend» {base} {names[base]}." for ext, base, *_ in EXTENDS]
        + [f"{actor_names[c]} adalah turunan (generalisasi) dari {actor_names[p]}."
           for c, p, _ in GENERALIZATIONS]
    )
    d = Diagram("Diagram use case CentauriKos", description)
    d.boundary(250, 40, 1100, 1430, "Sistem CentauriKos")

    problems = []
    lines = []  # (name, actors and use cases it touches, sampled points) for the crossing check
    for actor, ucs in ASSOCIATIONS.items():
        for uc in ucs:
            _, cx, cy = USE_CASES[uc]
            start = hand(actor, cx)
            # Attach at the oval's near side so fanned lines clear the neighbouring ovals.
            end = (cx - RX if start[0] < cx else cx + RX, cy)
            # Leave the actor already heading toward the use case, arrive horizontally.
            dx, dy = end[0] - start[0], end[1] - start[1]
            control = (start, (start[0] + dx * 0.4, start[1] + dy * 0.2),
                       (end[0] - dx * 0.45, end[1]), end)
            hits = crosses([bezier(*control, i / 200) for i in range(201)], {uc})
            if hits:
                problems.append(f"{actor} -> {uc} crosses {sorted(hits)}")
            lines.append((f"{actor}-{uc}", {actor, uc}, [bezier(*control, i / 60) for i in range(61)]))
            d.association(*control, ACTOR_COLORS[actor])

    labels = []
    for ext, base, ext_angle, base_angle, bend, dx, dy in EXTENDS:
        control = extend_curve(ext, base, ext_angle, base_angle, bend)
        hits = crosses([bezier(*control, i / 200) for i in range(201)], {ext, base})
        if hits:
            problems.append(f"«extend» {ext} -> {base} crosses {sorted(hits)}")
        lines.append((f"{ext} «extend» {base}", {ext, base}, [bezier(*control, i / 60) for i in range(61)]))
        d.curve(*control)
        mx, my = bezier(*control, 0.5)
        labels.append((mx + dx, my + dy))

    for child, parent, route in GENERALIZATIONS:
        if route is None:
            _, child_subtitle, cx, top = ACTORS[child]
            _, subtitle, px, ptop = ACTORS[parent]
            if top > ptop:  # child below parent: from the child's head up to the parent's label
                route = [(cx, top - 6), (px, ptop + (142 if subtitle else 124))]
            else:  # child above parent: from the child's label down to the parent's head
                route = [(cx, top + (142 if child_subtitle else 124)), (px, ptop - 4)]
        lines.append((f"{child} generalizes {parent}", {child, parent}, route))
        d.generalization(rounded(route))

    problems += line_crossings(lines)

    for uc in USE_CASES:
        d.use_case(uc)
    # Labels go on top of every line and oval so nothing runs through them.
    for x, y in labels:
        d.text(x, y, "«extend»", 15, INK, weight=700, halo=True)
    for key in ACTORS:
        d.actor(key)
    d.legend(1505)
    d.save("use-case.svg")
    if problems:
        raise SystemExit("Layout problems:\n" + "\n".join(problems))


if __name__ == "__main__":
    use_case_diagram()
