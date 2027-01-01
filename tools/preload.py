#!/usr/bin/env python3
# The list of program files at the top of index.html (<link rel="modulepreload">): made from the imports, so that it is never out of date. tools/bump.sh runs it.
import os, re
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); p = os.path.join(R, 'index.html'); s = open(p).read(); seen = []
def walk(path, src):
    for m in re.findall(r"(?:^|\n|;)\s*(?:import|export)\b[^;'\"]*?from\s*['\"](\.{1,2}/[^'\"]+)['\"]", src):
        q = os.path.normpath(os.path.join(os.path.dirname(path), m))
        if q not in seen: seen.append(q); f = q.split('?')[0]; walk(f, open(os.path.join(R, f)).read())
walk('index.html', s)
i = s.index('<link rel="modulepreload" href="js/three.js'); i = s.index('\n', i) + 1; j = s.index('<!-- /preload -->')
s = s[:i] + ''.join('<link rel="modulepreload" href="%s">\n' % q for q in seen) + s[j:]
s, n = re.subn(r'\+\+nJs / \d+', '++nJs / %d' % (len(seen) + 1), s); assert n == 1
# everything of three.js that is used has to be in js/three.js (tools/three/build.sh)
import glob
J = [f for f in glob.glob(os.path.join(R, 'js', '*.js')) if not f.endswith('/three.js')]; used = set(re.findall(r'THREE\.([A-Za-z0-9_]+)', s + ''.join(open(f).read() for f in J)))
T = open(os.path.join(R, 'js', 'three.js')).read(); has = set(x.split(' as ')[-1].strip() for m in re.findall(r'export\s*\{([^}]*)\}', T) for x in m.split(','))
if used - has: raise SystemExit('not in js/three.js, run tools/three/build.sh: ' + ' '.join(sorted(used - has)))
open(p, 'w').write(s); print('preload:', len(seen) + 1, 'program files')
