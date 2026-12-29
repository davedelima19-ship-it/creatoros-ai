#!/usr/bin/env bash
# bash render.sh <job> <en|tl>
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"; P="$ROOT/jobs/$1"
# the speech model is English only; Tagalog is timed from pauses
if [ "$2" = "tl" ]; then export RM_MODELS=/nonexistent RM_ASR=; export HOME="$(mktemp -d)" PYTHONUSERBASE="$(python3 -m site --user-base)"; fi
rm -f "$P/timing.json"
cd "$ROOT/engine-kit" && python3 -m engine all "$P"
