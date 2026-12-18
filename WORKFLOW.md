# Daily episode workflow (Atomarium, @atomariumhq)

One run = one new episode of **How Every Element Was Born**, rendered, pushed here, and set up in Metricool as a **draft** for 17:45 Europe/Warsaw the same day (Instagram Reel + YouTube Short + TikTok). The run starts at 00:00 Europe/Warsaw; 17:45 is used so the uploads finish by 18:00. The owner approves every post; never publish without their OK.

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

`SERIES.md` says which style new episodes use ("Style for new episodes"). **2D:** follow every step below, using the latest 2D episode folder as the template. **3D:** steps 1-3 and 7b-10 are the same; for animation, rendering and sound follow `REMOTION.md` ("Making a 3D episode"), with `remotion/src/episodes/Ep05Iron.tsx` as the template.

## 1. Pick the topic

- `SERIES.md` lists published episodes and the element the last episode teased ("Next: X"). That teased element is this episode.
- Pick the element after it for this episode's own teaser, from the backlog in `SERIES.md`.

## 2. Research and fact-check

- Web search the origin story of the element (how/where it is made: Big Bang, fusion, s-process, r-process, supernovae, cosmic rays, labs), one "how we know" proof, and one everyday hook.
- Every claim on screen must be supported. Hedge what is debated ("most likely", "scientists still debate"). No "every atom" absolutes when some comes from elsewhere.
- Write the sources to `episodes/epNN-name/sources.md`.

## 3. Script (`lines.json`)

- 18-22 spoken lines, about 170-220 words total, about 65-75 s once narrated.
- Structure: hook (first 2 s, everyday object) -> where it comes from -> the process, shown step by step -> how we know -> why it matters / where it ended up -> payoff line -> "Next, <element>. Follow, so you don't miss it."
- Captions on screen use the same words as the narration (numbers as digits on screen, spelled out in `lines.json`, e.g. "twenty seventeen").
- `bounds`: one segment per line on the animation's own timeline (caption start times), len(bounds) = len(lines) + 1.

## 4. Animation (`render.py`)

- Copy `episodes/ep02-gold/render.py` as the template: it imports `engine/core.py` (captions, element tiles, nuclei, stars, fireworks, glow, interior plasma) and sets `core.TAG`, `core.SCENES`, `core.TOTAL`.
- Style rules: dark space background, Inter Display, colors AMBER (highlights), GREEN (barium / @handle), GOLD, PROTON red, NEUTRON grey-blue, ELECTRON cyan. Series tag "HOW EVERY ELEMENT WAS BORN  ·  EP. NN".
- Layout for 1080x1920: captions at y 400-600; visuals between y 700 and 1550; nothing important below y 1550 or in the bottom-right corner (Instagram/YouTube buttons).
- End card: "Next: <element>" caption + that element's tile + `follow_block(c, g, lt, t0)` from `engine/core.py` ("Follow so you don't miss it." + "@atomariumhq" + "atomariumhq.com"). Don't hand-write the follow lines; the shared helper keeps every episode the same.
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
- `audio.py`: copy from ep02 and rewrite only the CHORDS list, arp windows, ticks and the SFX timeline for this episode's events (keep `W()` retiming, ducking and `BED_GAIN = 0.92`: owner wants music/effects 5-10% quieter than the first narrated mix). All sound is synthesized; never use copyrighted music.
- Loudness: measure `soundtrack_raw.wav` with ebur128, apply `volume=<-14 - I + 0.4>dB,alimiter=limit=0.76:attack=3:release=60:level=disabled`, mux with `-c:v copy -c:a aac -b:a 192k -movflags +faststart` into `videos/epNN-name.mp4`. Target about -14 LUFS.
- Spot-check 4-5 frames of the final file, and run `python3 -I engine/check_frames.py videos/epNN-name.mp4`. It lists frames that jump suddenly. Flashes, explosions and hard cuts are expected there; anything else, look at the frame and fix it before publishing.

### 3D

`remotion/` renders 3D episodes and single 3D shots in the same style; see `REMOTION.md`. Ep. 05 (iron) is the first 3D episode. Use 3D for new episodes only when `SERIES.md` says so.

## 7b. Cover

```bash
python3 -I engine/cover.py NN <atomic number> <tile colour hex> covers/epNN-name.jpg
```
- Same colour as the element's tile in the video (barium 4dff88, gold f2c040, carbon d7dde8). Add the element to `core.ELEM` first if it's missing.
- Look at it: title on two lines, tile and "Ep. NN" all readable. Long names shrink to fit on their own.
- The profile grid only shows the middle of the cover, so keep anything new between y 360 and 1400.

## 8. Publish to the repo

- Commit code + `videos/epNN-name.mp4` + `covers/epNN-name.jpg` (stills, chunks and wav files are git-ignored), push to `main`.
- Media link for Metricool: `https://raw.githubusercontent.com/LukaTizic/atomarium-shorts/<commit-sha>/videos/epNN-name.mp4` (commit-pinned, so no stale cache).
- Cover link: the same, with `covers/epNN-name.jpg`.

## 9. Metricool (brand / blogId 8940299, timezone Europe/Warsaw)

- First check `getScheduledPosts`: if today already has a post (either of the two), make nothing and stop.
- Make TWO posts for today at 17:45, both with `draft: true` (owner approves; switch to `draft: false` only when they say so). The cover can only be set per post, and YouTube rejects custom covers on this channel (unverified), which Metricool reports as an error. So:
  - **Post A - Instagram + TikTok, with the cover:** providers instagram (`type: REEL`, `showReelOnFeed: true`) + tiktok (connected as atomarium.hq; `tiktokData` needs a `title`, "How <Element> Was Born | Every Element Ep. NN", plus `privacyOption: PUBLIC_TO_EVERYONE`; without the title Metricool rejects the post). Set `videoThumbnailUrl` to the cover link. If Metricool rejects it with VIDEO_THUMBNAIL_NOT_APPLICABLE, send it again with `videoCoverMilliseconds` (a frame showing the element tile) instead, and tell the owner.
  - **Post B - YouTube only, no cover:** provider youtube (`type: short`, title "How <Element> Was Born | Every Element Ep. NN", category SCIENCE_TECHNOLOGY, `madeForKids: false`, privacy public). Leave out both `videoThumbnailUrl` and `videoCoverMilliseconds`.
  - Same video link and caption in both. When the owner approves, switch BOTH to `draft: false`.
- Caption: 2 short paragraphs of the story, then "Ep. NN of How Every Element Was Born. Next: <element>.", then "See <element> atom by atom: atomariumhq.com/element/<english-name-lowercase>", then 10 hashtags.

## 10. Report to the owner

- Send the video file and a short message: topic, length, the Metricool planner links for both posts, and "approve both in Metricool or reply 'post it'".
- Update `SERIES.md` (episode row, next teased element) and push.
- If anything failed (render, upload, Metricool), say exactly what and stop; never post a half-checked video.
- Plain hyphens only in anything the owner reads; no en or em dashes.
