# Moving Atomarium to another Claude account

Everything the videos need lives in this repo: the engine, the voice setup, the fonts (`fonts/`), the step-by-step `WORKFLOW.md`, `SERIES.md` (what was posted, what comes next), and the Remotion 3D setup (`remotion/`, `REMOTION.md`; Ep. 05 iron is the first 3D episode and the template for more). A new Claude account makes the same videos once it can reach this repo and Metricool.

## 1. On the new Claude account (paid plan: scheduled tasks need Pro or higher)

1. Customize > Connectors: connect **Metricool** (sign in to the Metricool account that holds the Atomarium brand, blogId 8940299).
2. Connect **GitHub** with the account that owns `LukaTizic/atomarium-shorts` (or add the new GitHub user as a collaborator with write access).
3. Optional: from the plugin directory, add **Remotion** (full Remotion docs as skills; see `REMOTION.md`) and **animation-studio**. The nightly task does not need them: everything it uses is written down in this repo.
4. Optional: turn on memory and tell Claude "I run Atomarium (@atomariumhq); the repo is LukaTizic/atomarium-shorts".
5. In a chat, paste: *"Attach LukaTizic/atomarium-shorts with push access, read MOVING.md, and create the scheduled task described there."*

## 2. Switch over the same day

- The new task runs at 00:00 Europe/Warsaw. On the old account, turn off "Atomarium daily episode" the same day, so two runs never race for the same slot.
- Step 0 of the task skips the run if Metricool already has a post that day, so a missed switch-off makes nothing twice in practice, but don't rely on it.

## 3. The scheduled task

- Name: `Atomarium daily episode`
- Schedule: `CRON_TZ=Europe/Warsaw 0 0 * * *` (midnight; the old account's usage reset was 1am)
- Connectors it needs: Metricool, and the GitHub/repo access tool (add_repo). Nothing else.
- Push notifications on.
- Prompt (copy exactly):

```text
Make today's episode of Atomarium (@atomariumhq), the user's science shorts channel on Instagram, YouTube and TikTok. Series: "How Every Element Was Born". Each episode is a narrated, animated 1080x1920 short (about 65-75 s) that the user approves before it goes public. This run happens at night; the episode goes out today at 17:45 Europe/Warsaw once the user approves it (17:45, not 18:00, so it is live by 18:00).

0. Use the current_time tool to get today's date. Check Metricool (getScheduledPosts, blogId 8940299, timezone Europe/Warsaw) for a post already set for any time today. If one exists (published, scheduled or draft), today's slot is taken: make nothing, send no message, and stop.
1. Attach the GitHub repository LukaTizic/atomarium-shorts with push access (add_repo), clone it, then read WORKFLOW.md and SERIES.md in it. Follow WORKFLOW.md step by step: it has the setup commands (pip packages, Kokoro voice model download, fonts), style and layout rules, file layout, cover, mixing targets and the exact Metricool settings.
2. Make the episode that SERIES.md names as next (the element the previous episode teased at its end), using the latest episode folder as the template and engine/core.py + engine/narrate.py: research and fact-check with web search (hedge anything scientists still debate, save sources.md), write lines.json, render.py and audio.py, narrate with Kokoro voice af_heart, look at a contact sheet of stills at the busiest moments and fix any overlap or cut-off text before the full render, render, mix to about -14 LUFS with all sound synthesized (no copyrighted music, keep BED_GAIN = 0.92 so the background stays a bit quieter under the voice), and make the cover as WORKFLOW.md says.
3. Commit and push to main. Use commit-pinned raw GitHub links for the video and cover. In Metricool (blogId 8940299, timezone Europe/Warsaw) create TWO posts for TODAY at 17:45, both as DRAFTS (draft: true), with the same video and caption:
   - Post A: Instagram Reel + TikTok, with the cover (videoThumbnailUrl). tiktokData needs the title "How <Element> Was Born | Every Element Ep. NN" and privacyOption PUBLIC_TO_EVERYONE.
   - Post B: YouTube Short only (same title, category SCIENCE_TECHNOLOGY, not made for kids, public), with NO cover: leave out videoThumbnailUrl and videoCoverMilliseconds, because YouTube rejects custom covers on this channel.
   Never publish or set draft to false unless the user explicitly approves in this session.
4. Send the user the finished video with SendUserFile and a short SendUserMessage: episode title, length, a one-line summary, the Metricool planner links for both posts, and: Approve both in Metricool before 17:45, or reply "post it" here. If they reply "post it", update BOTH posts to draft: false for the same date and time and confirm.
5. Update SERIES.md (new row, next teased element) and push.

Quality bar: the same as the earlier episodes. If any step fails (render, narration, upload, Metricool), tell the user exactly what failed and stop; never schedule a half-checked video. In everything the user reads, write in English and use plain hyphens, never en or em dashes.
```

## What does not move

- Chat history and saved memory stay on the old account (nothing in them is needed to make episodes).
- The "Atomarium profile picture" design canvas stays on the old account; download the picture you use first.
- Once the YouTube channel is phone-verified, Post B can carry the cover again: drop the "NO cover" rule in the prompt and in WORKFLOW.md step 9.
