"""Generate the CentauriKos entity relationship diagram from backend/database/schema.sql.

Run: python3 docs/diagrams/generate_erd.py
Output: docs/diagrams/erd.svg
PNG copy: render the SVG with Chrome, which honours the embedded Amazon Ember font:
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1800,1220 --screenshot=docs/diagrams/erd.png "file://$PWD/docs/diagrams/erd.svg"

Crow's foot notation: two bars mark the "exactly one" end (the referenced table), a circle
with a crow's foot marks "zero or many" (the table holding the foreign key), and a circle with
a bar marks "zero or one" (reviews.booking_id is UNIQUE). Columns and keys are read from
schema.sql; only the table positions and the relationship routing are set here. Table headers
use the colour of the use case group that owns the data (see use-case.svg).
"""

import re
from html import escape
from pathlib import Path

HERE = Path(__file__).resolve().parent
SCHEMA = HERE.parents[1] / "backend" / "database" / "schema.sql"

TW, HEAD, ROW = 370, 40, 27  # table width, header height, row height
WIDTH, HEIGHT = 1800, 1160

# table: (x, y)
LAYOUT = {
    "withdrawals": (40, 40), "users": (490, 40), "bookings": (940, 40), "payments": (1390, 40),
    "favorites": (40, 490), "kos": (490, 490), "reviews": (940, 690), "room_types": (1390, 575),
    "kos_photos": (40, 660), "kos_facilities": (40, 850), "facilities": (40, 1000),
    "newsletter_subscribers": (1390, 880), "settings": (1390, 1040),
}

# (referenced table, table with the foreign key, foreign key column, side on the referenced table,
#  side on the foreign key table, fixed y of the referenced end or None, zero-or-one)
# Sides: l, r, t, b. A fixed y keeps kos -> room_types straight through the gap under bookings.
RELATIONS = [
    ("users", "withdrawals", "owner_id", "l", "r", None, False),
    ("users", "bookings", "seeker_id", "r", "l", None, False),
    ("users", "kos", "owner_id", "b", "t", None, False),
    ("users", "favorites", "user_id", "l", "r", None, False),
    ("users", "reviews", "seeker_id", "r", "l", None, False),
    ("kos", "favorites", "kos_id", "l", "r", None, False),
    ("kos", "kos_photos", "kos_id", "l", "r", None, False),
    ("kos", "kos_facilities", "kos_id", "l", "r", None, False),
    ("facilities", "kos_facilities", "facility_id", "t", "b", None, False),
    ("kos", "bookings", "kos_id", "r", "l", None, False),
    ("kos", "reviews", "kos_id", "r", "l", None, False),
    ("kos", "room_types", "kos_id", "r", "l", 655.5, False),
    ("room_types", "bookings", "room_type_id", "l", "r", None, False),
    ("bookings", "payments", "booking_id", "r", "l", None, False),
    ("bookings", "reviews", "booking_id", "b", "t", None, True),
]

# Use case groups from generate_use_case_diagram.py: (name, (top, bottom), tables)
GROUPS = [
    ("Jelajahi kos", ("#1b96bb", "#006c92"), ["newsletter_subscribers"]),
    ("Akun", ("#eb398b", "#bc1063"), ["users"]),
    ("Sewa & pembayaran", ("#e94463", "#bb2340"), ["bookings", "payments", "reviews", "favorites"]),
    ("Kelola kos", ("#b17f55", "#845837"), ["kos", "kos_photos", "kos_facilities", "room_types"]),
    ("Sewa & keuangan pemilik", ("#91af34", "#658313"), ["withdrawals"]),
    ("Administrasi", ("#a967dd", "#783baa"), ["facilities", "settings"]),
]
GROUP_OF = {t: i for i, (_, _, tables) in enumerate(GROUPS) for t in tables}


def docs_theme():
    from generate_use_case_diagram import FONT_CSS, INK, MUTED
    font = "'Amazon Ember', Arial, sans-serif"
    return {
        "font_css": FONT_CSS, "sans": font, "mono": font, "ink": INK, "muted": MUTED,
        "pk_row": "#f2f4f6", "row_line": "#e4e8ec", "legend": True,
        "header": lambda t: f"url(#erd-{GROUP_OF[t]})", "border": lambda t: GROUPS[GROUP_OF[t]][1][1],
        "tag": {"PK": INK, "FK": MUTED, "UQ": MUTED},
    }


def short_type(t):
    if t.upper().startswith("ENUM"):
        return "enum"
    return re.sub(r"\s+UNSIGNED", "", t, flags=re.I).lower()


def parse():
    """{table: [(column, type, nullable, pk, fk, unique)]} from schema.sql."""
    tables = {}
    for name, body in re.findall(r"CREATE TABLE (\w+) \((.*?)\n\) ENGINE", SCHEMA.read_text(), re.S):
        cols, pk, fk, uq = [], set(), set(), set()
        for line in body.strip().split("\n"):
            line = line.strip().rstrip(",")
            if m := re.match(r"PRIMARY KEY \(([^)]*)\)", line):
                pk.update(c.strip() for c in m.group(1).split(","))
            elif m := re.match(r"CONSTRAINT \w+ FOREIGN KEY \((\w+)\)", line):
                fk.add(m.group(1))
            elif line and not line.startswith(("--", "INDEX", "UNIQUE", "KEY")):
                m = re.match(r"`?(\w+)`?\s+(ENUM\([^)]*\)|\w+(?:\([^)]*\))?(?:\s+UNSIGNED)?)(.*)", line)
                if m:
                    col, typ, rest = m.groups()
                    rest = re.sub(r"COMMENT '.*", "", rest)
                    if "PRIMARY KEY" in rest:
                        pk.add(col)
                    if re.search(r"\bUNIQUE\b", rest):
                        uq.add(col)
                    cols.append((col, short_type(typ), " NULL" in rest and "NOT NULL" not in rest))
        tables[name] = [(c, t, n, c in pk, c in fk, c in uq) for c, t, n in cols]
    return tables


def erd_svg(theme):
    tables = parse()
    assert set(tables) == set(LAYOUT), f"tables not placed or gone: {set(tables) ^ set(LAYOUT)}"
    for p, c, col, *_ in RELATIONS:
        assert any(r[0] == col and r[4] for r in tables[c]), f"{c}.{col} is not a foreign key"
    height = HEIGHT + (60 if theme["legend"] else 0)
    box = {n: (x, y, TW, HEAD + ROW * len(tables[n])) for n, (x, y) in LAYOUT.items()}
    ink = theme["ink"]
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{height}" viewBox="0 0 {WIDTH} {height}" '
           'role="img" aria-label="Entity relationship diagram CentauriKos">',
           f"<style>{theme['font_css']}"
           f".et{{font-family:{theme['mono']};font-size:16px}}.ety{{font-family:{theme['mono']};font-size:14px}}"
           f".eh{{font-family:{theme['sans']};font-size:19px;font-weight:700}}"
           f".ek{{font-family:{theme['sans']};font-size:11px;font-weight:700}}"
           f".el{{font-family:{theme['sans']};font-size:15px}}"
           f".erl{{fill:none;stroke:{ink};stroke-width:1.6}}</style>"]
    if theme["legend"]:
        out.append("<defs>" + "".join(
            f'<linearGradient id="erd-{i}" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="{top}"/>'
            f'<stop offset="100%" stop-color="{bottom}"/></linearGradient>' for i, (_, (top, bottom), _) in enumerate(GROUPS)) + "</defs>")
        out.append(f'<rect width="{WIDTH}" height="{height}" fill="white"/>')

    def row_y(table, col):
        return box[table][1] + HEAD + ROW * [c[0] for c in tables[table]].index(col) + ROW / 2

    def anchor(table, side, y=None):
        x, top, w, h = box[table]
        return {"l": (x, y, -1, 0), "r": (x + w, y, 1, 0), "t": (x + w / 2, top, 0, -1), "b": (x + w / 2, top + h, 0, 1)}[side]

    # Spread the referenced ends that share a side so lines don't start at one point.
    shared = {}
    for p, c, _, ps, _, fixed, _ in RELATIONS:
        if fixed is None:
            shared.setdefault((p, ps), []).append(c)

    for p, c, col, ps, cs, fixed, zero_or_one in RELATIONS:
        _, py, _, ph = box[p]
        if fixed is not None:
            x1, y1, dx1, dy1 = anchor(p, ps, fixed)
        else:
            sibs = shared[(p, ps)]
            k = (sibs.index(c) + .5) / len(sibs)
            if ps in "lr":
                x1, y1, dx1, dy1 = anchor(p, ps, py + HEAD + 14 + (ph - HEAD - 28) * k)
            else:
                ax, y1, dx1, dy1 = anchor(p, ps)
                x1 = ax - 60 + 120 * k
        x2, y2, dx2, dy2 = anchor(c, cs, row_y(c, col)) if cs in "lr" else anchor(c, cs)

        lead = 22
        sx, sy, ex, ey = x1 + dx1 * lead, y1 + dy1 * lead, x2 + dx2 * lead, y2 + dy2 * lead
        bend = (abs(ex - sx) if dx1 else abs(ey - sy)) * .5 + 4  # keeps the curve inside the gap between columns
        out.append(f'<path class="erl" d="M{x1} {y1}L{sx} {sy}C{sx + dx1 * bend} {sy + dy1 * bend} '
                   f'{ex + dx2 * bend} {ey + dy2 * bend} {ex} {ey}L{x2} {y2}"/>')
        for off in (10, 16):  # exactly one
            bx, by = x1 + dx1 * off, y1 + dy1 * off
            out.append(f'<path class="erl" d="M{bx - dy1 * 8} {by - dx1 * 8}L{bx + dy1 * 8} {by + dx1 * 8}"/>')
        out.append(f'<circle cx="{x2 + dx2 * 20}" cy="{y2 + dy2 * 20}" r="5" fill="#fff" stroke="{ink}" stroke-width="1.6"/>')
        if zero_or_one:
            bx, by = x2 + dx2 * 10, y2 + dy2 * 10
            out.append(f'<path class="erl" d="M{bx - dy2 * 8} {by - dx2 * 8}L{bx + dy2 * 8} {by + dx2 * 8}"/>')
        else:
            fx, fy = x2 + dx2 * 13, y2 + dy2 * 13
            out.append(f'<path class="erl" d="M{x2 - dy2 * 9} {y2 - dx2 * 9}L{fx} {fy}L{x2 + dy2 * 9} {y2 + dx2 * 9}M{x2} {y2}L{fx} {fy}"/>')

    for name, cols in tables.items():
        x, y, w, h = box[name]
        out.append(f'<g id="erd-table-{name}"><rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#fff" '
                   f'stroke="{theme["border"](name)}" stroke-width="1.6"/>'
                   f'<rect x="{x}" y="{y}" width="{w}" height="{HEAD}" fill="{theme["header"](name)}"/>'
                   f'<text class="eh" x="{x + 14}" y="{y + 27}" fill="#fff">{name}</text>')
        for i, (col, typ, null, pk, fk, uq) in enumerate(cols):
            ry = y + HEAD + ROW * i
            if pk:
                out.append(f'<rect x="{x + 1}" y="{ry}" width="{w - 2}" height="{ROW}" fill="{theme["pk_row"]}"/>')
            if i:
                out.append(f'<path d="M{x} {ry}H{x + w}" stroke="{theme["row_line"]}" stroke-width="1"/>')
            tags = [t for t, on in (("PK", pk), ("FK", fk), ("UQ", uq)) if on]
            for j, t in enumerate(tags):
                out.append(f'<text class="ek" x="{x + 10 + j * 24}" y="{ry + 18}" fill="{theme["tag"][t]}">{t}</text>')
            out.append(f'<text class="et" x="{x + 62}" y="{ry + 19}" fill="{ink}" font-weight="{700 if pk else 400}">{escape(col)}</text>'
                       f'<text class="ety" x="{x + w - 12}" y="{ry + 19}" text-anchor="end" fill="{theme["muted"]}">'
                       f'{escape(typ)}{"?" if null else ""}</text>')
        out.append("</g>")

    if theme["legend"]:
        y = HEIGHT + 22
        items = [(i, n, 34 + len(n) * 7.6) for i, (n, _, _) in enumerate(GROUPS)]
        notes = "PK primary key · FK foreign key · UQ unique · ? nullable"
        gap = 34
        x = WIDTH / 2 - (sum(w for *_, w in items) + gap * len(items) + len(notes) * 7.2) / 2
        for i, n, w in items:
            out.append(f'<rect x="{x}" y="{y - 9}" width="22" height="18" fill="url(#erd-{i})"/>'
                       f'<text class="el" x="{x + 30}" y="{y + 5}" fill="{theme["muted"]}">{escape(n)}</text>')
            x += w + gap
        out.append(f'<text class="el" x="{x}" y="{y + 5}" fill="{theme["muted"]}">{escape(notes)}</text>')
    out.append("</svg>")
    return "".join(out)


if __name__ == "__main__":
    (HERE / "erd.svg").write_text(erd_svg(docs_theme()) + "\n")
