# Claude Wrapped, the film

**Wrap up your one year of Claude into a short 3D film! Your activity decides the ending.** Everyone's is slightly different, from 30 seconds to just over 2 minutes long.

You also get a set of story cards for Instagram: short, silent loops you can post one after another.

![Moments from the film and the story cards, with made-up numbers](assets/preview.webp)

> **Art and aesthetic by [potakaaa](https://github.com/potakaaa) (Rald Helbiro)**, from [claude-wrapped](https://github.com/potakaaa/claude-wrapped) ([see it live](https://claudewrapped.rald.site)). The auras come from there too. Go and star the original.

## Make yours

Paste this into Claude Code, or any coding agent:

```
Make my Claude Wrapped film: npx -y github:realdavian/claude-wrapped-video --video
```

Or run it yourself:

```bash
npx -y github:realdavian/claude-wrapped-video            # watch it in your browser
npx -y github:realdavian/claude-wrapped-video --video    # save it, 1080x1920, with the story cards
npx -y github:realdavian/claude-wrapped-video --small    # the same, with a smaller film to send, 720x1280
npx -y github:realdavian/claude-wrapped-video --cards    # only the story cards
```

Or install the Claude Code plugin, then say "make my wrapped film":

```
/plugin marketplace add realdavian/claude-wrapped-video
/plugin install wrapped-video@claude-wrapped-video
```

You need [Node.js](https://nodejs.org) 18 or newer. Saving also needs Chrome, Edge, Brave or Chromium, and [ffmpeg](https://ffmpeg.org).

Saved files go in `claude-wrapped-2026` in your home folder: the film in `video`, the cards in `stories`.

## How long it takes

Watching in the browser starts right away. Saving a 1:16 film at full size took:

| Computer | Time |
|---|---|
| MacBook Air M3 | under 45 seconds |
| Linux desktop, small built-in AMD graphics | about 2 minutes |
| Windows laptop from 2020, GTX 1660 Ti | about 5 minutes |

The story cards add about half as much again. Full-size films are about 100 to 450 MB, and small ones up to about 30 MB. Each card is about 10 MB.

**No graphics chip?** We don't test full films on CPU-only machines, such as most cloud servers. It may take hours, so use a normal laptop or desktop if you can.

## Privacy

Everything stays on your computer. The film reads your local Claude Code and Cowork history and keeps only counts, dates, and model and tool names. It also checks your plan type and when you started. It never shows project names, and the only prompts it shows are one-word ones like "continue".

It can't see Claude on the web, on your phone or on other computers. Claude Code deletes old logs, so some totals are estimates, and the last card says so.

## Credits

Art direction, shaders and auras: [potakaaa](https://github.com/potakaaa), MIT License. Built with three.js and opentype.js. Voice made with Kokoro TTS. Fonts: Unbounded, Inter, Source Serif 4 and IBM Plex Mono. See [NOTICE.md](NOTICE.md).

MIT. A fan project, not affiliated with Anthropic.
