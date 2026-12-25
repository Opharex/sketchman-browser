# Skin art

Offline generator (Python, numpy, opencv-python, Pillow). Not run during deployment.

- `geo.py` cuts a clean figure out of every original frame, finds the head and which way the face points.
- `paint.py` holds the materials. `heads/` are face discs from the reference pictures.
- `sprites.py` paints one frame; `build.py` paints all 143 for each skin.
- `title.py` repaints the home screen figure in place, using the original line work.
- `assemble.py` packs the 2x atlases and copies the portraits into `dist`.

From this folder: `python ../build-legacy-skins.py --dist ../../dist --out legacy-out`, then `build.py`, `title.py`, `assemble.py`.

## Boomerang

- `boomerang_body.py` removes the gun arm from the running and jumping frames.
- `boomerang.py` writes `dist/boomerang/<skin>.webp` (arm-free bodies plus separate upper arm and forearm layers) and `rig.json`. `dist/boomerang-art.js` poses the arm live.
- `boomerang_items.py` draws the boomerang, the shop icon and the carousel title (needs `cairocffi`).
- `../make-boomerang-sfx.py` synthesises the four sounds.
