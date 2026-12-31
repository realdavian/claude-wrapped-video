---
name: claude-wrapped-video
description: Make the user's Claude Wrapped film, a short 3D film of their 2026 with Claude, set to music, and a set of story cards for Instagram. Use when the user asks for their Claude Wrapped, wrapped film, video or story cards, or a year in review of their Claude use.
---

# Claude Wrapped, the film and story cards

One command reads the local history, picks the story, and makes the film and the story cards. Don't ask questions first. Nothing is uploaded.

## Make it

1. Run this in the background. It prints its progress and the time left:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/film.mjs" --video
   ```

   Outside the plugin, use `npx -y github:realdavian/claude-wrapped-video --video`.
   Use `--small` instead if they want to send the film in a chat, `--cards` if they only want the cards, or neither to just watch it in the browser.

2. Tell the user how long the film will take, once it says. The cards come after it and take about half as long.
3. When it's done, it prints two paths: the film, then the folder of cards. They are in `claude-wrapped-2026` in the home folder, under `video` and `stories`. With `--cards`, it prints only the folder. Give them what was made, briefly:
   - **The film:** tell them to turn the sound on.
   - **The story cards:** 5-second loops for Instagram Stories. One song runs through the set, so send the folder to their phone and post them in number order, or pick a favourite. To post them silent, or with another song, mute them in Instagram. Each card is its own story. Most people get eight, and some get fewer.

## If something goes wrong

The tool tries other browsers and slower ways of saving by itself. It ends with code 1 if something is missing, and says what:

- **No video:** it leaves the film as a web page. Give them that page, then fix the cause if they still want a video and cards.
- **No cards:** the film is fine, so give them that first. Then run it once more with `--cards`.

| What you see | What to do |
|---|---|
| ffmpeg is needed | Offer to install it with the command shown. Ask first |
| No Chrome, Edge, Brave or Chromium found | Offer to install one, or set `CHROME_PATH` if it is somewhere unusual |
| The browser closed early, on Linux | Usually a hand-unpacked Chrome. Suggest installing it properly. Never turn off its sandbox |
| No graphics chip found | Say it may take hours, and that the cards are skipped. Suggest a normal laptop or desktop |
| The browser stopped sending frames | Try once more with `--small` |
| No screen, such as over SSH | Add `--no-open`, and give them the path |
| Nothing from 2026 on this computer | This is a real film, so give it to them kindly. Don't joke about it or push them to use Claude more. Mention once that it can run on another computer |
| None of the prompts are left | There isn't enough for a film. Offer `--demo`, which uses made-up numbers |

Don't edit the tool's code to get past an error. Tell the user what it said.

## Before they share it

Don't describe the ending before they've watched it, or say that others exist. The last card gives a little of it away, so suggest watching the film first. Afterwards, check only what applies:

- **It says they used their banked reset:** the logs can't tell that from moving to a bigger plan, so ask.
- **It says they took the holidays off:** it only knows about this computer, so ask if they used Claude elsewhere.
- **The last card says "includes estimates":** so do the totals.

## Only if they ask to change the words

Run with `--write-script film.json`, edit it, then run with `--script film.json --video`. The cards use the same script, but speak as the user, so some lines change from "you" to "I". Never change a number, add a claim, or put project names or prompts on screen. Keep lines about the same length, with no emoji. Spoken lines are recorded, so they can't change.
