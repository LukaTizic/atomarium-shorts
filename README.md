# Atomarium Shorts

Animated science shorts for [@atomariumhq](https://www.instagram.com/atomariumhq/) on Instagram and YouTube.

- `videos/` - finished episodes (1080x1920, 30 fps, H.264 + AAC)
- `engine/core.py` - shared drawing helpers and renderer (captions, element tiles, nuclei, stars, fireworks, glow)
- `engine/narrate.py` - narration with the open-source Kokoro voice `af_heart`; retimes an episode to its voiceover (`lines.json` -> `narration.json`)
- `episodes/<id>/` - the code that renders each episode (`render.py` for the picture, `audio.py` for the original soundtrack)

## Episodes

| # | Title | File |
|---|-------|------|
| 01 | How Barium Was Born | `videos/ep01-barium.mp4` |
| 02 | How Gold Was Born | `videos/ep02-gold.mp4` |
