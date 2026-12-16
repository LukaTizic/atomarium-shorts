# Atomarium Shorts

Animated science shorts for [@atomariumhq](https://www.instagram.com/atomariumhq/) on Instagram and YouTube.

- `videos/` - finished episodes (1080x1920, 30 fps, H.264 + AAC)
- `covers/` - episode covers (1080x1920 JPEG), made with `engine/cover.py`
- `engine/core.py` - shared drawing helpers and renderer (captions, element tiles, nuclei, stars, fireworks, glow)
- `engine/narrate.py` - narration with the open-source Kokoro voice `af_heart`; retimes an episode to its voiceover (`lines.json` -> `narration.json`)
- `episodes/<id>/` - the code that renders each episode (`render.py` for the picture, `audio.py` for the original soundtrack)

## Episodes

| # | Title | File |
|---|-------|------|
| 01 | How Barium Was Born | `videos/ep01-barium.mp4` |
| 02 | How Gold Was Born | `videos/ep02-gold.mp4` |
| 03 | How Carbon Was Born | `videos/ep03-carbon.mp4` |

## Style notes

- Narration: Kokoro voice `af_heart`, captions show the same words.
- Background music and effects sit about 8% quieter than the first narrated mix (`BED_GAIN = 0.92` in `audio.py`).
- Every episode ends with `follow_block()` from `engine/core.py`: follow line, @atomariumhq and atomariumhq.com (from ep. 03).
