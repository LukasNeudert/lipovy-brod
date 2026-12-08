"""Colour matching shared by hires.py and region_hires.py."""
def stats(rows, step):
    out = []
    for ch in range(3):
        n = s = s2 = 0
        for row in rows[::step]:
            part = row[ch::3 * step]
            n += len(part); s += sum(part); s2 += sum(v * v for v in part)
        mean = s / n
        out.append((mean, max(1.0, (s2 / n - mean * mean) ** .5)))
    return out


def match(rows, src_rows):
    """Shift each colour channel of `rows` so its average and contrast equal those of the original picture."""
    a, b = stats(rows, 4), stats(src_rows, 2)
    tables = []
    for ch in range(3):
        (mu, sd), (mu0, sd0) = a[ch], b[ch]
        k = min(1.25, max(.8, sd0 / sd))
        tables.append(bytes(max(0, min(255, int((v - mu) * k + mu0 + .5))) for v in range(256)))
    out = []
    for row in rows:
        buf = bytearray(row)
        for ch in range(3): buf[ch::3] = row[ch::3].translate(tables[ch])
        out.append(bytes(buf))
    return out
