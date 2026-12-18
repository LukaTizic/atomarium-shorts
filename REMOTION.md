# Remotion: 3D episodes and shots

`remotion/` is a [Remotion](https://www.remotion.dev) (React + three.js) project for **3D** Atomarium videos: lit, glossy nuclei, stars cut open like onions, explosions that fly at the camera, Earth with its core exposed. It uses the same 1080x1920, 30 fps canvas, fonts, colours, captions, series tag, space background and end card as `engine/core.py`, so 2D and 3D episodes look like one series.

**Status:** Ep. 05 (iron) is the first full 3D episode, made 18 Dec 2026 for the owner to review. Which style the nightly run uses is set in `SERIES.md` ("Style for new episodes"). The owner chose 3D for new episodes on 18 Dec 2026, so the nightly run makes 3D episodes from Ep. 06. From Ep. 06, the end of the episode follows the 2 s outro in `WORKFLOW.md` ("Engagement rules"), not the full `EndCard`.

**License:** Remotion is free for individuals and teams of up to 3 people, including commercial use. Atomarium qualifies; check again if the team grows past 3.

## What is here

| Path | What it is |
|------|------------|
| `remotion/remotion.config.ts` | Browser and rendering settings for the cloud workspace (read Setup before changing). |
| `remotion/public/bg_space.jpg` | The engine's space background (`core.make_bg()`), so 2D and 3D episodes match. |
| `remotion/src/lib/style.ts` | House colours and fonts (same values as `engine/core.py`). |
| `remotion/src/lib/timeline.ts` | `narration.json` time map, `prog`/`eio`/`eo`/`eback`/`lerp` (same easing as the engine). |
| `remotion/src/lib/nucleus.ts` | Deterministic nucleus layouts (seeded packing), contact distance, rotation, `mulberry32`. |
| `remotion/src/components/Episode.tsx` | `EpisodeFrame` (anim-time clock, background, twinkles, series tag, final fade) and `Scene` (window + 0.4 s crossfades, like `core.SCENES`). |
| `remotion/src/components/Text.tsx` | `Caption` (`*amber*`, `~green~`, `^gold^` markers, word-by-word reveal, soft backdrop), `SeriesTag`, `Label`, `Pill`. |
| `remotion/src/components/Tile.tsx`, `EndCard.tsx` | Element tile and the standard ending ("Next:" tile, follow line, @atomariumhq, site). |
| `remotion/src/components/Charts.tsx` | `Panel`, binding-energy curve, SN 1987A light curve (flat SVG). |
| `remotion/src/components/three/Stage.tsx` | `Stage` (3D layer, camera set every frame), `frameAt` (orbit camera that keeps a subject at a chosen screen spot), `orbit`, `toScreen` (labels that follow 3D points). |
| `remotion/src/components/three/Bodies.tsx` | `GlowStar` (textured, limb-darkened star with halo), `OnionStar` (star cut open, layers), `StarField` (stars with real depth), `Debris` (glowing sparks), `Shock`, `Glow`, `BloodCell`, `Earth` (with a cut-away core), `DwarfGalaxy`. |
| `remotion/src/components/Nucleus3D.tsx` | Glossy proton/neutron balls, 3-point lights. |
| `remotion/src/episodes/Ep05Iron.tsx` | **Ep. 05, the template for 3D episodes.** |
| `remotion/src/shots/FusionO16.tsx` | The first test shot (carbon-12 + helium-4 -> oxygen-16), in `experiments/`. |
| `engine/anim_frames.py` | Animation time -> video frames (for stills and partial re-renders). |
| `engine/check_frames.py` | Flags glitched frames in a render. |

## Setup (fresh machine)

```bash
# fonts first: WORKFLOW.md step 0
cd remotion && npm ci
```
Do **not** run `npx remotion browser ensure`: its download host (remotion.media) is blocked in the workspace. `remotion.config.ts` picks a browser that is already installed:
1. `$REMOTION_CHROME` if set,
2. Playwright's **chrome-headless-shell** in `/opt/pw-browsers/` (preferred),
3. `/usr/bin/google-chrome` as a last resort.

Full desktop Chrome rendered 12 of 210 frames as scrambled tiles or half-drawn layers (18 Dec 2026). The headless shell rendered every frame cleanly and was faster. If only full Chrome is available, check every frame (below).

## Making a 3D episode (how Ep. 05 was made)

Steps 1-3 and 8-10 of `WORKFLOW.md` stay the same (topic, research, script, cover, publish, Metricool, report). Steps 4-7 change:

1. **Script and voice first.** Write `episodes/epNN-name/lines.json` (bounds in animation seconds) and run `engine/narrate.py` exactly as for 2D. This makes `narration.json`.
2. **Episode file.** Copy `remotion/src/episodes/Ep05Iron.tsx` to `EpNNName.tsx`. Import that episode's `narration.json`, write one `<Scene st en>` per beat (same scene windows as the bounds, 0.4 s overlaps) and the captions in local scene time. Register it in `remotion/src/Root.tsx` with `durationInFrames = round(narration.total * 30)`.
3. **Stills first.** Pick the busiest moments in animation time, then:
   ```bash
   FR=$(python3 -I engine/anim_frames.py episodes/epNN-name 1.2 8.0 15.0 29.5 41.0)
   cd remotion && npx remotion render src/index.ts EpNNName out/stills --frames=$FR --image-format=jpeg
   ```
   Make a contact sheet and look at it: framing, text over bright 3D, labels off-screen or under pills, the layout rules.
4. **Full render** (about 10 minutes for 75 s): `npx remotion render src/index.ts EpNNName out/epNN_silent.mp4`
5. **Check frames:** `python3 -I engine/check_frames.py remotion/out/epNN_silent.mp4`. Every flagged frame must be an intended flash, explosion or scene crossfade (use `anim_frames.py` to map frame numbers back to scene times). Look at anything else.
6. **Fix one scene without a full re-render:** `python3 -I engine/anim_frames.py episodes/epNN-name --range 48.1 52.7` gives `A-B`; render `--frames=A-B` to `out/fix.mp4`, then splice:
   ```bash
   ffmpeg -i out/epNN_silent.mp4 -i out/fix.mp4 -filter_complex \
    "[0:v]trim=end_frame=A,setpts=PTS-STARTPTS[p0];[1:v]setpts=PTS-STARTPTS[p1];[0:v]trim=start_frame=B+1,setpts=PTS-STARTPTS[p2];[p0][p1][p2]concat=n=3:v=1[v]" \
    -map "[v]" -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p out/epNN_silent_v2.mp4
   ```
   The frame count must stay the same (check with ffprobe).
7. **Sound:** `episodes/epNN-name/audio.py` as usual (copy the latest episode's, Ep. 06 or newer, which has the `NOISE` bus; keep `BED_GAIN = 0.92` and `NOISE_TRIM = 0.745`, see `WORKFLOW.md` step 7). Mux it onto the silent render with the same loudness step as `WORKFLOW.md` 7.

## Rules (from Remotion's own skill, plus what broke in testing)

- Drive every animation from the frame (scene time `lt`). No CSS transitions or keyframe animations, no `useFrame()` from react-three-fiber, no `Math.random()` (use `mulberry32(seed)`).
- 3D lives inside `<Stage>` (it sets the camera every frame). Give every 3D scene lights, except unlit glowing stars.
- Use `frameAt()` to place a subject below the captions (sy = +100..+120 px) or beside a label column (sx = -120 px). Compute label positions with `toScreen()`.
- Canvas gradients: fade each colour to the same colour at alpha 0, never to transparent black. Black leaves dark rims (the first stars looked like cratered moons).
- Avoid SVG `filter` effects (blur/glow). One made a label vanish on random frames; plain CSS `box-shadow` and gradients rendered the same every time.
- Debris and particles: glowing points (`Debris`), not solid spheres. Solid spheres flying at the camera looked like snowballs.
- `LatheGeometry` profiles go from the bottom up. Top-to-bottom turns the shape inside-out: the first blood cells looked like empty bowls when they rotated. When a solid looks hollow, its faces point the wrong way.
- Fog: use a colour close to the background (dark red in blood, not black), or distant objects turn into black blobs.
- Same layout rules as `WORKFLOW.md`: captions at y 400-600, visuals at 700-1550, nothing important below 1550 or in the bottom-right corner.

## Single shots

A 3D shot can also be cut into a 2D episode: render it for the exact video range `[a, b]` (times from `narration.json`) and splice it into `joined.mp4` with the command in step 6 (use `trim=0:A` / `trim=start=B` in seconds instead of frames). `FusionO16.tsx` is an example.

## Plugin

On the Claude account that runs the channel, the **Remotion** plugin (Anthropic plugin directory) adds Remotion's full documentation as skills. It is optional: this file has what the nightly run needs.
