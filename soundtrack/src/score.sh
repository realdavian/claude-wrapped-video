#!/bin/sh
# usage: score.sh [mix]  -> only remix when 'mix' is given
cd "$(dirname "$0")/.."
[ "$1" = mix ] || uv run -q --with numpy --with scipy python src/music.py
uv run -q --with numpy --with scipy python src/mix.py && ffmpeg -v error -y -i out/score_raw.wav -af loudnorm=I=-13:TP=-1:LRA=9 -ar 48000 out/score.wav && ffmpeg -hide_banner -i out/score.wav -af ebur128=peak=true -f null - 2>&1 | tail -12 | grep -E 'I:|LRA:|Peak:'
