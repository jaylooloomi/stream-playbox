#!/usr/bin/env bash
# 把 FSD50K 裡標明 CC0 的錄音剪成遊戲音效。用法：build.sh <放 {編號}.wav 的資料夾>
# 來源：https://huggingface.co/datasets/Fhrozen/FSD50k （編號即 freesound.org 的音檔編號，授權見 docs/assets.md）
set -euo pipefail
src=$1
out=$(dirname "$0")/../../public/audio/cat-bank/sfx
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$out"
# 輸出檔名 來源編號 起點 長度 高通頻率 淡出
while read -r name id start len hp fade; do
  ffmpeg -nostdin -v error -y -ss "$start" -t "$len" -i "$src/$id.wav" \
    -af "aformat=channel_layouts=mono,highpass=f=$hp,afade=t=in:d=0.004,areverse,afade=t=in:d=$fade,areverse" "$tmp/t.wav"
  # 呼嚕幾乎全在 460 Hz 以下，手機喇叭放不出來：用失真長出中頻泛音再混回去
  if [[ $name == purr-* ]]; then
    ffmpeg -nostdin -v error -y -i "$tmp/t.wav" -filter_complex \
      "asplit[a][b];[b]highpass=f=120,volume=14dB,asoftclip=type=tanh,highpass=f=450,lowpass=f=2200,volume=11dB[h];[a][h]amix=inputs=2:normalize=0" "$tmp/p.wav"
    mv "$tmp/p.wav" "$tmp/t.wav"
  fi
  # 鐵罐聲第一下太尖，會卡住整體音量：先把尖峰壓圓
  if [[ $name == tin-* ]]; then
    ffmpeg -nostdin -v error -y -i "$tmp/t.wav" -af "loudnorm=I=-19:TP=-6,asoftclip=type=tanh:threshold=0.35" -ar 44100 "$tmp/p.wav"
    mv "$tmp/p.wav" "$tmp/t.wav"
  fi
  # 硬幣錄音的能量多半在 12 kHz 以上，很多喇叭和耳朵收不到：收掉超高頻、補 3～4 kHz 的敲擊感，尖峰壓圓
  if [[ $name == coin-* ]]; then
    ffmpeg -nostdin -v error -y -i "$tmp/t.wav" -af "lowpass=f=9000,lowpass=f=9000,equalizer=f=3400:t=o:w=1.6:g=8,volume=9dB,asoftclip=type=tanh:threshold=0.5" -ar 44100 "$tmp/p.wav"
    mv "$tmp/p.wav" "$tmp/t.wav"
  fi
  peak=$(ffmpeg -nostdin -i "$tmp/t.wav" -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(.*\) dB/\1/p')
  # 對齊短時響度（-19 LUFS），同類的變化才不會忽大忽小；峰值最多到 -1.5 dB
  loud=$(ffmpeg -nostdin -nostats -i "$tmp/t.wav" -af "apad=pad_dur=1,ebur128" -f null - 2>&1 | grep -aoP ' M: *\K-?[0-9]+\.[0-9]+' | sort -g | tail -1)
  gain=$(awk -v p="$peak" -v l="$loud" 'BEGIN { a = -19 - l; b = -1.5 - p; print a < b ? a : b }')
  ffmpeg -nostdin -v error -y -i "$tmp/t.wav" -af "volume=${gain}dB" -ar 44100 -b:a 80k -map_metadata -1 "$out/$name.mp3"
done <<'LIST'
ask-1 192046 0 0.62 180 0.08
ask-2 110010 0.12 0.9 180 0.2
ask-3 192048 0 0.62 180 0.1
happy-1 156643 0.06 0.76 180 0.08
happy-2 262312 0.01 0.6 180 0.18
happy-3 412017 0.1 1.3 180 0.1
happy-4 262314 0 0.85 180 0.12
chirp-1 262308 0.05 0.45 180 0.14
chirp-2 401930 0 0.6 180 0.12
chirp-3 262313 0 0.48 180 0.12
yelp-1 362953 0.07 0.46 180 0.06
yelp-2 66515 0 0.52 180 0.18
yelp-3 66513 0 0.84 180 0.15
purr-1 182854 2.6 2.4 60 0.6
purr-2 393895 2.8 2.4 60 0.7
door-1 382665 2.60 0.6 50 0.2
door-2 382665 1.28 0.6 50 0.2
open-1 382665 0.12 0.5 50 0.2
coin-1 423337 0 0.45 200 0.1
coin-2 349275 0.18 0.5 200 0.12
coin-3 349274 0.05 0.5 200 0.12
coin-4 349276 0 0.5 200 0.12
tin-1 184741 0 0.5 150 0.1
tin-2 184735 0 0.9 150 0.2
tin-3 184738 0 0.7 150 0.2
LIST
