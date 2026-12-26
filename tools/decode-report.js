#!/usr/bin/env node
// Decode the text copied from the game's data screen ("複製報告" / "複製片段").
// The game packs the data as TDLOGZ:/TDCLIPZ: (gzip + base64) or TDLOGJ:/TDCLIPJ: (plain JSON).
// usage: node tools/decode-report.js pasted.txt [out-dir]    (or pipe the text in on stdin)
// Writes report.json / clip-N.json and prints a short summary. A clip can be played back in the game with
// window.__tennis.playClip(json, speed) while a match is running (the camera then shows it like a replay).
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const src = process.argv[2] && process.argv[2] !== '-' ? fs.readFileSync(process.argv[2], 'utf8') : fs.readFileSync(0, 'utf8');
const out = process.argv[3] || '.';
fs.mkdirSync(out, { recursive: true });
const re = /TD(LOG|CLIP)([ZJ]):([A-Za-z0-9+/=]+|\{[\s\S]*?\}(?=\s*(?:\n(?:網球對決|Starnet)|\nTD|$)))/g;
let m, n = 0, found = 0;
while ((m = re.exec(src))) {
  const json = m[2] === 'Z' ? zlib.gunzipSync(Buffer.from(m[3].replace(/\s+/g, ''), 'base64')).toString('utf8') : m[3];
  const obj = JSON.parse(json); found++;
  const name = m[1] === 'LOG' ? 'report.json' : `clip-${++n}.json`;
  fs.writeFileSync(path.join(out, name), JSON.stringify(obj, null, 1));
  if (m[1] === 'LOG') console.log(`${name}: ${obj.v} · ${obj.matches.length} matches · ${obj.matches.reduce((a, x) => a + (x.shots ? x.shots.length : 0), 0)} shot rows · ${obj.errs ? obj.errs.length : 0} errors`);
  else console.log(`${name}: ${obj.v} · tag ${obj.tag} · ${obj.mode} · ${obj.frames.length} frames · rally ${obj.rally} · input ${JSON.stringify(obj.input.slice(-8))}`);
}
if (!found) console.log('no TDLOG / TDCLIP block found');
