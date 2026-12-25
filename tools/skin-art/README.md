# Skin art

Offline generator (Python, numpy, opencv-python, Pillow). Not run during deployment.

- `geo.py` cuts a clean figure out of every original frame, finds the head and which way the face points.
- `paint.py` holds the materials. `heads/` are face discs from the reference pictures.
- `sprites.py` paints one frame; `build.py` paints all 143 for each skin.
- `title.py` repaints the home screen figure in place, using the original line work.
- `assemble.py` packs the 2x atlases and copies the portraits into `dist`.

From this folder: `python ../build-legacy-skins.py --dist ../../dist --out legacy-out`, then `build.py`, `title.py`, `assemble.py`.
