#!/bin/bash
# bump every version string together: tools/bump.sh 71
set -e; cd "$(dirname "$0")/.."; v=$1; [ -n "$v" ] || { echo "usage: tools/bump.sh <n>"; exit 1; }
sed -i -E "s/tennis-duel-v[0-9]+/tennis-duel-v$v/; s/\.(js|webp|woff2|glb)\?v=[0-9]+/.\1?v=$v/g" sw.js
sed -i -E "s/VERSION_TAG = 'v[0-9]+'/VERSION_TAG = 'v$v'/; s/AV = '\?v=[0-9]+'/AV = '?v=$v'/; s/\.(js|webp|woff2|glb)\?v=[0-9]+/.\1?v=$v/g" index.html
sed -i -E "s/\.(js|webp|woff2|glb)\?v=[0-9]+/.\1?v=$v/g" js/*.js
grep -n "tennis-duel-v\|?v=" sw.js; grep -n "VERSION_TAG = \|?v=" index.html js/*.js
