#!/bin/bash
# js/three.js: three.js 0.187 (MIT) with only what the game uses, in one small file: 0.6 MB instead of 2.2 MB in six files from another server.
# usage: tools/three/build.sh <folder with node_modules/three and node_modules/esbuild>      (npm i three@0.187.0 esbuild)
# Run it again when a THREE.something is used for the first time (it is missing until then: `undefined is not a constructor`), and raise js/three.js?h= in index.html and sw.js.
set -e; cd "$(dirname "$0")/../.."; R=$PWD; W=$(cd "$1" && pwd); E=$W/.entry.mjs
N=$(grep -ohE "THREE\.[A-Za-z0-9_]+" index.html js/*.js --exclude=three.js | sed 's/THREE\.//' | sort -u)
# for checks and tools that compare things, not used by the game itself
X="AmbientLight FloatType Line LineBasicMaterial LineSegments NearestFilter REVISION UnsignedByteType UnsignedIntType"
{ echo "export { $(echo $N $X | tr ' ' '\n' | sort -u | paste -sd,) } from 'three';"
  echo "export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; export { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'; export { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';"; } > "$E"
"$W/node_modules/.bin/esbuild" "$E" --bundle --format=esm --minify --target=safari15 --legal-comments=eof --outfile="$R/js/three.js"; rm "$E"; ls -la "$R/js/three.js"
