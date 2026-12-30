# The soundtrack

Needs [uv](https://docs.astral.sh/uv/) and ffmpeg. Run from this folder:

```bash
mkdir -p out
uv run --python 3.12 --with librosa --with soundfile --with scipy python voice/fx.py   # the boss: turns voice/take_final.wav into the giant voice
src/score.sh                                                                          # the score: synthesises every instrument, then mixes
ffmpeg -y -i out/score.wav -c:a aac -b:a 192k -movflags +faststart ../assets/score.m4a
```

`fx.py` also writes `src/voice_cues.json` (when each line is spoken, in bars) and `src/voice_env.json` (how loud it is, 30 times a second). Copy both to `../src/` if you change the voice, because the picture follows them. The film is 60 bars at 125 BPM, and the scene timings live in `../src/main.js`.

This makes `score.m4a`, for the full ride. The cabin films (`score-peace.m4a`, `score-away.m4a`) and No Drama (`score-break.m4a`, 54.5 bars) start with the same music and then go their own way. A quiet year (`score-quiet.m4a`, 16.5 bars) has the same chords, slowly, with no drums. Day One (`score-first.m4a`, 37.6 bars) is its own short arrangement for the same instruments. Their scripts are not in this folder yet, and neither is the one for `bonk.wav`, the knock on the glass that is only mixed in for people who kept hitting limits.
