#!/bin/bash
# js/react.js (what people do after a point): bash tools/moves/mk.sh <folder with the animations as npz files (tools/people/anim.py), and the resting bones of Sports_Male_02 and Sports_Female_01>
# clips.json: which seconds of which animation; bake.py: animation -> bones; react.src.js: how the game plays them
set -e; D="$(cd "$(dirname "$0")" && pwd)"; python3 -B "$D/bake.py" "$D" "$1" "$D/../../js/react.js"; node --check --input-type=module < "$D/../../js/react.js" && ls -la "$D/../../js/react.js"
