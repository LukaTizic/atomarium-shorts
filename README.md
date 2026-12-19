# Atomarium Shorts

Animated science shorts for [@atomariumhq](https://www.instagram.com/atomariumhq/) on Instagram, YouTube and TikTok.

- `videos/` - finished episodes (1080x1920, 30 fps, H.264 + AAC)
- `covers/` - episode covers (1080x1920 JPEG), made with `engine/cover.py`; from Ep. 06 just the element name, its tile and "Ep. NN"
- `engine/core.py` - shared drawing helpers and renderer (captions, element tiles, nuclei, stars, fireworks, glow)
- `engine/narrate.py` - narration with the open-source Kokoro voice `af_heart`; retimes an episode to its voiceover (`lines.json` -> `narration.json`)
- `episodes/<id>/` - the code that renders each episode (`render.py` for the picture, `audio.py` for the original soundtrack; `carousel.py` where an Instagram carousel was made)
- `engine/check_frames.py` - flags glitched frames in a rendered video; `engine/anim_frames.py` - animation time to video frames
- `carousels/` - Instagram carousel slides (1080x1350)
- `remotion/` + `REMOTION.md` - 3D episodes and shots with Remotion (Ep. 05 is the first); `experiments/` holds the first test renders
- `fonts/` - Inter Display, bundled so any machine renders the same
- `WORKFLOW.md` - the daily episode procedure; `SERIES.md` - what was posted and what is next; `MOVING.md` - how to run the channel from another Claude account

## Episodes

| # | Title | File |
|---|-------|------|
| 01 | How Barium Was Born | `videos/ep01-barium.mp4` |
| 02 | How Gold Was Born | `videos/ep02-gold.mp4` |
| 03 | How Carbon Was Born | `videos/ep03-carbon.mp4` |
| 04 | How Oxygen Was Born | `videos/ep04-oxygen.mp4` |
| 05 | How Iron Was Born (3D) | `videos/ep05-iron.mp4` |
| 06 | How Hydrogen Was Born (3D) | `videos/ep06-hydrogen.mp4` |
| 07 | How Lithium Was Born (3D) | `videos/ep07-lithium.mp4` |
| 08 | How Silicon Was Born (3D) | `videos/ep08-silicon.mp4` |
| 09 | How Phosphorus Was Born (3D) | `videos/ep09-phosphorus.mp4` |
| 10 | How Calcium Was Born (3D) | `videos/ep10-calcium.mp4` |
| 11 | How Uranium Was Born (3D) | `videos/ep11-uranium.mp4` |
| 12 | How Lead Was Born (3D) | `videos/ep12-lead.mp4` |
| 13 | How Technetium Was Born (3D) | `videos/ep13-technetium.mp4` |
| 14 | How Beryllium Was Born (3D) | `videos/ep14-beryllium.mp4` |
| 15 | How Neon Was Born (3D) | `videos/ep15-neon.mp4` |
| 16 | How Platinum Was Born (3D) | `videos/ep16-platinum.mp4` |
| 17 | How Nitrogen Was Born (3D) | `videos/ep17-nitrogen.mp4` |
| 18 | How Sodium Was Born (3D) | `videos/ep18-sodium.mp4` |
| 19 | How Magnesium Was Born (3D) | `videos/ep19-magnesium.mp4` |

## Style notes

- Narration: Kokoro voice `af_heart`, captions show the same words.
- Background music and effects sit about 8% quieter than the first narrated mix (`BED_GAIN = 0.92` in `audio.py`).
- Ep. 03-05 end with `follow_block()` from `engine/core.py` (follow line, @atomariumhq and atomariumhq.com). From Ep. 06 the ending is a 2 s outro that loops back to the hook (see `WORKFLOW.md`, "Engagement rules").
- New episodes are 3D (Remotion), from Ep. 06.

- `research/ENGAGEMENT.md` (+ `.docx`): engagement research from 18 Dec 2026. The owner adopted its two-week plan (items 1-11) on 18 Dec; see `SERIES.md` and `WORKFLOW.md`.
