#!/usr/bin/env bash
# Downloads the raw Kaggle datasets into ./.data (git-ignored).
# Needs KAGGLE_API_TOKEN (or ~/.config/kaggle/kaggle.json) and uv.
set -euo pipefail
out="${1:-.data}"
mkdir -p "$out/dl" "$out/wdw"
uvx -q --python 3.11 --with six kaggle datasets download -d ayushtankha/hackathon -p "$out/dl" --unzip
uvx -q --python 3.11 --with six kaggle datasets download -d chadwambles/walt-disney-world-wait-times -p "$out/wdw" --unzip
