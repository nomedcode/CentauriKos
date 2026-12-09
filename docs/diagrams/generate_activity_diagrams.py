"""Generate the CentauriKos UML activity diagrams.

Run: python3 docs/diagrams/generate_activity_diagrams.py
Output: docs/diagrams/activity-{auth,booking,kos,withdrawal}.svg
PNG copies: render each SVG with Chrome, which honours the embedded Amazon Ember font, e.g.
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=<width>,<height> --screenshot=docs/diagrams/activity-booking.png "file://$PWD/docs/diagrams/activity-booking.svg"
(the script prints the exact command for every diagram).

UML 2.5 activity notation with horizontal swimlanes (one partition per actor, flow left to right):
filled circle = initial node, bullseye = activity final, rounded rectangle = action, diamond =
decision or merge with guards in [brackets]. Flows that meet go through a merge node, because an
action with several incoming flows would mean an implicit join. Lane colours are the actor colours
of the use case diagram. The steps follow the backend rules described in docs/activity-diagrams.md.
The script fails if a flow passes through a node it doesn't connect, or crosses another flow.
"""

from html import escape
from pathlib import Path

from generate_use_case_diagram import ACTOR_COLORS, FONT_CSS, INK, MUTED

HERE = Path(__file__).resolve().parent

TITLE_H = 76      # title band
LANE_W = 150      # lane header width
GAP = 14          # horizontal gap between nodes of neighbouring columns
SMALL = 32        # half width of a column holding only diamonds and circles
ROW = 80          # vertical distance between rows inside a lane
LANE_H = 300      # height of a lane with upper/lower rows
LANE_H1 = 150     # height of a lane with only the middle row
AW, AH = 170, 64  # action size
DH = 22           # half diagonal of a decision / merge diamond
FONT = "'Amazon Ember', Arial, sans-serif"

LANE_COLORS = {
    "Pengunjung": ACTOR_COLORS["pengunjung"], "Pencari Kos": ACTOR_COLORS["pencari"],
    "Pemilik Kos": ACTOR_COLORS["pemilik"], "Admin": ACTOR_COLORS["admin"], "DOKU": ACTOR_COLORS["doku"],
    "Sistem": INK, "Amazon S3": INK,
}
U, M, L = -1, 0, 1  # rows inside a lane: upper, middle, lower


class Activity:
    def __init__(self, slug, title, lanes, single=()):
        """lanes: top to bottom; single: lanes that only use the middle row (drawn lower)."""
        self.slug, self.title, self.lanes = slug, title, lanes
        self.lane_h = {lane: LANE_H1 if lane in single else LANE_H for lane in lanes}
        self.nodes, self.edges, self.sections = {}, [], []

    # geometry ---------------------------------------------------------------------------
    def halves(self, col):
        """(left, right) half widths of a column: actions need their width, diamonds and circles little,
        plus room on the right for the guard label of a flow that leaves a diamond to the right."""
        left = right = SMALL
        for key, n in self.nodes.items():
            if n["col"] != col:
                continue
            if n["kind"] == "action":
                left, right = max(left, AW / 2 + GAP), max(right, AW / 2 + GAP)
            for e in self.edges:
                if e["src"] == key and e["guard"] and not e["label_at"]:
                    (x0, y0), (x1, y1) = self.path(e, raw=True)[:2]
                    if abs(y0 - y1) < 1 and x1 > x0:
                        right = max(right, self.half(n, True) + 8 + len(e["guard"]) * 7.4 + 18)
        return left, right

    def x(self, col):
        x = LANE_W + 30
        for c in range(int(col)):
            x += sum(self.halves(c))
        return x + self.halves(int(col))[0]

    def lane_top(self, lane):
        return TITLE_H + sum(self.lane_h[x] for x in self.lanes[:self.lanes.index(lane)])

    def lane_bottom(self, lane):
        return self.lane_top(lane) + self.lane_h[lane]

    def y(self, lane, row=M):
        assert row == M or self.lane_h[lane] == LANE_H, f"{lane} has only a middle row"
        return self.lane_top(lane) + self.lane_h[lane] / 2 + row * ROW

    # model ------------------------------------------------------------------------------
    def node(self, key, kind, lane, col, row=M, text="", ask="", ask_below=False):
        self.nodes[key] = dict(kind=kind, lane=lane, col=col, y=self.y(lane, row), text=text, ask=ask, ask_below=ask_below)

    def place(self):
        """Fix the x of every node once all nodes and flows are known."""
        xs = {}
        for n in self.nodes.values():
            xs.setdefault(n["col"], None)
        cols = {c: self.x(c) for c in xs}
        for n in self.nodes.values():
            n["x"] = cols[n["col"]]
        for e in self.edges:
            e["via_xy"] = [(self.x(c) + (v[2] if len(v) > 2 else 0), v[1]) for v in e["via"] for c in [v[0]]]
        self.placed = True

    def start(self, key, lane, col, row=M):
        self.node(key, "start", lane, col, row)

    def final(self, key, lane, col, row=M):
        self.node(key, "final", lane, col, row)

    def action(self, key, lane, col, text, row=M):
        self.node(key, "action", lane, col, row, text)

    def decision(self, key, lane, col, ask="", row=M, ask_below=False):
        """ask: the question, drawn above-left of the diamond (below-left with ask_below)."""
        self.node(key, "decision", lane, col, row, ask=ask, ask_below=ask_below)

    def merge(self, key, lane, col, row=M):
        self.node(key, "decision", lane, col, row)

    def flow(self, src, dst, guard="", route="auto", via=(), label_at=None):
        """via: [(col, y) or (col, y, dx)] waypoints; x is the column centre plus dx."""
        self.edges.append(dict(src=src, dst=dst, guard=guard, route=route, via=list(via), label_at=label_at))

    def section(self, col0, col1, caption, only=None):
        """Zoom step for the presentation: the nodes in columns col0..col1 (or just `only`), with one sentence."""
        self.sections.append((col0, col1, caption, only))

    def regions(self):
        """[(x0, y0, x1, y1, caption)] framing each section's nodes, for the presentation's zoom steps."""
        self.place()
        out = []
        for col0, col1, caption, only in self.sections:
            ns = [n for k, n in self.nodes.items() if (k in only if only else col0 <= n["col"] <= col1)]
            out.append((min(n["x"] - self.half(n, True) for n in ns) - 50, min(n["y"] - self.half(n, False) for n in ns) - 60,
                        max(n["x"] + self.half(n, True) for n in ns) + 50, max(n["y"] + self.half(n, False) for n in ns) + 50, caption))
        return out

    @property
    def width(self):
        self.place()
        last = max(n["col"] for n in self.nodes.values())
        return int(self.x(last) + self.halves(last)[1] + 30)

    @property
    def height(self):
        return TITLE_H + sum(self.lane_h.values()) + 20

    # routing ----------------------------------------------------------------------------
    def half(self, n, horizontal):
        return {"action": AW / 2 if horizontal else AH / 2, "decision": DH, "start": 13, "final": 15}[n["kind"]]

    def path(self, e, raw=False):
        """Orthogonal polyline of a flow. raw: before placement, with columns as x (only the direction matters)."""
        a, b = self.nodes[e["src"]], self.nodes[e["dst"]]
        if raw:
            ax, ay, bx, by = a["col"], a["y"], b["col"], b["y"]
        else:
            ax, ay, bx, by = a["x"], a["y"], b["x"], b["y"]
        r = e["route"]
        if r == "auto":
            r = "h" if abs(ay - by) < 1 else "v" if abs(ax - bx) < 1 else "hvh"
        if r == "h" or r == "v":
            pts = [(ax, ay), (bx, by)]
        elif r == "hv":
            pts = [(ax, ay), (bx, ay), (bx, by)]
        elif r == "vh":
            pts = [(ax, ay), (ax, by), (bx, by)]
        elif r == "hvh":
            # vertical run on the boundary between the destination column and its neighbour
            if raw:
                mx = bx - (0.5 if bx > ax else -0.5)
            else:
                lh, rh = self.halves(b["col"])
                mx = bx - lh if bx > ax else bx + rh
            pts = [(ax, ay), (mx, ay), (mx, by), (bx, by)]
        elif r == "via":
            pts = [(ax, ay), *([(v[0], v[1]) for v in e["via"]] if raw else e["via_xy"]), (bx, by)]
        else:
            raise ValueError(r)
        if raw:
            return pts
        # clip both ends to the node outlines
        (x0, y0), (x1, y1) = pts[0], pts[1]
        if abs(y0 - y1) < 1:
            pts[0] = (x0 + (1 if x1 > x0 else -1) * self.half(a, True), y0)
        else:
            pts[0] = (x0, y0 + (1 if y1 > y0 else -1) * self.half(a, False))
        (x0, y0), (x1, y1) = pts[-2], pts[-1]
        if abs(y0 - y1) < 1:
            pts[-1] = (x1 - (1 if x1 > x0 else -1) * self.half(b, True), y1)
        else:
            pts[-1] = (x1, y1 - (1 if y1 > y0 else -1) * self.half(b, False))
        return pts

    def box(self, n, pad=6):
        hw, hh = self.half(n, True) + pad, self.half(n, False) + pad
        return n["x"] - hw, n["y"] - hh, n["x"] + hw, n["y"] + hh

    def check(self):
        self.place()
        problems = []
        paths = {i: self.path(e) for i, e in enumerate(self.edges)}
        for i, e in enumerate(self.edges):
            for (x0, y0), (x1, y1) in zip(paths[i], paths[i][1:]):
                if abs(x0 - x1) > 1 and abs(y0 - y1) > 1:
                    problems.append(f"{e['src']}->{e['dst']}: diagonal segment")
                for key, n in self.nodes.items():
                    if key in (e["src"], e["dst"]):
                        continue
                    bx0, by0, bx1, by1 = self.box(n)
                    if max(x0, x1) > bx0 and min(x0, x1) < bx1 and max(y0, y1) > by0 and min(y0, y1) < by1:
                        problems.append(f"{e['src']}->{e['dst']} passes through {key}")
        segs = [(i, s) for i, p in paths.items() for s in zip(p, p[1:])]
        for k, (i, ((ax0, ay0), (ax1, ay1))) in enumerate(segs):
            for j, ((bx0, by0), (bx1, by1)) in segs[k + 1:]:
                if i == j:
                    continue
                h1, h2 = abs(ay0 - ay1) < 1, abs(by0 - by1) < 1
                if h1 == h2:
                    continue
                (hx0, hx1, hy), (vy0, vy1, vx) = ((min(ax0, ax1), max(ax0, ax1), ay0), (min(by0, by1), max(by0, by1), bx0)) if h1 \
                    else ((min(bx0, bx1), max(bx0, bx1), by0), (min(ay0, ay1), max(ay0, ay1), ax0))
                if hx0 + 1 < vx < hx1 - 1 and vy0 + 1 < hy < vy1 - 1:
                    problems.append(f"{self.edges[i]['src']}->{self.edges[i]['dst']} crosses {self.edges[j]['src']}->{self.edges[j]['dst']}")
        if problems:
            raise SystemExit(f"{self.slug}: layout problems:\n  " + "\n  ".join(problems))
        return paths

    # drawing ----------------------------------------------------------------------------
    def text(self, x, y, value, size=15, color=INK, weight=400, anchor="middle", halo=False, italic=False):
        lines = value.split("\n")
        outline = ' stroke="white" stroke-width="5" paint-order="stroke"' if halo else ""
        style = ' font-style="italic"' if italic else ""
        top = y - (len(lines) - 1) * (size + 3) / 2
        return "".join(
            f'<text x="{x:.1f}" y="{top + i * (size + 3):.1f}" fill="{color}" font-family="{FONT}" font-size="{size}" '
            f'font-weight="{weight}" text-anchor="{anchor}" dominant-baseline="central"{style}{outline}>{escape(t)}</text>'
            for i, t in enumerate(lines))

    def svg(self):
        paths = self.check()
        w, h = self.width, self.height
        out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" '
               f'aria-label="Activity diagram {escape(self.title)}">',
               f"<style>{FONT_CSS}</style><defs>"
               '<marker id="arrow" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="12" markerHeight="12" '
               f'markerUnits="userSpaceOnUse" orient="auto"><path d="M1 1L11 6L1 11z" fill="{INK}"/></marker>'
               '<filter id="shadow" x="-10%" y="-20%" width="120%" height="160%" color-interpolation-filters="sRGB">'
               f'<feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="{INK}" flood-opacity="0.18"/></filter></defs>',
               f'<rect width="{w}" height="{h}" fill="white"/>',
               self.text(30, 38, f"Activity diagram: {self.title}", 24, weight=700, anchor="start")]
        for lane in self.lanes:
            top, lh, color = self.lane_top(lane), self.lane_h[lane], LANE_COLORS[lane]
            out.append(f'<rect x="20" y="{top}" width="{w - 40}" height="{lh}" fill="{color}" fill-opacity="0.035" stroke="{INK}" stroke-width="1.4"/>'
                       f'<rect x="20" y="{top}" width="{LANE_W - 20}" height="{lh}" fill="{color}"/>'
                       + self.text(20 + (LANE_W - 20) / 2, top + lh / 2, lane.replace(" ", "\n"), 19, "white", 700))
        for i, e in enumerate(self.edges):
            pts = paths[i]
            d = "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts)
            out.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round" marker-end="url(#arrow)"/>')
        for key, n in self.nodes.items():
            x, y, color = n["x"], n["y"], LANE_COLORS[n["lane"]]
            if n["kind"] == "start":
                out.append(f'<circle cx="{x}" cy="{y}" r="13" fill="{INK}"/>')
            elif n["kind"] == "final":
                out.append(f'<circle cx="{x}" cy="{y}" r="15" fill="white" stroke="{INK}" stroke-width="2"/>'
                           f'<circle cx="{x}" cy="{y}" r="9" fill="{INK}"/>')
            elif n["kind"] == "decision":
                out.append(f'<path d="M{x} {y - DH}L{x + DH} {y}L{x} {y + DH}L{x - DH} {y}z" fill="white" stroke="{INK}" stroke-width="1.8"/>')
                if n["ask"]:
                    ly = y + DH + 24 if n["ask_below"] else y - DH - 24
                    out.append(self.text(x - 6, ly, n["ask"], 14, MUTED, anchor="end", italic=True, halo=True))
            else:
                out.append(f'<rect x="{x - AW / 2}" y="{y - AH / 2}" width="{AW}" height="{AH}" rx="16" fill="white" '
                           f'stroke="{color}" stroke-width="2" filter="url(#shadow)"/>' + self.text(x, y, n["text"], 15))
        for i, e in enumerate(self.edges):
            if not e["guard"]:
                continue
            (x0, y0), (x1, y1) = paths[i][0], paths[i][1]
            if e["label_at"]:
                lx, ly = x0 + e["label_at"][0], y0 + e["label_at"][1]
                anchor = "middle"
            elif abs(y0 - y1) < 1:
                right = x1 > x0
                lx, ly, anchor = x0 + (8 if right else -8), y0 - 12, "start" if right else "end"
            else:
                lx, ly, anchor = x0 + 8, y0 + (18 if y1 > y0 else -18), "start"
            out.append(self.text(lx, ly, f"[{e['guard']}]", 14, MUTED, anchor=anchor, halo=True))
        out.append("</svg>")
        return "".join(out)


# ---------------------------------------------------------------------------------------------
def auth():
    a = Activity("auth", "Registrasi & login", ["Pengunjung", "Sistem"])
    P, S = "Pengunjung", "Sistem"
    a.start("s", P, 0)
    a.action("open", P, 1, "Buka halaman\ndaftar / masuk")
    a.decision("has", P, 2, "punya akun?")
    # registration (upper rows)
    a.action("role", P, 3, "Pilih peran:\npencari atau pemilik", U)
    a.merge("mr", P, 4, U)
    a.action("form", P, 5, "Isi nama, email,\nHP, kata sandi", U)
    a.action("val", S, 5, "Validasi peran, email,\nkata sandi ≥ 8,\nemail belum terdaftar", U)
    a.decision("ok", S, 6, "", U)
    a.action("save", S, 7, "Simpan akun\n(kata sandi di-hash)", U)
    # login (lower rows)
    a.merge("ml", P, 3, L)
    a.action("cred", P, 4, "Isi email &\nkata sandi", L)
    a.action("chk", S, 4, "Cek email &\nkata sandi", L)
    a.decision("match", S, 5, "", L)
    a.decision("active", S, 6, "", L)
    a.action("deny", S, 7, "Tolak: akun\ndinonaktifkan", L)
    a.final("f0", S, 8, L)
    # both paths
    a.merge("m", S, 8)
    a.action("token", S, 9, "Terbitkan\ntoken JWT")
    a.action("store", P, 9, "Simpan token\ndi browser")
    a.decision("role?", P, 10, "peran?")
    a.action("seek", P, 11, "Tetap di halaman /\nbuka pencarian", U)
    a.action("own", P, 11, "Buka console\npemilik")
    a.action("adm", P, 11, "Buka console\nadmin", L)
    a.merge("m2", P, 12)
    a.final("f", P, 13)

    a.flow("s", "open")
    a.flow("open", "has")
    a.flow("has", "role", "belum", "vh")
    a.flow("role", "mr")
    a.flow("mr", "form")
    a.flow("form", "val")
    a.flow("val", "ok")
    a.flow("ok", "save", "valid")
    a.flow("ok", "mr", "tidak valid", "via", [(6, a.lane_top(P) + 22), (4, a.lane_top(P) + 22)])
    a.flow("has", "ml", "sudah", "vh")
    a.flow("ml", "cred")
    a.flow("cred", "chk")
    a.flow("chk", "match")
    a.flow("match", "active", "cocok")
    a.flow("match", "ml", "salah", "via", [(5, a.lane_bottom(S) - 20), (3, a.lane_bottom(S) - 20)])
    a.flow("active", "m", "aktif", "vh")
    a.flow("active", "deny", "nonaktif")
    a.flow("deny", "f0")
    a.flow("save", "m", "", "hv")
    a.flow("m", "token")
    a.flow("token", "store")
    a.flow("store", "role?")
    a.flow("role?", "seek", "pencari", "vh")
    a.flow("role?", "own", "pemilik")
    a.flow("role?", "adm", "admin", "vh")
    a.flow("seek", "m2", "", "hv")
    a.flow("own", "m2")
    a.flow("adm", "m2", "", "hv")
    a.flow("m2", "f")

    a.section(0, 3, "Pengunjung membuka halaman daftar atau masuk, lalu jalurnya bercabang: belum punya akun mendaftar, sudah punya akun langsung masuk.",
              ["s", "open", "has", "role", "ml"])
    a.section(3, 7, "Pendaftaran: pilih peran pencari atau pemilik, isi data akun, lalu sistem memvalidasi data dan menolak email yang sudah terdaftar.",
              ["role", "mr", "form", "val", "ok", "save"])
    a.section(3, 8, "Login: email dan kata sandi dicek; jika salah pengguna mengulang, jika akun dinonaktifkan admin, login ditolak.",
              ["ml", "cred", "chk", "match", "active", "deny", "f0"])
    a.section(8, 13, "Token JWT disimpan di browser, lalu pengguna diarahkan sesuai peran: pencari tetap di halaman, pemilik dan admin ke console masing-masing.")
    return a


def booking():
    a = Activity("booking", "Sewa & bayar QRIS", ["Pencari Kos", "DOKU", "Sistem", "Pemilik Kos"], single=["Pemilik Kos", "DOKU"])
    P, S, O, D = "Pencari Kos", "Sistem", "Pemilik Kos", "DOKU"
    a.start("s", P, 0)
    a.action("find", P, 1, "Cari & buka\ndetail kos")
    a.decision("login?", P, 2, "sudah login?", ask_below=True)
    a.action("login", P, 2, "Masuk sebagai\npencari", U)
    a.merge("m1", P, 3)
    a.action("pick", P, 4, "Pilih tipe kamar,\ntanggal mulai,\ndurasi 1–12 bulan")
    a.action("check", S, 4, "Cek tanggal, unit\ntersedia & booking\naktif di kos ini")
    a.decision("pass", S, 5)
    a.action("create", S, 6, "Hitung biaya, simpan\nbooking (pending)")
    a.action("review", O, 6, "Tinjau pengajuan\nsewa")
    a.decision("approve?", O, 7, "setujui?")
    a.action("await", S, 7, "Cek unit, status\nawaiting_payment,\nbatas bayar 24 jam")
    a.action("rejected", S, 8, "Status rejected", L)
    a.final("f_rej", S, 9, L)
    a.decision("pay?", P, 8, "bayar?")
    a.action("cancel", S, 8, "Cek DOKU, lalu\nstatus cancelled", U)
    a.final("f_cancel", S, 8)
    a.action("qris", S, 9, "Buat QRIS\npembayaran")
    a.action("qr", D, 9, "Terbitkan\nkode QR")
    a.action("scan", P, 9, "Scan & bayar\nQRIS")
    a.action("notify", D, 10, "Kirim notifikasi\npembayaran")
    a.merge("m2", S, 10)
    a.action("status", S, 11, "Cek status\npembayaran")
    a.decision("paid?", S, 12, "lunas?")
    a.decision("late?", S, 12, "", L)
    a.action("paid", S, 13, "Status paid, saldo\npemilik + subtotal")
    a.action("expired", S, 13, "Status expired", L)
    a.final("f_exp", S, 14, L)
    a.action("rate", P, 13, "Beri ulasan\nbintang 1–5\n(opsional)")
    a.final("f", P, 14)

    a.flow("s", "find")
    a.flow("find", "login?")
    a.flow("login?", "login", "belum")
    a.flow("login?", "m1", "sudah")
    a.flow("login", "m1", "", "hv")
    a.flow("m1", "pick")
    a.flow("pick", "check")
    a.flow("check", "pass")
    a.flow("pass", "create", "lolos")
    a.flow("pass", "m1", "gagal", "via", [(5, a.y(S, L) + 44), (3, a.y(S, L) + 44)])
    a.flow("create", "review")
    a.flow("review", "approve?")
    a.flow("approve?", "await", "setujui")
    a.flow("approve?", "rejected", "tolak", "hv")
    a.flow("rejected", "f_rej")
    a.flow("await", "pay?")
    a.flow("pay?", "cancel", "batal")
    a.flow("cancel", "f_cancel")
    a.flow("pay?", "qris", "bayar")
    a.flow("qris", "qr")
    a.flow("qr", "scan")
    a.flow("scan", "notify")
    a.flow("notify", "m2")
    a.flow("m2", "status")
    a.flow("status", "paid?")
    a.flow("paid?", "paid", "ya")
    a.flow("paid", "rate")
    a.flow("rate", "f")
    a.flow("paid?", "late?", "belum")
    a.flow("late?", "expired", "lewat batas")
    a.flow("expired", "f_exp")
    a.flow("late?", "m2", "masih dalam batas", "hv", label_at=(-70, -14))

    a.section(0, 4, "Pencari membuka kos dan memilih tipe kamar, tanggal mulai, serta durasi; jika belum login, pencari masuk dulu.",
              ["s", "find", "login?", "login", "m1", "pick"])
    a.section(4, 6, "Sistem mengecek tanggal (maksimal 90 hari ke depan), unit yang tersedia, dan booking aktif di kos yang sama, lalu menyimpan booking berstatus pending.",
              ["pick", "check", "pass", "create"])
    a.section(6, 9, "Pemilik meninjau pengajuan: ditolak menjadi rejected; disetujui jika unit masih ada, dengan batas bayar 24 jam.",
              ["create", "review", "approve?", "rejected", "f_rej", "await"])
    a.section(7, 9, "Pencari bisa membatalkan selama belum membayar, atau memilih bayar sehingga sistem membuat QRIS.",
              ["await", "pay?", "cancel", "f_cancel", "qris"])
    a.section(9, 10, "DOKU menerbitkan kode QR, pencari membayar, lalu DOKU mengirim notifikasi pembayaran ke sistem.",
              ["qris", "qr", "scan", "notify", "m2"])
    a.section(10, 14, "Sistem mengecek status pembayaran: lunas menambah saldo pemilik sebesar subtotal, lewat batas bayar menjadi expired, selain itu dicek lagi.",
              ["m2", "status", "paid?", "paid", "late?", "expired", "f_exp"])
    a.section(13, 14, "Setelah lunas, pencari bisa memberi ulasan bintang 1–5 sekali untuk booking tersebut.",
              ["paid", "rate", "f"])
    return a


def kos():
    a = Activity("kos", "Kelola kos (pemilik)", ["Pemilik Kos", "Sistem", "Amazon S3"], single=["Amazon S3"])
    P, S, B = "Pemilik Kos", "Sistem", "Amazon S3"
    a.start("s", P, 0)
    a.action("name", P, 1, "Isi nama & tipe\n(putra/putri/campur)")
    a.merge("m0", P, 2)
    a.action("loc", P, 3, "Pilih provinsi →\nkelurahan & isi\nalamat")
    a.action("fac", P, 4, "Pilih fasilitas &\ntulis deskripsi")
    a.action("val", S, 4, "Validasi wilayah,\nkode pos & data kos")
    a.decision("ok", S, 5)
    a.action("save", S, 6, "Simpan kos\n(status aktif)")
    a.merge("m1", P, 6)
    a.action("pick", P, 7, "Pilih foto")
    a.action("presign", S, 7, "Cek jumlah, tipe &\nukuran foto")
    a.decision("allowed", S, 8)
    a.action("deny", S, 8, "Tolak unggahan", U)
    a.action("upload", B, 8, "Terima file lewat\npresigned POST")
    a.action("confirm", S, 9, "Cek isi file,\nsimpan foto")
    a.merge("m3", P, 9)
    a.decision("more", P, 10, "foto lagi?")
    a.action("order", P, 11, "Atur urutan &\nfoto sampul")
    a.action("room", P, 12, "Tambah tipe kamar:\nharga, unit, ukuran")
    a.action("saveroom", S, 12, "Simpan tipe kamar")
    a.decision("visible", S, 13, "kos aktif?")
    a.action("listed", S, 14, "Kos tampil di\npencarian")
    a.final("f", S, 15)
    a.action("hidden", S, 14, "Belum tampil\n(aktifkan kos)", L)
    a.final("f2", S, 15, L)

    a.flow("s", "name")
    a.flow("name", "m0")
    a.flow("m0", "loc")
    a.flow("loc", "fac")
    a.flow("fac", "val")
    a.flow("val", "ok")
    a.flow("ok", "save", "valid")
    a.flow("ok", "m0", "tidak valid", "via", [(5, a.y(S, L) + 44), (2, a.y(S, L) + 44)])
    a.flow("save", "m1")
    a.flow("m1", "pick")
    a.flow("pick", "presign")
    a.flow("presign", "allowed")
    a.flow("allowed", "upload", "diterima")
    a.flow("allowed", "deny", "ditolak")
    a.flow("deny", "m3", "", "via", [(8, a.y(P, U)), (9, a.y(P, U))])
    a.flow("upload", "confirm")
    a.flow("confirm", "m3")
    a.flow("m3", "more")
    a.flow("more", "m1", "ya", "via", [(10, a.lane_top(P) + 22), (6, a.lane_top(P) + 22)])
    a.flow("more", "order", "tidak")
    a.flow("order", "room")
    a.flow("room", "saveroom")
    a.flow("saveroom", "visible")
    a.flow("visible", "listed", "ya")
    a.flow("listed", "f")
    a.flow("visible", "hidden", "tidak", "vh")
    a.flow("hidden", "f2")

    a.section(0, 4, "Wizard kos baru: nama dan tipe, lokasi bertingkat dari provinsi sampai kelurahan, lalu fasilitas dan deskripsi.",
              ["s", "name", "m0", "loc", "fac"])
    a.section(4, 6, "Sistem memvalidasi wilayah, kode pos, dan data kos; jika valid, kos disimpan dengan status aktif.",
              ["fac", "val", "ok", "save", "m1"])
    a.section(6, 10, "Foto diunggah langsung dari browser ke S3 dengan presigned POST: maksimal 15 foto, JPG/PNG/WEBP hingga 5 MB, lalu isi file dicek sebelum disimpan.")
    a.section(10, 15, "Pemilik mengatur foto sampul dan menambah tipe kamar; kos aktif yang punya tipe kamar tampil di pencarian.")
    return a


def withdrawal():
    a = Activity("withdrawal", "Penarikan saldo", ["Pemilik Kos", "Sistem", "Admin"], single=["Pemilik Kos"])
    P, S, A = "Pemilik Kos", "Sistem", "Admin"
    a.start("s", P, 0)
    a.action("open", P, 1, "Buka Saldo &\nPenarikan")
    a.action("balance", S, 1, "Hitung saldo: sewa\nlunas − penarikan")
    a.decision("bank?", S, 2, "rekening ada?")
    a.action("bank", P, 2, "Isi rekening bank")
    a.action("savebank", S, 3, "Simpan rekening", U)
    a.merge("m1", S, 3)
    a.merge("m2", P, 4)
    a.action("amount", P, 5, "Isi jumlah\npenarikan")
    a.action("check", S, 5, "Cek ≥ minimal &\n≤ saldo")
    a.decision("ok", S, 6)
    a.action("request", S, 7, "Catat penarikan\n(requested)")
    a.action("transfer", A, 7, "Transfer manual\nke rekening pemilik")
    a.decision("done?", A, 8, "berhasil?")
    a.action("mark", A, 9, "Tandai selesai +\nno. referensi", U)
    a.action("reject", A, 9, "Tolak + isi\nalasan", L)
    a.action("paid", S, 9, "Status paid")
    a.action("rejected", S, 10, "Status rejected,\nsaldo kembali", L)
    a.merge("m3", S, 10)
    a.final("f", S, 11)

    a.flow("s", "open")
    a.flow("open", "balance")
    a.flow("balance", "bank?")
    a.flow("bank?", "bank", "belum")
    a.flow("bank", "savebank")
    a.flow("savebank", "m1")
    a.flow("bank?", "m1", "sudah")
    a.flow("m1", "m2")
    a.flow("m2", "amount")
    a.flow("amount", "check")
    a.flow("check", "ok")
    a.flow("ok", "request", "valid")
    a.flow("ok", "m2", "tidak", "via", [(6, a.y(S, L) + 44), (4, a.y(S, L) + 44)])
    a.flow("request", "transfer")
    a.flow("transfer", "done?")
    a.flow("done?", "mark", "ya", "vh")
    a.flow("done?", "reject", "gagal", "vh")
    a.flow("mark", "paid")
    a.flow("reject", "rejected", "", "hv")
    a.flow("paid", "m3")
    a.flow("rejected", "m3")
    a.flow("m3", "f")

    a.section(0, 3, "Sistem menghitung saldo pemilik dari sewa yang lunas dikurangi penarikan; jika rekening bank belum ada, pemilik mengisinya dulu.")
    a.section(3, 7, "Jumlah penarikan harus minimal Rp50.000 (diatur admin) dan tidak melebihi saldo, lalu dicatat sebagai requested.")
    a.section(7, 11, "Admin mentransfer manual: berhasil ditandai paid dengan nomor referensi, gagal ditolak dengan alasan dan saldo kembali.")
    return a


DIAGRAMS = {d.slug: d for d in (auth(), booking(), kos(), withdrawal())}

if __name__ == "__main__":
    for slug, d in DIAGRAMS.items():
        (HERE / f"activity-{slug}.svg").write_text(d.svg() + "\n")
        print(f'"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars '
              f'--force-device-scale-factor=1 --window-size={d.width},{d.height} --screenshot=docs/diagrams/activity-{slug}.png '
              f'"file://$PWD/docs/diagrams/activity-{slug}.svg"')
