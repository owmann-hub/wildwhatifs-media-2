#!/bin/bash
# join the two render halves, burn the word-by-word captions, mux the mix (loudnorm -14), final encode (STANDARD 4.10)
set -e; cd "$(dirname "$0")/.."
printf "file 'wh_a.mp4'\nfile 'wh_b.mp4'\n" > out/wh_list.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i out/wh_list.txt -c copy out/wh_join.mp4
for v in "" "_nomusic"; do
  o=../videos/2027-01-01-windhour${v/_/-}.mp4
  ffmpeg -y -loglevel error -i out/wh_join.mp4 -i out/windhour$v.wav -filter_complex "[0:v]scale=1080:1920:flags=lanczos,unsharp=5:5:0.55:5:5:0.0,ass=out/windhour.ass[v];[1:a]loudnorm=I=-14:TP=-1.5:LRA=11[a]" -map "[v]" -map "[a]" -c:v libx264 -preset veryfast -crf 20 -maxrate 7M -bufsize 14M -pix_fmt yuv420p -c:a aac -b:a 192k -ar 44100 -t 38.4 -movflags +faststart $o
done
ls -la ../videos/2027-01-01-windhour*.mp4
