#!/bin/bash
# bump every version string together: tools/bump.sh 71
# The programs get the number of the version. Pictures, courts and fonts get a mark made from what is in them (one for fonts/, one for the
# rest), so that a phone only fetches them again when they have really changed. Run it again after changing one of them.
set -e; cd "$(dirname "$0")/.."; v=$1; [ -n "$v" ] || { echo "usage: tools/bump.sh <n>"; exit 1; }
p=p$(cat img/*.webp models/arena-*.glb | sha1sum | cut -c1-7); f=f$(cat fonts/*.woff2 | sha1sum | cut -c1-7)
R="s/\.js\?v=[0-9]+/.js?v=$v/g; s/\.(webp|glb)\?v=[0-9a-z]+/.\1?v=$p/g; s/\.woff2\?v=[0-9a-z]+/.woff2?v=$f/g"
sed -i -E "s/tennis-duel-v[0-9]+/tennis-duel-v$v/; $R" sw.js
sed -i -E "s/VERSION_TAG = 'v[0-9]+'/VERSION_TAG = 'v$v'/; s/AV = '\?v=[0-9a-z]+'/AV = '?v=$p'/; $R" index.html
sed -i -E "$R" js/*.js
python3 tools/preload.py
grep -n "tennis-duel-v\|?v=" sw.js; grep -n "VERSION_TAG = \|?v=" index.html js/*.js
