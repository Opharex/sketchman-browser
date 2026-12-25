#!/usr/bin/env python3
"""Check the committed skin atlases. Nothing is painted during deployment.

The finished art lives in dist/skins/generated and is made by tools/skin-art
(see its README). Crimson Bolt and Jungle Camo come from build-legacy-skins.py.
"""
import argparse, json
from pathlib import Path
from PIL import Image
p = argparse.ArgumentParser()
p.add_argument('--dist', type=Path, default=Path('dist')); p.add_argument('--out', type=Path)
a = p.parse_args(); out = a.out or a.dist / 'skins/generated'
m = json.loads((out / 'manifest.json').read_text())
sprites = json.loads((a.dist / 'assets/sprites.json').read_text())
assert sorted(m['frames']) == sorted(n for n in sprites if n.startswith('CHR_')), 'frame list differs'
for skin in m['skins']:
    f = next(out / (skin + e) for e in ('.webp', '.png') if (out / (skin + e)).exists())
    w, h = Image.open(f).size
    assert w % m['width'] == 0 and w // m['width'] == h // m['height'], f'{skin}: bad atlas size {w}x{h}'
    assert (out / (skin + '-thumb.png')).exists(), f'{skin}: no thumbnail'
    print('ok', skin, f'{w}x{h}')
