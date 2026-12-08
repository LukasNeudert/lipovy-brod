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


def cutout(src, out, blob, block=16, grow=1):
    """Save the changed region as <out>.jpg plus a small soft mask <out>-m.png for its shape."""
    w, h, rows = load(src)
    cells = set()
    for (cx, cy) in blob:
        for dx in range(-grow, grow + 1):
            for dy in range(-grow, grow + 1):
                cells.add((cx + dx, cy + dy))
    xs = [c[0] for c in cells]; ys = [c[1] for c in cells]
    x0, y0 = max(0, (min(xs) - 1) * block), max(0, (min(ys) - 1) * block)
    x1, y1 = min(w, (max(xs) + 2) * block), min(h, (max(ys) + 2) * block)
    # colour as a small JPEG, shape as a tiny mask (one pixel per half block; the browser smooths it when scaling up)
    part = [rows[y][x0 * 3:x1 * 3] for y in range(y0, y1)]
    save(out + '.jpg', x1 - x0, y1 - y0, sharpen(x1 - x0, y1 - y0, part), 90)
    half = block // 2
    mw, mh = (x1 - x0) // half, (y1 - y0) // half
    mask = []
    for my in range(mh):
        buf = bytearray()
        for mx in range(mw):
            px, py = x0 + mx * half + half // 2, y0 + my * half + half // 2
            inside = (px // block, py // block) in cells
            edge = inside and any(((px + dx) // block, (py + dy) // block) not in cells for dx in (-half, half) for dy in (-half, half))
            buf += bytes((0, 0, 0, 0 if not inside else 150 if edge else 255))
        mask.append(bytes(buf))
    save_png(out + '-m.png', mw, mh, mask)
    return x0, y0, x1 - x0, y1 - y0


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
