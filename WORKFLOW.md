# Daily episode workflow (Atomarium, @atomariumhq)

One run = one new episode of **How Every Element Was Born**, rendered, pushed here, and set up in Metricool as a **draft** for 17:45 Europe/Warsaw the same day (Instagram Reel + TikTok + Facebook Reel, and a YouTube Short). The run starts at 00:00 Europe/Warsaw; 17:45 is used so the uploads finish by 18:00. The owner approves every post; never publish without their OK.

## 0. Setup (fresh machine)

```bash
pip install --break-system-packages -q cairocffi kokoro-onnx soundfile opencv-python-headless scipy numpy
mkdir -p ~/tts && cd ~/tts
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do
  curl -sSL --fail -o $f https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f
done
```
Fonts used: Inter Display (ExtraBold/Bold/SemiBold/Medium). They are bundled in `fonts/` (SIL Open Font License), so a fresh machine renders the same:
```bash
fc-list | grep -q "Inter Display" || { mkdir -p ~/.local/share/fonts && cp fonts/*.otf ~/.local/share/fonts/ && fc-cache -f; }
fc-list | grep "Inter Display ExtraBold"   # must print a line before rendering
```

## Style: 2D or 3D

**Visual quality bar (owner, 19 Dec 2026):** every hero shot should look detailed and alive, never flat colour shapes. Give surfaces texture (plasma noise, granulation, cells), make hotter parts brighter, add glowing edges and a few moving particles, and give the camera some depth. The shared onion star (`OnionStar` in `remotion/src/components/three/Bodies.tsx`) was upgraded this way on 19 Dec; reuse it, and bring any new or old component that still looks flat up to the same level before using it.

`SERIES.md` says which style new episodes use ("Style for new episodes"); since 18 Dec 2026 it is **3D**. **3D:** steps 1-3 and 7b-10 are the same; for animation, rendering and sound follow `REMOTION.md` ("Making a 3D episode"), with `remotion/src/episodes/Ep05Iron.tsx` (or the latest 3D episode) as the template, and run `cd remotion && npm ci` as part of setup. **2D** (only if `SERIES.md` says so again): follow every step below, using the latest 2D episode folder as the template.

## Engagement rules (from Ep. 06; owner adopted `research/ENGAGEMENT.md`)

Numbers match the research. These override the older rules below where they differ.

From **Ep. 06**:
1. **2 s outro.** No separate follow card. Show "Next: <element>" as a small label (with the element's tile, small) over the last shot while the last line plays, then hold at most 2 s after the last word. The video ends no more than 2 s after the narration ends. In 3D, change the end of the episode file so `EndCard` is not used as a full card (keep @atomariumhq small in the label area if it fits, never in the bottom-right corner).
2. **Hook:** the first line is 4-8 words, starts with "Your" and says something surprising (like "Your gold is older than Earth."). Write three options in `sources.md`, pick the most surprising, show it on the first frame.
3. **Loop:** the last line hands back to the first (for iron: "...and that is why your blood is red."), and the last shot matches the opening shot, so the replay feels like one video. No spoken "Next" or "Follow" line; "Next" is only the on-screen label.
6. **Search phrase in the first 3 s:** say and show the element name plus the question people type (like "where does iron come from"), as the second line or on screen with the hook, finished by 3 s.
7. **Hashtags:** at most 5 specific ones on Instagram/TikTok (like #iron #supernova #astrophysics #periodictable #sciencefacts; no broad #science). YouTube: 0-2.
8. **Caption opens with the search question** (like "Where does the iron in your blood come from?"), then 2 or 3 short lines.
9. **One comment question** people want to answer (like "Which element should we do next?"): in the caption and as `firstCommentText` on both posts.
10. **One natural reason to send it**, once, in the caption (like "Send this to someone who gives blood.").
11. **TikTok AI-generated label:** `tiktokData.isAigc: true` (the voice is AI). Leave the YouTube and Instagram AI flags off.

From **Ep. 13** also:
4. **40-50 s episodes:** one story and one payoff; cut the third and fourth supporting facts. About 11-14 lines, 110-140 words.
5. **A turn every 8-10 s:** a short line that reopens the question (like "But iron is a dead end.").

## 1. Pick the topic

- `SERIES.md` lists published episodes and the element the last episode teased ("Next: X"). That teased element is this episode.
- Pick the element after it for this episode's own teaser, from the backlog in `SERIES.md`.

## 2. Research and fact-check

- Web search the origin story of the element (how/where it is made: Big Bang, fusion, s-process, r-process, supernovae, cosmic rays, labs), one "how we know" proof, and one everyday hook.
- Every claim on screen must be supported. Hedge what is debated ("most likely", "scientists still debate"). No "every atom" absolutes when some comes from elsewhere.
- Write the sources to `episodes/epNN-name/sources.md`.

## 3. Script (`lines.json`)

- Ep. 06-12: 18-22 spoken lines, about 170-220 words total, about 60-70 s once narrated (shorter than before because the outro is now 2 s). From Ep. 13: 11-14 lines, 110-140 words, 40-50 s (engagement rule 4).
- Structure: "Your..." hook (4-8 words) -> search phrase by 3 s -> where it comes from -> the process, shown step by step (from Ep. 13, a turn every 8-10 s) -> how we know -> why it matters / where it ended up -> last line that loops back to the hook. "Next: <element>" is an on-screen label only, not spoken (engagement rules 1-3).
- Captions on screen use the same words as the narration (numbers as digits on screen, spelled out in `lines.json`, e.g. "twenty seventeen").
- `bounds`: one segment per line on the animation's own timeline (caption start times), len(bounds) = len(lines) + 1.

## 4. Animation (`render.py`)

- Copy `episodes/ep02-gold/render.py` as the template: it imports `engine/core.py` (captions, element tiles, nuclei, stars, fireworks, glow, interior plasma) and sets `core.TAG`, `core.SCENES`, `core.TOTAL`.
- Style rules: dark space background, Inter Display, colors AMBER (highlights), GREEN (barium / @handle), GOLD, PROTON red, NEUTRON grey-blue, ELECTRON cyan. Series tag "HOW EVERY ELEMENT WAS BORN  ·  EP. NN".
- Layout for 1080x1920: captions at y 400-600; visuals between y 700 and 1550; nothing important below y 1550 or in the bottom-right corner (Instagram/YouTube buttons).
- End: from Ep. 06, the 2 s outro of engagement rule 1 replaces the old end card (`follow_block()` and the 3D `EndCard` full card are no longer used for new episodes).
- Add any missing elements to `core.ELEM` in the episode file.

## 5. Narration

```bash
python3 -I engine/narrate.py episodes/epNN-name ~/tts/kokoro-v1.0.int8.onnx ~/tts/voices-v1.0.bin
```
Voice `af_heart`, speed 1.1 (owner's choice). Writes `narration.wav` + `narration.json`; `render.py` and `audio.py` retime to it automatically.

## 6. Check before rendering

- `python3 render.py still stills <times on the narrated timeline>` at the busiest moments, make a contact sheet, and LOOK at it: overlaps, text cut off, captions colliding with visuals, empty frames. Fix, then render.

## 7. Render, sound, mix

```bash
cd episodes/epNN-name
N=$(python3 -c "import json;print(int(round(json.load(open('narration.json'))['total']*30)))"); K=8; S=$(( (N+K-1)/K ))
for i in $(seq 0 $((K-1))); do f0=$((i*S)); f1=$(( (i+1)*S )); [ $f1 -gt $N ] && f1=$N; echo "$f0 $f1 chunks/c$i.mp4"; done | xargs -P2 -L1 sh -c 'python3 render.py chunk $0 $1 $2'
(for i in 0 1 2 3 4 5 6 7; do echo "file 'chunks/c$i.mp4'"; done) > list.txt && ffmpeg -y -f concat -safe 0 -i list.txt -c copy joined.mp4
```
- `audio.py`: copy from the latest episode (from Ep. 06: `episodes/ep06-hydrogen/audio.py` or newer) and rewrite only the CHORDS list, arp windows, ticks and the SFX timeline for this episode's events (keep `W()` retiming, ducking and `BED_GAIN = 0.92`: owner wants music/effects 5-10% quieter than the first narrated mix). Put every `hiss`, `rumble` and `geiger` effect on the `NOISE` bus and keep `NOISE_TRIM = 0.745`: the owner asked three times (18 Dec 2026) for the buzzing to be quieter, so those layers sit about 25% below the old level. All sound is synthesized; never use copyrighted music.
- **Sound effects: one kind of sound per kind of moment (owner, 19 Dec 2026: "a lot of dings, not the same ding for everything").** Use the palette in `engine/sfx_palette.py` (already imported by every `audio.py` from Ep. 06 on), never `bell()` or `pop()` for new events: `chime` (the real ding) only twice per episode, on the element's name and one key moment; `arrive` (soft swell) when a new scene starts; `impact_ring` right after a `thump`/`boom`/`zap`; `marimba` for the loop ending and the next-episode card; `kalimba` and `vibe` in turn for other moments; `woodtick`, `blip` and `tap` in turn for labels and pills; `bubble` for cascades of many small events. `engine/revoice_sfx.py` converts an older `audio.py` to this palette.
- Loudness: measure `soundtrack_raw.wav` with ebur128, apply `volume=<-14 - I + 0.4>dB,alimiter=limit=0.76:attack=3:release=60:level=disabled`, mux with `-c:v copy -c:a aac -b:a 192k -movflags +faststart` into `videos/epNN-name.mp4`. Target about -14 LUFS.
- Spot-check 4-5 frames of the final file, and run `python3 -I engine/check_frames.py videos/epNN-name.mp4`. It lists frames that jump suddenly. Flashes, explosions and hard cuts are expected there; anything else, look at the frame and fix it before publishing.

### 3D

`remotion/` renders 3D episodes and single 3D shots in the same style; see `REMOTION.md`. Ep. 05 (iron) is the first 3D episode. Use 3D for new episodes only when `SERIES.md` says so.

## 7b. Cover

From Ep. 06 the cover is **just the element name (capitalised, e.g. "Oxygen"), its tile and "Ep. NN"**: no "How ... was born" and no series line (owner, 19 Dec 2026). `engine/cover.py` draws exactly that:
```bash
python3 -I engine/cover.py NN <atomic number> <tile colour hex> covers/epNN-name.jpg
```
- Same colour as the element's tile in the video (barium 4dff88, gold f2c040, carbon d7dde8, hydrogen 4fd8ff, lithium c8a2ff, silicon 9fd0ff, phosphorus ffa05a, calcium ffd88a, uranium 8dff6a, lead 9aa6bd, technetium 7fd6c2, beryllium b8ff8a, neon ff6a4a, platinum d9dde6, nitrogen 7fb2ff, sodium ffd34a, magnesium 9be38a). Add the element to `core.ELEM` in `engine/core.py` first if it's missing.
- Look at it: the name, tile and "Ep. NN" are all readable. Long names shrink to fit on their own.
- The profile grid only shows the middle of the cover, so keep anything new between y 360 and 1400.
- Keep every cover in this one style so the profile grid stays consistent (owner, 19 Dec 2026). Ep. 01-05 keep their old covers. `remotion/src/covers/Covers.tsx` holds 3D cover experiments that were not used.

## 8. Publish to the repo

- Commit code + `videos/epNN-name.mp4` + `covers/epNN-name.jpg` (stills, chunks and wav files are git-ignored), push to `main`.
- Media link for Metricool: `https://raw.githubusercontent.com/LukaTizic/atomarium-shorts/<commit-sha>/videos/epNN-name.mp4` (commit-pinned, so no stale cache).
- Cover link: the same, with `covers/epNN-name.jpg`.

## 9. Metricool (brand / blogId 8940299, timezone Europe/Warsaw)

- First check `getScheduledPosts`: if today already has an episode post at 17:45 (either of the two), make nothing and stop. Image carousels at 12:15 do not count.
- Make TWO posts for today at 17:45, both with `draft: true` (owner approves; switch to `draft: false` only when they say so). The cover can only be set per post, and YouTube rejects custom covers on this channel (unverified), which Metricool reports as an error. So:
  - **Post A - Instagram + TikTok + Facebook, with the cover:** providers instagram (`type: REEL`, `showReelOnFeed: true`) + tiktok (connected as atomarium.hq; `tiktokData` needs a `title`, "How <Element> Was Born | Every Element Ep. NN", plus `privacyOption: PUBLIC_TO_EVERYONE` and `isAigc: true`; without the title Metricool rejects the post) + facebook (the Atomarium Page, connected 19 Dec 2026; `facebookData: {type: REEL, title: "How <Element> Was Born | Every Element Ep. NN"}`). Same video, caption and cover for all three. Set `videoThumbnailUrl` to the cover link. If Metricool rejects it with VIDEO_THUMBNAIL_NOT_APPLICABLE, send it again with `videoCoverMilliseconds` (a frame showing the element tile) instead, and tell the owner.
  - **Post B - YouTube only, no cover:** provider youtube (`type: short`, title "How <Element> Was Born | Every Element Ep. NN", category SCIENCE_TECHNOLOGY, `madeForKids: false`, privacy public). Leave out both `videoThumbnailUrl` and `videoCoverMilliseconds`.
  - Same video link in both. Same caption, except the hashtags: Post A has at most 5, Post B 0-2. Both get the comment question as `firstCommentText`. When the owner approves, switch BOTH to `draft: false`.
  - **Plan limit:** Metricool's free plan allows 20 scheduled posts a month. If Metricool refuses a post because of a plan limit, tell the owner right away; never skip it silently.
- Caption (engagement rules 7-10): the search question as the first line, 2 or 3 short lines of the story, one reason to send it, the comment question, then "Ep. NN of How Every Element Was Born. Next: <element>.", then "See <element> atom by atom: atomariumhq.com/element/<english-name-lowercase>", then the hashtags (at most 5 specific ones; 0-2 for YouTube).

## 10. Report to the owner

- Send the video file and a short message: topic, length, the Metricool planner links for both posts, and "approve both in Metricool or reply 'post it'".
- Update `SERIES.md` (episode row, next teased element) and push.
- If anything failed (render, upload, Metricool), say exactly what and stop; never post a half-checked video.
- Plain hyphens only in anything the owner reads; no en or em dashes.
