# City art pipeline

Procedural pixel art for Crystal Hollow, the shared town hub served at `/city`.

- `pix.py`, `bparts.py`: material ramps, shapes, pixel font and building parts
- `tiles.py`: seamless 32px grass, dirt and cobble textures
- `townhall.py`, `shops.py`, `props.py`: Town Hall, Supermarket, Tool Shop, houses and props
- `build_city.py`: bakes `ground.png`, sprites, `tileset.png` and `map.json` into `apps/web/public/city`
- `build_chars.py`: composes hero64 walk sheets (set `HERO64` to the hero64 folder)
- `icons.py`: HUD icons
- `preview_map.py`: renders the whole map to `/tmp/map_full.png` for review

Rebuild: `python3 build_city.py && python3 build_chars.py && python3 icons.py` (needs Pillow, numpy, scipy).
