#!/usr/bin/env python3
"""Check the committed home screen portraits (made by tools/skin-art/title.py)."""
import argparse
from pathlib import Path
from PIL import Image
p = argparse.ArgumentParser(); p.add_argument('--dist', type=Path, default=Path('dist'))
files = sorted((p.parse_args().dist / 'menu-portraits/prebuilt').glob('*.png'))
assert len(files) == 15, f'expected 15 portraits, found {len(files)}'
for f in files:
    assert Image.open(f).size == (465, 558), f'{f.name}: wrong size'
    print('ok', f.name)
