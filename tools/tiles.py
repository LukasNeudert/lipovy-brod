#!/usr/bin/env python3
"""Cut the big landscapes into squares so the game downloads only what is on screen.
For the village (art/base.jpg, 6144x3072) and the harbour (art/port/base.jpg, 3072x2048) it writes
  <dir>/tiles/g-<col>-<row>.jpg   1024x1024 squares at full sharpness
  <dir>/tiles1/g-<col>-<row>.jpg  the same squares at 512x512
  <dir>/base-lo.jpg               a quarter-size overview shown at once while the squares arrive
  <dir>/base-mask.jpg             a tiny copy the effects layer reads the water from
The full pictures stay on this computer only (they are not published). Run after tools/hires.py or tools/port_art.py install."""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
import imgtool
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SQ = 1024
for d, small in ((ROOT + '/art', 'base-1x.jpg'), (ROOT + '/art/port', 'base-1x.jpg'), (ROOT + '/art/mount', 'base-1x.jpg'), (ROOT + '/art/delta', 'base-1x.jpg')):
    if not os.path.exists(d + '/base.jpg'): continue
    w, h, rows = imgtool.load(d + '/base.jpg')
    assert w % SQ == 0 and h % SQ == 0, (w, h)
    os.makedirs(d + '/tiles', exist_ok=True)
    total = 0
    for r in range(h // SQ):
        for c in range(w // SQ):
            out = '%s/tiles/g-%d-%d.jpg' % (d, c, r)
            imgtool.save(out, SQ, SQ, [row[c * SQ * 3:(c + 1) * SQ * 3] for row in rows[r * SQ:(r + 1) * SQ]], 82)
            total += os.path.getsize(out)
    w1, h1, rows1 = imgtool.load(d + '/' + small)   # the same squares at normal resolution, for screens that cannot show more
    assert (w1 * 2, h1 * 2) == (w, h), (w1, h1)
    os.makedirs(d + '/tiles1', exist_ok=True)
    for r in range(h1 // 512):
        for c in range(w1 // 512):
            imgtool.save('%s/tiles1/g-%d-%d.jpg' % (d, c, r), 512, 512, [row[c * 512 * 3:(c + 1) * 512 * 3] for row in rows1[r * 512:(r + 1) * 512]], 84)
    sips = lambda q, hh, ww, name: subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', str(q), '-z', str(hh), str(ww), d + '/base.jpg', '--out', d + '/' + name], check=True, capture_output=True)
    sips(72, h // 4, w // 4, 'base-lo.jpg'); sips(45, h // 8, w // 8, 'base-mask.jpg')
    print(d, '%dx%d' % (w, h), (w // SQ) * (h // SQ), 'squares', total // 1024, 'KB; overview', os.path.getsize(d + '/base-lo.jpg') // 1024, 'KB; mask', os.path.getsize(d + '/base-mask.jpg') // 1024, 'KB')
