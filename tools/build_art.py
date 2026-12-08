#!/usr/bin/env python3
"""Cut every building out of its full-scene picture and write art/boxes.js.
For each art/raw/.../<building>-<tier>.jpg (the landscape with that one building painted in) it finds what differs
from the empty landscape and saves
  art/raw/b1x/<name>.jpg   the picture of that area (normal resolution; tools/hires.py installs the final one)
  art/b/<name>-m.png       the exact shape of the building, so only the building is drawn over the map
  art/boxes.js             where each piece sits on the map
Usage: python3 tools/build_art.py [name-prefix ...]   (re-run after adding or replacing pictures)"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import imgtool
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, OUT, B1 = ROOT + '/art/raw', ROOT + '/art/b', ROOT + '/art/raw/b1x'
CACHE = RAW + '/shapes2.json'
# building -> (folder of its pictures, the empty landscape they were painted on, x offset of that landscape on the map)
GROUPS = [
    (('sawmill', 'quarry', 'farm', 'market', 'hall', 'fishery', 'smithy', 'store'), RAW, RAW + '/base.jpg', 0, 0),
    (('houses',), RAW + '/gen2', RAW + '/westN.jpg', 0, -256),          # repainted with room above, on a window that starts 256 px higher
    (('tavern', 'mine', 'stables', 'vineyard'), RAW + '/east1', RAW + '/eastA.jpg', 1280, 0),
    (('lodge', 'castle'), RAW + '/east1', RAW + '/eastB.jpg', 1536, 0),
    (('barracks',), RAW + '/gen2', RAW + '/eastB.jpg', 1536, 0),
    (('windmill',), RAW + '/gen2', RAW + '/eastN.jpg', 1536, -256),   # painted on a window that starts 256 px higher
]
# footpaths: whole-scene pictures with paths added; every separate path becomes its own always-visible overlay
ROADS = [('roads-W', RAW + '/gen2/roads-W.jpg', RAW + '/base.jpg', 0, 0, 3072), ('roads-A', RAW + '/gen2/roads-A.jpg', RAW + '/eastA.jpg', 1280, 0, 2700),
         ('roads-B', RAW + '/gen2/roads-B.jpg', RAW + '/eastB.jpg', 1536, 2700, 3072)]   # last two numbers: keep paths whose centre lies in this x range of the map
PAD = {'windmill-3': 12}   # its upscaled picture is about 5 % larger than the original, so its outline gets a wider margin
only = [a for a in sys.argv[1:] if not a.startswith('-')]
cache = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
stage3 = {}
os.makedirs(B1, exist_ok=True)
for names, folder, base, off, offy in GROUPS:
    for b in names:
        for tier in (1, 2, 3, 4, 5):   # stages 4 and 5 (levels 10 and 20) are painted later and live in art/raw/gen3
            name = '%s-%d' % (b, tier); src = '%s/%s.jpg' % (folder if tier <= 3 else RAW + '/gen3', name)
            if not os.path.exists(src): continue
            key = name + ':' + str(int(os.path.getmtime(src)))
            if key in cache and not (only and any(name.startswith(o) for o in only)) and os.path.exists('%s/%s.jpg' % (B1, name)) and os.path.exists('%s/%s-m.png' % (OUT, name)):
                continue
            box, changed, total = imgtool.diff(base, src)
            if not box: print(name, 'NO CHANGE FOUND'); continue
            blob = [tuple(c) for c in imgtool.LAST_BLOB]
            if tier >= 4:
                # Later stages were repainted from stage 3, and the whole scene drifted slightly, so "what differs from
                # the empty landscape" is no longer just the building. Take instead: where stage 3 stood, plus whatever
                # changed between stage 3 and this stage on the building's own site (stage-3 outline grown by GROW px).
                src3 = '%s/%s-3.jpg' % (folder, b)
                k3 = '%s-3:%d' % (b, int(os.path.getmtime(src3))) if os.path.exists(src3) else None   # the CURRENT stage 3, not an older repaint
                ref = cache[k3]['box'] if k3 in cache else None
                if not ref or not os.path.exists(src3): print(name, 'no stage 3 to compare with'); continue
                GROW = 96
                rx0, ry0 = ref['x'] - off - GROW, ref['y'] - offy - GROW
                rx1, ry1 = ref['x'] - off + ref['w'] + GROW, ref['y'] - offy + ref['h'] + GROW
                inside = lambda c: rx0 <= c[0] * 16 + 8 <= rx1 and ry0 <= c[1] * 16 + 8 <= ry1
                if b not in stage3:
                    imgtool.diff(base, src3); stage3[b] = set(tuple(c) for c in imgtool.LAST_BLOB)
                grown = set(c for part in imgtool.blobs(src3, src, min_cells=3) for c in part if inside(c))
                blob = sorted(stage3[b] | grown)
                if len(blob) < 20: print(name, 'nothing left on the site'); continue
            x, y, w, h = imgtool.cutout(src, '%s/%s' % (B1, name), blob, base, pad=PAD.get(name, 0), prev=src3 if tier >= 4 else None, prev_cells=stage3.get(b) if tier >= 4 else None)
            os.replace('%s/%s-m.png' % (B1, name), '%s/%s-m.png' % (OUT, name))
            cache[key] = {'box': {'x': x + off, 'y': y + offy, 'w': w, 'h': h}, 'changed': changed, 'name': name}
            json.dump(cache, open(CACHE, 'w'))
            print(name, cache[key]['box'], 'changed', changed)
NORTH = 512   # the map was extended upward by this many pixels after the buildings were painted
art = {'size': [3072, 1024 + NORTH]}
latest = {}
for key, v in cache.items():
    if v['name'].startswith('roads'): continue
    folder = next(f for names, f, _, _, _ in GROUPS if v['name'].rsplit('-', 1)[0] in names)
    src = '%s/%s.jpg' % (folder if int(v['name'].rsplit('-', 1)[1]) <= 3 else RAW + '/gen3', v['name'])
    if os.path.exists(src) and key == v['name'] + ':' + str(int(os.path.getmtime(src))): latest[v['name']] = v['box']
for name, box in sorted(latest.items()):
    b, tier = name.rsplit('-', 1)
    if int(tier) >= 4 and not os.path.exists(RAW + '/gen3/READY'): continue   # stages 4 and 5 go live only once checked
    art.setdefault(b, {})[int(tier)] = dict(box, y=box['y'] + NORTH)
roads = []   # footpaths are painted into the landscape by tools/bake_roads.py, no overlays needed
OV = RAW + '/overrides.json'   # buildings re-cut by tools/remask.py keep their own position
if os.path.exists(OV):
    for name, v in json.load(open(OV)).items():
        bb, tier = name.rsplit('-', 1)
        if bb in art and int(tier) in art[bb]: art[bb][int(tier)] = v['box']
art['roads'] = roads
for b, tiers in art.items():
    if b not in ('size', 'roads'): tiers['plot'] = dict(tiers[min(tiers)])  # the click area stays the size of the smallest building
open(ROOT + '/art/boxes.js', 'w').write('/* generated by tools/build_art.py */\nwindow.VillageArt = ' + json.dumps(art) + ';\n')
print('wrote art/boxes.js:', ', '.join(sorted(k for k in art if k not in ('size', 'roads'))), '+', len(roads), 'paths')
