#!/usr/bin/env python3
"""Tiny image helper without extra libraries (uses macOS `sips` for decoding/encoding).

  imgtool.py diff  base.jpg variant.jpg            -> prints the box that changed (x y w h)
  imgtool.py crop  in.jpg out.jpg x y w h [quality]
  imgtool.py blend base.jpg variant.jpg out.jpg x y w h   -> base with the variant's box pasted in (to eyeball the fit)
"""
import os, struct, subprocess, sys, tempfile


def load(path):
    tmp = tempfile.mktemp(suffix='.bmp')
    subprocess.run(['sips', '-s', 'format', 'bmp', path, '--out', tmp], check=True, capture_output=True)
    data = open(tmp, 'rb').read()
    os.remove(tmp)
    off = struct.unpack_from('<I', data, 10)[0]
    w, h = struct.unpack_from('<ii', data, 18)
    bpp = struct.unpack_from('<H', data, 28)[0]
    step = bpp // 8
    flip = h > 0
    h = abs(h)
    stride = (w * step + 3) & ~3
    rows = []
    for y in range(h):
        src = (h - 1 - y) if flip else y
        row = data[off + src * stride: off + src * stride + w * step]
        if step == 4:
            row = bytes(b for i, b in enumerate(row) if i % 4 != 3)
        rows.append(row)  # BGR, top-down
    return w, h, rows


def sharpen(w, h, rows, amount=0.3):
    """Mild unsharp filter so the paintings stay crisp when the browser scales them up."""
    k = 1 + 4 * amount
    out = [rows[0]]
    for y in range(1, h - 1):
        c, u, d = rows[y], rows[y - 1], rows[y + 1]
        mid = bytes(max(0, min(255, int(c[i] * k - amount * (u[i] + d[i] + c[i - 3] + c[i + 3]) + .5))) for i in range(3, w * 3 - 3))
        out.append(c[:3] + mid + c[-3:])
    out.append(rows[h - 1])
    return out


def save(path, w, h, rows, quality=85):
    stride = (w * 3 + 3) & ~3
    pad = b'\0' * (stride - w * 3)
    body = b''.join(rows[y] + pad for y in range(h - 1, -1, -1))
    head = b'BM' + struct.pack('<IHHI', 54 + len(body), 0, 0, 54) + struct.pack('<IiiHHIIiiII', 40, w, h, 1, 24, 0, len(body), 2835, 2835, 0, 0)
    tmp = tempfile.mktemp(suffix='.bmp')
    open(tmp, 'wb').write(head + body)
    subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', str(quality), tmp, '--out', path], check=True, capture_output=True)
    os.remove(tmp)


LAST_BLOB = []


def diff(base, var, block=16, limit=26):
    w, h, a = load(base)
    w2, h2, b = load(var)
    if (w, h) != (w2, h2):
        raise SystemExit('size mismatch %dx%d vs %dx%d' % (w, h, w2, h2))
    gw, gh = w // block, h // block
    hot = [[False] * gw for _ in range(gh)]
    for gy in range(gh):
        for gx in range(gw):
            total = n = 0
            for y in range(gy * block, gy * block + block, 4):
                ra, rb = a[y], b[y]
                for x in range(gx * block * 3, (gx * block + block) * 3, 12):
                    total += abs(ra[x] - rb[x]) + abs(ra[x + 1] - rb[x + 1]) + abs(ra[x + 2] - rb[x + 2])
                    n += 1
            hot[gy][gx] = total / n > limit * 3
    # largest connected blob of changed blocks
    seen, best = set(), []
    for gy in range(gh):
        for gx in range(gw):
            if not hot[gy][gx] or (gx, gy) in seen:
                continue
            stack, blob = [(gx, gy)], []
            seen.add((gx, gy))
            while stack:
                cx, cy = stack.pop()
                blob.append((cx, cy))
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1), (cx + 1, cy + 1), (cx - 1, cy - 1), (cx + 1, cy - 1), (cx - 1, cy + 1)):
                    if 0 <= nx < gw and 0 <= ny < gh and hot[ny][nx] and (nx, ny) not in seen:
                        seen.add((nx, ny))
                        stack.append((nx, ny))
            if len(blob) > len(best):
                best = blob
    changed = sum(row.count(True) for row in hot)
    global LAST_BLOB
    LAST_BLOB = sorted(best)
    if not best:
        return None, changed, gw * gh
    xs = [p[0] for p in best]
    ys = [p[1] for p in best]
    return (min(xs) * block, min(ys) * block, (max(xs) - min(xs) + 1) * block, (max(ys) - min(ys) + 1) * block), changed, gw * gh


def save_png(path, w, h, rgba_rows):
    import zlib
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    raw = b''.join(b'\0' + r for r in rgba_rows)
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


def _dilate(rows, r, full):
    out = []
    for v in rows:
        d = v
        for k in range(1, r + 1): d |= (v << k) | (v >> k)
        out.append(d & full)
    n = len(out)
    res = []
    for y in range(n):
        d = 0
        for yy in range(max(0, y - r), min(n, y + r + 1)): d |= out[yy]
        res.append(d)
    return res


def _erode(rows, r, full):
    return [v ^ full for v in _dilate([v ^ full for v in rows], r, full)]


def _fill_holes(solid, cw, ch, cell=4):
    """Make everything enclosed by the shape solid (a dark roof over dark grass must not get holes)."""
    gw, gh = (cw + cell - 1) // cell, (ch + cell - 1) // cell
    grid = bytearray(gw * gh)
    for gy in range(gh):
        for gx in range(gw):
            n = 0
            for y in range(gy * cell, min(ch, gy * cell + cell)):
                n += bin(solid[y] >> (gx * cell) & ((1 << cell) - 1)).count('1')
            if n * 2 >= cell * cell: grid[gy * gw + gx] = 1
    out = bytearray(gw * gh); stack = []
    for gx in range(gw): stack += [gx, (gh - 1) * gw + gx]
    for gy in range(gh): stack += [gy * gw, gy * gw + gw - 1]
    while stack:
        i = stack.pop()
        if out[i] or grid[i]: continue
        out[i] = 1
        x, y = i % gw, i // gw
        if x: stack.append(i - 1)
        if x < gw - 1: stack.append(i + 1)
        if y: stack.append(i - gw)
        if y < gh - 1: stack.append(i + gw)
    res = list(solid)
    for gy in range(gh):
        for gx in range(gw):
            if not out[gy * gw + gx] and not grid[gy * gw + gx]:
                m = ((1 << min(cell, cw - gx * cell)) - 1) << (gx * cell)
                for y in range(gy * cell, min(ch, gy * cell + cell)): res[y] |= m
    return res


def cutout(src, out, blob, base, block=16, grow=1, thr=52, pad=0, prev=None, prev_cells=None, wide=0):
    """Save the changed region of `src` as <out>.jpg and its exact shape as <out>-m.png.
    The shape is found pixel by pixel (where `src` really differs from the empty landscape `base`), inside the
    rough block area `blob`, then closed and given a soft 4-pixel edge. Only the building itself is opaque, so
    neighbouring buildings and the ground around it are never painted over."""
    w, h, rows = load(src)
    bw, bh, brows = load(base)
    assert (w, h) == (bw, bh), 'size mismatch'
    cells = set()
    for (cx, cy) in blob:
        for dx in range(-grow, grow + 1):
            for dy in range(-grow, grow + 1):
                cells.add((cx + dx, cy + dy))
    xs = [c[0] for c in cells]; ys = [c[1] for c in cells]
    x0, y0 = max(0, (min(xs) - 1) * block), max(0, (min(ys) - 1) * block)
    x1, y1 = min(w, (max(xs) + 2) * block), min(h, (max(ys) + 2) * block)
    cw, ch = x1 - x0, y1 - y0
    part = [rows[y][x0 * 3:x1 * 3] for y in range(y0, y1)]
    save(out + '.jpg', cw, ch, sharpen(cw, ch, part), 90)
    full = (1 << cw) - 1
    if wide:   # look for the building's own pixels a few blocks further out too (trees and fences at its feet), still inside the crop
        more = set(cells)
        for (cx, cy) in list(cells):
            for dx in range(-wide, wide + 1):
                for dy in range(-wide, wide + 1):
                    more.add((cx + dx, cy + dy))
        cells = more
    # With `prev` (the stage before, painted on the same landscape): the whole scene was repainted, so "differs from
    # the empty landscape" would also catch drifted grass and bushes. The building is then: where the previous stage
    # stood (prev differs from the empty landscape, inside prev_cells) plus where this stage differs from the previous.
    prows = load(prev)[2] if prev else None
    pcells = set(prev_cells or ())
    bits = []
    for y in range(y0, y1):
        a, b, v, gy = rows[y], brows[y], 0, y // block
        p = prows[y] if prows else None
        for gx in range(x0 // block, (x1 + block - 1) // block):
            if (gx, gy) not in cells: continue
            old = p is not None and (gx, gy) in pcells
            for x in range(max(x0, gx * block), min(x1, gx * block + block)):
                i = x * 3
                if p is None:
                    hit = abs(a[i] - b[i]) + abs(a[i + 1] - b[i + 1]) + abs(a[i + 2] - b[i + 2]) > thr
                else:
                    hit = abs(a[i] - p[i]) + abs(a[i + 1] - p[i + 1]) + abs(a[i + 2] - p[i + 2]) > thr + 14 or \
                          (old and abs(p[i] - b[i]) + abs(p[i + 1] - b[i + 1]) + abs(p[i + 2] - b[i + 2]) > thr)
                if hit: v |= 1 << (x - x0)
        bits.append(v)
    core = _dilate(_erode(bits, 1, full), 1, full)          # drop single-pixel noise
    solid = _erode(_dilate(core, 8, full), 6, full)         # close gaps inside the building, keep a 2 px margin
    if wide: solid = _fill_holes(_erode(_dilate(solid, 12, full), 11, full), cw, ch)   # generous outline: nothing of the building may show the landscape through
    if prev: solid = _fill_holes(_erode(_dilate(solid, 10, full), 10, full), cw, ch)   # later stages: close wider gaps and fill what is enclosed
    if pad: solid = _dilate(solid, pad, full)             # extra margin for a picture whose upscale came back slightly larger
    soft1 = _dilate(solid, 2, full); soft2 = _dilate(soft1, 2, full)
    mask = []
    for y in range(ch):
        s, s1, s2 = solid[y], soft1[y], soft2[y]
        mask.append(bytes(v for x in range(cw) for v in (0, 0, 0, 255 if s >> x & 1 else 170 if s1 >> x & 1 else 80 if s2 >> x & 1 else 0)))
    save_png(out + '-m.png', cw, ch, mask)
    return x0, y0, cw, ch


def blobs(base, var, block=16, limit=26, min_cells=4):
    """All separate changed areas between two pictures (lists of block cells), biggest first."""
    w, h, a = load(base)
    _, _, b = load(var)
    gw, gh = w // block, h // block
    hot = set()
    for gy in range(gh):
        for gx in range(gw):
            total = n = 0
            for y in range(gy * block, gy * block + block, 4):
                ra, rb = a[y], b[y]
                for x in range(gx * block * 3, (gx * block + block) * 3, 12):
                    total += abs(ra[x] - rb[x]) + abs(ra[x + 1] - rb[x + 1]) + abs(ra[x + 2] - rb[x + 2]); n += 1
            if total / n > limit * 3: hot.add((gx, gy))
    out, seen = [], set()
    for cell in sorted(hot):
        if cell in seen: continue
        stack, blob = [cell], []
        seen.add(cell)
        while stack:
            cx, cy = stack.pop(); blob.append((cx, cy))
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    nb = (cx + dx, cy + dy)
                    if nb in hot and nb not in seen: seen.add(nb); stack.append(nb)
        if len(blob) >= min_cells: out.append(blob)
    return sorted(out, key=len, reverse=True)


def crop(src, out, x, y, cw, ch, quality=85):
    w, h, rows = load(src)
    x, y = max(0, x), max(0, y)
    cw, ch = min(cw, w - x), min(ch, h - y)
    save(out, cw, ch, [rows[yy][x * 3:(x + cw) * 3] for yy in range(y, y + ch)], quality)


def blend(base, var, out, x, y, cw, ch):
    w, h, a = load(base)
    _, _, b = load(var)
    rows = [a[yy][:x * 3] + b[yy][x * 3:(x + cw) * 3] + a[yy][(x + cw) * 3:] if y <= yy < y + ch else a[yy] for yy in range(h)]
    save(out, w, h, rows)


if __name__ == '__main__':
    cmd, args = sys.argv[1], sys.argv[2:]
    if cmd == 'diff':
        box, changed, total = diff(args[0], args[1])
        print('box', *(box or ('none',)), 'changed_blocks', changed, 'of', total)
    elif cmd == 'crop':
        crop(args[0], args[1], *map(int, args[2:6]), *(map(int, args[6:7])))
    elif cmd == 'blend':
        blend(args[0], args[1], args[2], *map(int, args[3:7]))
