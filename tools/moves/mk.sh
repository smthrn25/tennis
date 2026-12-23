#!/bin/bash
# js/react.js (what people do after a point): bash tools/moves/mk.sh <folder with the BVH files of the CMU motion database named in clips.json>
# clips.json: which seconds of which recording; bake.py: recording -> directions of the bones; meta.js, react_fn.js: how the game plays them
set -e; D="$(cd "$(dirname "$0")" && pwd)"; O="$(mktemp -d)"
python3 -I -B "$D/bake.py" "$D" "$1" "$D/clips.json" "$O/out.js"
{ cat "$D/head.js"; sed -e 's/^export const/const/' "$O/out.js"; cat "$D/meta.js" "$D/react_fn.js"; } > "$D/../../js/react.js"
node --check --input-type=module < "$D/../../js/react.js" && ls -la "$D/../../js/react.js"
