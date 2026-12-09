#!/usr/bin/env python3
"""Repaint the "ghost" bands of the world map. Where two regions meet, one region's edge was once cross-faded over 576 px into a
second rendering of the same terrain; the two renderings differ in fine detail, so the band shows faint double images. Here an image
model repaints each band (with a mask), bridging the untouched terrain on both sides, and only the band is pasted back.
Four kinds of picture are sent to the model, all cut from the squares (art/<region>/t-<col>-<row>.jpg) and pasted back into them:
  strips   <region>-<L|R|T|B><n>: along a region's edge, 896 px of the region plus 384 px of the neighbour beyond the edge (with only
           the region's own side the model cannot know what the band has to meet, and paints rivers and cliffs that stop dead at the
           border), in pieces of at most 3072 px. Repainted: 30..610 px inside the edge.
  joins    j-<region>-<side><n>: two neighbouring pieces of one edge are painted separately and do not fit where they meet; a 1024 px
           stretch across that cut, repainted 200 px to either side of it.
  ends     e-<region>-<side><a|b>: where a band ends at another region (its first/last 30 px were painted without seeing that
           region); a 1024 px stretch across the border, repainted 160 px to either side.
  spots    hand-placed boxes (SPOTS) for what the three above leave behind.
Things that must survive (painted forts, towers, ruins that game places stand on) are listed in KEEP: opaque in the mask, never pasted.
  list                    all jobs: id, world box, size
  prepare GROUP|ID ...    write art/raw/src/seam/<ID><tag>.jpg and <ID><tag>-m.png (transparent = to be repainted). Publish them (art/raw is not in
                          the repository any more: copy what a call needs to a tracked art/ref/ folder, push, and remove it afterwards), then one
                          image call per job (reference = the picture, mask = its mask, size = its own size, quality high, PROMPT / PROMPT_FIX)
  fetch ID URL            download a result -> art/raw/seam/out/<ID>.jpg
  apply GROUP|ID ...      paste the repainted part of each result (24 px soft at its borders, colours first shifted so the untouched
                          part of the result equals the original) into the squares (JPEG 84). The squares as they were before the
                          first change are kept in art/raw/seam/backup/<region>/
  look ID out.jpg [from len]   before (the picture as cut) beside/above after (the squares now)
  overviews [REGION ...]  rebuild the small overview of every region (or of the named ones) from its squares (a quarter in each
                          direction, JPEG 80)
  restore                 put all backed-up squares back (to repeat the whole step; results in art/raw/seam/out can be applied again)
GROUPs, in the order they must be done (each prepared from the squares as the steps before left them, because bands cross at the
corners): lr (left/right strips), lrfix (their joins and ends), tb (top/bottom strips), tbfix (their joins and ends), spot (SPOTS)."""
import os, shutil, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(__file__))
import imgtool
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, RAW = ROOT + '/art/raw/src/seam', ROOT + '/art/raw/seam'
PROMPT = ("This is part of a hand-painted fantasy map seen from above. Inside the masked band the painting is blurred and shows faint "
          "double 'ghost' images, as if two versions lay over each other. Repaint ONLY the masked band as one clean, crisp painting in "
          "exactly the same style, scale, colours and light, so that the terrain on both sides of the band runs through it seamlessly: "
          "every river, road, coastline, cliff, ridge and forest edge that reaches the band continues across it. No ghost outlines, no "
          "blur, no straight lines, no new buildings. Keep everything outside the band exactly as it is. No text, no border.")
# the prompt for joins, ends and the straight-cut spots (nothing is blurred there; two paintings meet along a straight cut).
# The ghost spots used PROMPT with "masked area" for "masked band" and "painting of natural terrain".
PROMPT_FIX = ("This is part of a hand-painted fantasy map seen from above. Inside the masked area two separately painted pieces meet along a "
              "hard straight cut, so the terrain does not fit together there. Repaint ONLY the masked area as one clean, crisp painting in "
              "exactly the same style, scale, colours and light, so that the terrain on all sides of it runs through it seamlessly: every "
              "river, road, coastline, cliff, ridge and forest edge that reaches the area continues across it. No straight lines, no ghost "
              "outlines, no blur, no new buildings. Keep everything outside the masked area exactly as it is. No text, no border.")
SQ, DEEP, OUT, PIECE, B0, B1, SOFT = 1024, 896, 384, 3072, 30, 610, 24   # square; strip depth inside the region and beyond its edge; longest piece; the band (from the edge); soft borders
N, FIX, JOIN, END = DEEP + OUT, 1024, 200, 160   # strip depth; length of a join/end picture; half-width repainted at a join / at an end
# region: (squares folder, columns, rows, overview). Six-column regions are 5760 wide: their last column is 640 px.
REG = {'rg': ('art/rg', 9, 6, 'art/region-lo.jpg')}
for n in ('wa', 'e1', 'e2', 'e3', 'e4'): REG[n] = ('art/%s/t' % n, 6, 6, 'art/%s/lo.jpg' % n)
for n in ('na', 'sa'): REG[n] = ('art/%s/t' % n, 9, 3, 'art/%s/lo.jpg' % n)
for n in ('nw', 'sw', 'ne', 'se', 'ne2', 'se2', 'ne3', 'se3', 'ne4', 'se4'): REG[n] = ('art/%s/t' % n, 6, 3, 'art/%s/lo.jpg' % n)
# where each region lies in the world, in pixels of the squares (twice the map pixels of data.js WORLD.regions)
POS = dict(rg=(0, 0), e1=(9216, 0), e2=(14976, 0), e3=(20736, 0), wa=(-5760, 0), na=(0, -3072), sa=(0, 6144), nw=(-5760, -3072),
           sw=(-5760, 6144), ne=(9216, -3072), se=(9216, 6144), ne2=(14976, -3072), se2=(14976, 6144), ne3=(20736, -3072), se3=(20736, 6144),
           e4=(26496, 0), ne4=(26496, -3072), se4=(26496, 6144))
# The edges that carry a ghost band (always inside the named region). Every cross-faded edge was looked at in full size first. The
# right edges of e2, sa and se2 and the top and bottom edges of wa, e1, e2 and e3 came out crisp (both renderings agreed there), and
# a repaint only replaces good painting with invented terrain (a trial run erased a bridge and half a stone circle), so they are
# left alone; so are the two clean pieces of the home region's bottom edge (SKIP).
# The fourth eastern column (e4, ne4, se4) added five more faded edges: the right edges of e3 (ghost rocks in the lake, the surf and
# the sea) and ne3 (ghost peaks) and the top edge of e4 (washed-out, hazy peaks) are repainted; the right edge of se3 and the bottom
# edge of e4 are crisp and stay as built.
EDGES = {'L': ('rg', 'na'), 'R': ('rg', 'e1', 'na', 'ne', 'ne2', 'se', 'e3', 'ne3'), 'T': ('rg', 'e4'), 'B': ('rg',)}
SKIP = ('rg-B1', 'rg-B2')
# painted landmarks inside the bands that must stay as they are: (region, x, y, w, h) in that region's pixels
KEEP = [('rg', 8640, 2790, 390, 330),   # palisade fort (place f5)
        ('rg', 8560, 1000, 200, 340),   # ruined tower in the snow (place c17)
        ('rg', 8600, 4250, 240, 350),   # the stone quarry's terraces
        ('rg', 350, 3400, 280, 300),    # western end of the sea castle
        ('rg', 380, 5100, 250, 580),    # tower on the sea stack
        ('e1', 5140, 980, 170, 320),    # ruin on the island
        ('rg', 630, 0, 570, 165),       # northern ruins on the frozen coast (they run on into the region above)
        ('rg', 630, 300, 520, 230),     # ... and the ruins just south of them
        ('rg', 7500, 0, 440, 620),      # castle on the rock spire (place f12)
        ('rg', 1170, 6000, 340, 144),   # ruin on the rocks at the southern edge
        ('e3', 4950, 1850, 250, 370),   # watchtower on the crag near the eastern edge
        ('ne3', 4950, 1010, 240, 280),  # ruined tower in the snow below the volcano
        ('e4', 820, 220, 1440, 420)]    # crown of the giant tree
KEEP = [(POS[r][0] + x, POS[r][1] + y, w, h) for r, x, y, w, h in KEEP]
# hand-placed repairs done last (group 'spot'): id: (region, picture x, y, w, h, repainted x, y, w, h), all in that region's pixels.
# KEEP does not apply to them: their boxes are drawn around the landmarks by hand.
SPOTS = {'s-ruin': ('rg', 400, 0, 1024, 1024, 600, 280, 600, 290),        # the hazy second copy of the northern ruins
         's-spire': ('rg', 7200, -200, 1024, 1024, 7480, 70, 480, 570),    # the hazy second castle below the real one on the spire
         's-stack': ('rg', 0, 4800, 1024, 1024, 300, 5040, 104, 300),      # ghost of the sea stack beside its tower
         's-castle': ('rg', 0, 3000, 1024, 1024, 340, 3300, 300, 155),     # ghost walls above the sea castle's west tower
         # straight cuts that were there before this tool (two regions' paintings meeting without a fade); PROMPT_FIX
         's-sw-sa': ('sa', -640, -64, 1280, 3136, -200, -50, 400, 3122),          # sea west of the southern land
         's-corner': ('rg', 8704, 5376, 1024, 1024, 9130, 5720, 300, 510),        # the home region's south-east corner
         's-e1-e2': ('e1', 5120, 3072, 1280, 3072, 5560, 3072, 400, 3072),        # sea between the first and second eastern regions (prepared, NOT yet repainted: a faint tone step remains)
         's-e1-e2-top': ('e1', 5120, -64, 1280, 1024, 5560, -40, 400, 740),
         's-se-se2': ('se', 5120, 0, 1280, 3072, 5560, 0, 400, 3072),
         # the fourth eastern column. s-e3-ne: where the bands of ne3, e3 and e4 meet (the corner was repainted three times without
         # any of them seeing the others, and e3's band kept a strip of sky from the old painting); it stands in for e-e4-Ta, which
         # was never run. Its prompt: PROMPT_FIX plus "part of it wrongly shows sky, clouds and a horizon; the map is seen from above".
         's-e3-ne': ('e3', 4864, -640, 1280, 1536, 5150, -490, 770, 1130),
         's-e3-e4-sea': ('e3', 5120, 5248, 1280, 1536, 5690, 5500, 140, 1000),  # a darker 30 px stripe in the sea along e3's edge
         # leftovers of the old horizon-style painting along e3's top edge (every top edge of the world was looked at; only e3 had
         # them). Prompt: PROMPT_SKY. sky1: white haze, a blank pale 'sky' and far flat-on ridges behind the small volcano;
         # sky2: a washed-out bluish band of far peaks further west.
         's-e3-sky1': ('e3', 2240, -640, 2560, 1408, 2464, -240, 2300, 640),   # (sent with a mask 1920 wide; widened so the smoke is not cut off)
         's-e3-sky2': ('e3', -256, -512, 2304, 1280, -96, -100, 1900, 340)}   # (sent with a mask 1560 wide; the result was good further east too)
# for the 'sky' spots: what the old horizon-style painting left behind at a region's top edge
PROMPT_SKY = ("This is part of a hand-painted fantasy map seen from directly above at a slight tilt. The masked area wrongly shows pale haze, "
              "mist, empty sky and distant washed-out mountain silhouettes, as if one looked towards a horizon. Repaint ONLY the masked area "
              "as crisp top-down terrain that continues what lies around it (snowy rocky peaks, dark volcanic rock, lava streams, snow "
              "fields - whatever borders it), in exactly the same style, scale, colours and light, every peak as sharp and as strongly "
              "coloured as the ones outside the mask. No sky, no clouds, no horizon, no haze band, no fog, no new buildings. Keep everything "
              "outside the mask exactly as it is. No text, no border.")
sips = lambda *a: subprocess.run(['sips'] + [str(x) for x in a], check=True, capture_output=True)


def size(reg):
    _, cols, rows, _ = REG[reg]
    return (9216 if cols == 9 else 5760), rows * SQ


def region_at(X, Y):
    for r in REG:
        W, H = size(r)
        if POS[r][0] <= X < POS[r][0] + W and POS[r][1] <= Y < POS[r][1] + H: return r


def jobs():
    """{ID: (group, world box x, y, w, h, repainted box x, y, w, h, soft all round?)}. A strip is soft only along the band's two long
    sides; joins and ends on all four."""
    out = {}
    for side in 'LRTB':
        grp, vert = ('lr' if side in 'LR' else 'tb'), side in 'LR'
        for reg in EDGES[side]:
            W, H = size(reg); px, py = POS[reg]
            length = H if vert else W
            n = -(-length // PIECE)
            x0 = px + (-OUT if side == 'L' else W - DEEP if side == 'R' else 0)       # the strip's corner in the world
            y0 = py + (-OUT if side == 'T' else H - DEEP if side == 'B' else 0)
            b0 = (px + B0 if side == 'L' else px + W - B1) if vert else (py + B0 if side == 'T' else py + H - B1)   # where the band starts
            done = [i for i in range(n) if '%s-%s%d' % (reg, side, i) not in SKIP]
            for i in done:
                a, l = i * PIECE, min(PIECE, length - i * PIECE)
                out['%s-%s%d' % (reg, side, i)] = (grp, x0, y0 + a, N, l, b0, y0 + a, B1 - B0, l, False) if vert else \
                                                  (grp, x0 + a, y0, l, N, x0 + a, b0, l, B1 - B0, False)
            cuts = [('j-%s-%s%d' % (reg, side, i), i * PIECE, JOIN) for i in range(1, n) if i in done or i - 1 in done]
            # an end needs mending where the band runs on into (or stops at) another region
            first = region_at(px + (B0 if side == 'L' else W - B0 - 1), py - 1) if vert else region_at(px - 1, py + (B0 if side == 'T' else H - B0 - 1))
            last = region_at(px + (B0 if side == 'L' else W - B0 - 1), py + H) if vert else region_at(px + W, py + (B0 if side == 'T' else H - B0 - 1))
            if first and 0 in done: cuts.append(('e-%s-%sa' % (reg, side), 0, END))
            if last and n - 1 in done: cuts.append(('e-%s-%sb' % (reg, side), length, END))
            for name, c, half in cuts:
                out[name] = (grp + 'fix', x0, py + c - FIX // 2, N, FIX, b0, py + c - half, B1 - B0, 2 * half, True) if vert else \
                            (grp + 'fix', px + c - FIX // 2, y0, FIX, N, px + c - half, b0, 2 * half, B1 - B0, True)
    for k, (reg, x, y, w, h, mx, my, mw, mh) in SPOTS.items():
        px, py = POS[reg]
        out[k] = ('spot', px + x, py + y, w, h, px + mx, py + my, mw, mh, True)
    # two bands that end at the same place share one picture (the upper/left region's end 'b' covers the other's end 'a')
    seen = {}
    for k in sorted(out):
        box = out[k][1:]
        if box in seen: del out[k]
        else: seen[box] = k
    return out


ALL = jobs()


def keeps(i):
    """The landmarks inside a job's repainted box, as boxes in the picture's own pixels."""
    grp, X, Y, w, h, mx, my, mw, mh, _ = ALL[i]
    if grp == 'spot': return []
    return [(kx - X, ky - Y, kw, kh) for kx, ky, kw, kh in KEEP if kx < mx + mw and kx + kw > mx and ky < my + mh and ky + kh > my]


def name(i):
    # raw.githubusercontent.com keeps serving an old file under the same name for minutes, so a changed picture gets a new name
    return '%s/%s%s' % (SRC, i, '-v3' if keeps(i) else '-v2' if ALL[i][0] in ('lr', 'tb') else '')


def squares(reg, x, y, w, h):
    """The squares of a region that a box touches: (path, column, row, square x, square y, square w, square h)."""
    folder, cols, rows, _ = REG[reg]
    W, H = size(reg)
    for c in range(cols):
        sx, sw = c * SQ, min(SQ, W - c * SQ)
        if sx >= x + w or sx + sw <= x: continue
        for r in range(rows):
            sy = r * SQ
            if sy >= y + h or sy + SQ <= y: continue
            yield '%s/%s/t-%d-%d.jpg' % (ROOT, folder, c, r), c, r, sx, sy, sw, SQ


def read(X, Y, w, h):
    """A box of the world, joined from the squares of whichever regions it touches."""
    rows = [bytearray(w * 3) for _ in range(h)]
    for reg in REG:
        x, y = X - POS[reg][0], Y - POS[reg][1]
        for path, c, r, sx, sy, sw, sh in squares(reg, x, y, w, h):
            tw, th, t = imgtool.load(path); assert (tw, th) == (sw, sh), (path, tw, th)
            a, b = max(x, sx), min(x + w, sx + sw)
            for yy in range(max(y, sy), min(y + h, sy + sh)):
                rows[yy - y][(a - x) * 3:(b - x) * 3] = t[yy - sy][(a - sx) * 3:(b - sx) * 3]
    return [bytes(r) for r in rows]


def write(X, Y, w, h, rows):
    for reg in REG:
        x, y = X - POS[reg][0], Y - POS[reg][1]
        for path, c, r, sx, sy, sw, sh in squares(reg, x, y, w, h):
            keep = '%s/backup/%s/t-%d-%d.jpg' % (RAW, reg, c, r)
            if not os.path.exists(keep):
                os.makedirs(os.path.dirname(keep), exist_ok=True); shutil.copy2(path, keep)
            tw, th, t = imgtool.load(path)
            a, b = max(x, sx), min(x + w, sx + sw)
            for yy in range(max(y, sy), min(y + h, sy + sh)):
                o = t[yy - sy]
                t[yy - sy] = o[:(a - sx) * 3] + rows[yy - y][(a - x) * 3:(b - x) * 3] + o[(b - sx) * 3:]
            imgtool.save(path, tw, th, t, 84)


def ramp(n, a, b, soft):
    """Weights 0..1 along one axis of a picture n px long: 1 inside a..b, rising over SOFT px just inside each end if `soft`."""
    return [(max(0.0, min(1.0, (k - a) / SOFT, (b - k) / SOFT)) if soft else 1.0) if a <= k < b else 0.0 for k in range(n)]


def weights(i):
    """How much of the new painting to take, as one list across and one down the picture (the two are multiplied)."""
    _, X, Y, w, h, mx, my, mw, mh, allround = ALL[i]
    alongx = mw == w and not allround          # a top/bottom strip: the band spans the whole width, soft only above and below
    alongy = mh == h and not allround
    return ramp(w, mx - X, mx - X + mw, not alongx), ramp(h, my - Y, my - Y + mh, not alongy)


def mix(a, b, f):
    return bytes(int(p + (q - p) * f + .5) for p, q in zip(a, b))


def mixw(a, b, f):
    """Blend two pixel rows with one weight per pixel."""
    return b''.join(mix(a[k * 3:k * 3 + 3], b[k * 3:k * 3 + 3], f[k]) for k in range(len(f)))


def prepare(ids):
    os.makedirs(SRC, exist_ok=True)
    for i in ids:
        _, X, Y, w, h, mx, my, mw, mh, _ = ALL[i]
        imgtool.save(name(i) + '.jpg', w, h, read(X, Y, w, h), 93)
        hole, solid = bytes(4), bytes([255, 255, 255, 255])
        ax, bx, ay, by = mx - X, mx - X + mw, my - Y, my - Y + mh
        line = solid * ax + hole * (bx - ax) + solid * (w - bx)
        mask = [bytearray(line) if ay <= y < by else bytearray(solid * w) for y in range(h)]
        for kx, ky, kw, kh in keeps(i):
            for y in range(max(0, ky), min(h, ky + kh)): mask[y][max(0, kx) * 4:min(w, kx + kw) * 4] = solid * (min(w, kx + kw) - max(0, kx))
        imgtool.save_png(name(i) + '-m.png', w, h, [bytes(r) for r in mask])
        print(i, '%dx%d' % (w, h), os.path.basename(name(i)))


def shift(res, org, fx, fy):
    """Move each colour channel of the result so that the part the model was told to keep has the original's average."""
    w, h = len(fx), len(fy)
    cols = [k for k in range(w) if not any(fx[max(0, k - 30):k + 31])]
    if len(cols) >= 60: part = lambda rows: [bytes(b for k in cols[::4] for b in r[k * 3:k * 3 + 3]) for r in rows[::4]]
    else: part = lambda rows: [rows[k] for k in range(0, h, 2) if not any(fy[max(0, k - 30):k + 31])]
    tabs = []
    for ch in range(3):
        m = [sum(sum(r[ch::3]) for r in part(p)) / sum(len(r[ch::3]) for r in part(p)) for p in (res, org)]
        off = max(-12, min(12, m[1] - m[0]))
        tabs.append(bytes(max(0, min(255, int(v + off + .5))) for v in range(256)))
    out = []
    for row in res:
        buf = bytearray(row)
        for ch in range(3): buf[ch::3] = row[ch::3].translate(tabs[ch])
        out.append(bytes(buf))
    return out


def apply(ids):
    for i in ids:
        _, X, Y, w, h, mx, my, mw, mh, _ = ALL[i]
        src = '%s/out/%s.jpg' % (RAW, i)
        if not os.path.exists(src): print(i, 'no result, skipped'); continue
        rw, rh, res = imgtool.load(src)
        if (rw, rh) != (w, h):   # the model may answer in another size
            tmp = tempfile.mktemp(suffix='.png'); sips('-s', 'format', 'png', '-z', h, w, src, '--out', tmp)
            rw, rh, res = imgtool.load(tmp); os.remove(tmp)
        org = read(X, Y, w, h)
        fx, fy = weights(i)
        res = shift(res, org, fx, fy)
        ax, bx, ay, by = mx - X, mx - X + mw, my - Y, my - Y + mh          # only this box changes
        full = [k for k in range(ax, bx) if fx[k] >= 1]; fa, fb = min(full), max(full) + 1
        out = []
        for y in range(ay, by):
            o, n, g = org[y][ax * 3:bx * 3], res[y][ax * 3:bx * 3], fy[y]
            if g >= 1: out.append(mixw(o[:(fa - ax) * 3], n[:(fa - ax) * 3], fx[ax:fa]) + n[(fa - ax) * 3:(fb - ax) * 3] + mixw(o[(fb - ax) * 3:], n[(fb - ax) * 3:], fx[fb:bx]))
            else: out.append(mixw(o, n, [v * g for v in fx[ax:bx]]))
        for kx, ky, kw, kh in keeps(i):    # the landmarks come back untouched, with a soft rim outside them
            for y in range(max(ay, ky - SOFT), min(by, ky + kh + SOFT)):
                dy = max(ky - y, y - (ky + kh - 1), 0)
                a, b = max(ax, kx - SOFT), min(bx, kx + kw + SOFT)
                f = [min(1.0, max(kx - x, x - (kx + kw - 1), 0, dy) / SOFT) for x in range(a, b)]
                row = out[y - ay]
                out[y - ay] = row[:(a - ax) * 3] + mixw(org[y][a * 3:b * 3], row[(a - ax) * 3:(b - ax) * 3], f) + row[(b - ax) * 3:]
        write(mx, my, mw, mh, out)
        print(i, 'applied')


def look(i, out, start=0, length=1536):
    """Before beside after (pictures taller than wide: side by side; others: one above the other)."""
    _, X, Y, w, h = ALL[i][:5]
    _, _, before = imgtool.load(name(i) + '.jpg')
    after = read(X, Y, w, h)
    gap = bytes([255, 0, 255]) * 8
    if h >= w:
        rows = [before[r] + gap + after[r] for r in range(start, min(h, start + length))]; ow = w * 2 + 8
    else:
        cut = lambda rs: [r[start * 3:(start + length) * 3] for r in rs]
        b, a = cut(before), cut(after); ow = len(b[0]) // 3
        rows = b + [bytes([255, 0, 255]) * ow] * 8 + a
    imgtool.save(out, ow, len(rows), rows, 88)


def overviews(only=()):
    for reg, (folder, cols, nrows, lo) in REG.items():
        if only and reg not in only: continue
        W, H = size(reg); rows = []
        for r in range(nrows):   # one row of squares at a time, so no picture gets larger than 9216 x 1024
            tmp, small = tempfile.mktemp(suffix='.jpg'), tempfile.mktemp(suffix='.png')
            imgtool.save(tmp, W, SQ, read(POS[reg][0], POS[reg][1] + r * SQ, W, SQ), 97)
            sips('-s', 'format', 'png', '-z', SQ // 4, W // 4, tmp, '--out', small)
            sw, sh, part = imgtool.load(small); assert (sw, sh) == (W // 4, SQ // 4)
            rows += part; os.remove(tmp); os.remove(small)
        imgtool.save(ROOT + '/' + lo, W // 4, H // 4, rows, 80)
        print(lo, '%dx%d' % (W // 4, H // 4))


def restore():
    for reg in REG:
        d = '%s/backup/%s' % (RAW, reg)
        for f in (os.listdir(d) if os.path.isdir(d) else ()):
            shutil.copy2(d + '/' + f, '%s/%s/%s' % (ROOT, REG[reg][0], f))


def ids_of(args):
    out = []
    for a in args: out += [i for i in ALL if ALL[i][0] == a] if a in ('lr', 'lrfix', 'tb', 'tbfix', 'spot') else [a]
    return out


if __name__ == '__main__':
    cmd, args = sys.argv[1], sys.argv[2:]
    if cmd == 'prepare': prepare(ids_of(args))
    elif cmd == 'fetch':
        os.makedirs(RAW + '/out', exist_ok=True)
        subprocess.run(['curl', '-sfL', args[1], '-o', '%s/out/%s.jpg' % (RAW, args[0])], check=True)
    elif cmd == 'apply': apply(ids_of(args))
    elif cmd == 'look': look(args[0], args[1], *map(int, args[2:4]))
    elif cmd == 'overviews': overviews(args)
    elif cmd == 'restore': restore()
    elif cmd == 'list':
        for i, j in ALL.items(): print(i, j[0], *j[1:5], os.path.basename(name(i)))
