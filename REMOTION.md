# Remotion 3D shots (experimental)

`remotion/` is a small [Remotion](https://www.remotion.dev) (React) project for shots the Python engine can't draw well, mainly **real 3D**: lit, glossy nuclei and atoms with a moving camera. It uses the same 1080x1920, 30 fps canvas, fonts, colours and caption style as `engine/core.py`, so a shot can be cut straight into an episode.

**Status:** test only. The nightly episodes still use the Python engine. Switch to 3D shots only once the owner approves the look (see `experiments/`).

**License:** Remotion is free for individuals and teams of up to 3 people, including commercial use. Atomarium qualifies; check again if the team grows past 3.

## What is here

| Path | What it is |
|------|------------|
| `remotion/remotion.config.ts` | Browser and rendering settings for the cloud workspace (read the notes below before changing). |
| `remotion/src/lib/style.ts` | House colours and fonts (same values as `engine/core.py`). |
| `remotion/src/lib/nucleus.ts` | Deterministic nucleus layouts (seeded packing), contact distance, rotation. |
| `remotion/src/lib/camera.ts` | 3D-to-screen projection, so HTML labels follow 3D objects. |
| `remotion/src/components/Text.tsx` | `Caption` (same `*amber*`, `~green~`, `^gold^` markers and word-by-word reveal as the engine), `SeriesTag`, `Label`, `Pill`. |
| `remotion/src/components/Nucleus3D.tsx` | Glossy proton/neutron balls, 3-point lights, `CameraRig`. |
| `remotion/src/components/StarCore.tsx` | Star-interior background (plasma blobs, rising sparks). |
| `remotion/src/shots/FusionO16.tsx` | Test shot: carbon-12 + helium-4 -> oxygen-16 + gamma ray, timed to Ep. 04's voiceover. |
| `experiments/ep04-fusion-3d-test.mp4` | That shot with Ep. 04's real audio. |
| `experiments/ep04-fusion-side-by-side.mp4` | Current 2D version vs the 3D test, same moment and audio. |

## Setup (fresh machine)

```bash
# fonts first: WORKFLOW.md step 0
cd remotion && npm ci
```
Do **not** run `npx remotion browser ensure`: its download host (remotion.media) is blocked in the workspace. `remotion.config.ts` picks a browser that is already installed:
1. `$REMOTION_CHROME` if set,
2. Playwright's **chrome-headless-shell** in `/opt/pw-browsers/` (preferred),
3. `/usr/bin/google-chrome` as a last resort.

Full desktop Chrome rendered 12 of 210 frames as scrambled tiles or half-drawn layers (18 Dec 2026). The headless shell rendered all 210 cleanly, matched itself across two runs, and was faster. If only full Chrome is available, check every frame (below).

## Render

```bash
cd remotion
npx remotion render src/index.ts FusionO16 out/shot.mp4                                     # video (no audio)
npx remotion render src/index.ts FusionO16 out/frames --frames=30,60,120 --image-format=jpeg  # stills to look at first
npx remotion studio --no-open                                                               # live preview, if a browser is available
```
Speed on the 2-core workspace with the headless shell: a 7 s 3D shot (210 frames) in about 50 s. A whole 75 s episode in 3D would be roughly 8-10 minutes, which is fine for the midnight run.

Check every render for glitches before using it:
```bash
python3 -I engine/check_frames.py remotion/out/shot.mp4 --allow 60-66   # allow the frames of an intended flash
```

## Rules (from Remotion's own skill, plus what broke in testing)

- Drive every animation from `useCurrentFrame()` / `interpolate()` / `Easing`. No CSS transitions or keyframe animations.
- 3D lives inside `<ThreeCanvas width height>` with lights. Never use `useFrame()` from react-three-fiber. Set the camera each frame with `CameraRig`, because ThreeCanvas reads its camera prop only once.
- No randomness at render time: use `mulberry32(seed)` from `lib/nucleus.ts`, never `Math.random()`.
- Compute 3D positions in JS (rotation included) and pass camera-space positions to the meshes. Then `project()` gives the exact screen point for labels.
- Avoid SVG `filter` effects (blur/glow). One made a label vanish on random frames; plain CSS `box-shadow` and gradients rendered the same every time.
- Same layout rules as `WORKFLOW.md`: captions at y 400-600, visuals at 700-1550, nothing important below 1550 or in the bottom-right corner.

## Sync with narration and sound

Keep the existing pipeline for voice and sound (Kokoro narration, `audio.py` mix). Write shot times in seconds of the final narrated timeline: map the episode's animation times through `narration.json` (`np.interp(t, old, new)`), as `FusionO16.tsx` does at the top. Add audio afterwards with ffmpeg (`-c:v copy`), the same way episodes are muxed.

## Cutting a 3D shot into an episode

Render the shot for the exact video time range `[a, b]` of the narrated episode, then rebuild the picture around it (one re-encode, then add the soundtrack as usual):
```bash
ffmpeg -i joined.mp4 -i remotion/out/shot.mp4 -filter_complex \
 "[0:v]trim=0:A,setpts=PTS-STARTPTS[p0];[1:v]setpts=PTS-STARTPTS[p1];[0:v]trim=start=B,setpts=PTS-STARTPTS[p2];[p0][p1][p2]concat=n=3:v=1[v]" \
 -map "[v]" -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p joined_3d.mp4
```
(Replace A and B with the times. The shot must be exactly B - A seconds long.)

## Plugin

On the Claude account that runs the channel, the **Remotion** plugin (Anthropic plugin directory) adds Remotion's full documentation as skills: captions, transitions, 3D, rendering. It is optional, since this file has everything the nightly run needs.
