---
name: claude-wrapped-video
description: Make the user's Claude Wrapped film, a short 3D film of their 2026 with Claude, set to music. Use when the user asks for their Claude Wrapped, wrapped film or video, or a year in review of their Claude use.
---

# Claude Wrapped, the film

One command reads the local history, picks the story and makes the film. Don't ask questions first. Nothing is uploaded.

## Make it

1. Run this in the background. It prints its progress and the time left:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/film.mjs" --video
   ```

   Outside the plugin, use `npx -y github:realdavian/claude-wrapped-video --video`.
   Use `--small` instead if they want to send it in a chat. If they only want to watch, leave out both.

2. Tell the user how long it will take, once it says.
3. When it's done, give them the file in one or two lines, and tell them to turn the sound on.

## If something goes wrong

The tool tries other browsers and slower ways of saving by itself. If no video can be saved, it says why, leaves the film as a web page and ends with code 1. Give them that page, then fix the cause if they still want a video.

| What you see | What to do |
|---|---|
| ffmpeg is needed | Offer to install it with the command shown. Ask first |
| No Chrome, Edge, Brave or Chromium found | Offer to install one, or set `CHROME_PATH` if it is somewhere unusual |
| The browser closed early, on Linux | Usually a hand-unpacked Chrome. Suggest installing it properly. Never turn off its sandbox |
| No graphics chip found | Say it may take hours. Suggest a normal laptop or desktop |
| The browser stopped sending frames | Try once more with `--small` |
| No screen, such as over SSH | Add `--no-open`, and give them the path |
| Nothing from 2026 on this computer | This is a real film, so give it to them kindly. Don't joke about it or push them to use Claude more. Mention once that it can run on another computer |
| None of the prompts are left | There isn't enough for a film. Offer `--demo`, which uses made-up numbers |

Don't edit the tool's code to get past an error. Tell the user what it said.

## Before they share it

Don't describe the ending before they've watched it, or say that others exist. Afterwards, check only what applies:

- **It says they used their banked reset:** the logs can't tell that from moving to a bigger plan, so ask.
- **It says they took the holidays off:** it only knows about this computer, so ask if they used Claude elsewhere.
- **The last card says "includes estimates":** so do the totals.

## Only if they ask to change the words

Run with `--write-script film.json`, edit it, then run with `--script film.json --video`. Never change a number, add a claim, or put project names or prompts on screen. Keep lines about the same length, with no emoji. Spoken lines are recorded, so they can't change.
