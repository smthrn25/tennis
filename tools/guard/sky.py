# The figures of the twelve signs as they stand in the sky: python3 -I tools/guard/sky.py lines.json stars.json   (both from d3-celestial, BSD-3-Clause, (c) 2015 Olaf Frohn) -> the FIG table of js/signs.js
import json, sys, math
L = {f['id']: f['geometry']['coordinates'] for f in json.load(open(sys.argv[1]))['features']}; ST = [(f['geometry']['coordinates'], f['properties']['mag']) for f in json.load(open(sys.argv[2]))['features'] if f['properties']['mag'] < 6.2]
def vec(l, b): l, b = math.radians(l), math.radians(b); return (math.cos(b) * math.cos(l), math.cos(b) * math.sin(l), math.sin(b))
dot = lambda a, b: sum(x * y for x, y in zip(a, b))
for k in 'Ari Tau Gem Cnc Leo Vir Lib Sco Sgr Cap Aqr Psc'.split():
    P, I, E = [], {}, []
    for line in L[k]:
        q = []
        for p in line:
            t = tuple(round(v, 2) for v in p[:2])
            if t not in I: I[t] = len(P); P.append(p[:2])
            q.append(I[t])
        E += [(a, b) for a, b in zip(q, q[1:]) if a != b]
    c = [sum(vec(*p)[i] for p in P) for i in range(3)]; n = math.sqrt(dot(c, c)); c = [v / n for v in c]; e = (-c[1], c[0], 0); m = math.hypot(*e); e = [v / m for v in e]; u = (c[1] * e[2] - c[2] * e[1], c[2] * e[0] - c[0] * e[2], c[0] * e[1] - c[1] * e[0]); out = []
    for p in P:
        v = vec(*p); mag = min((mm for q, mm in ST if abs(q[1] - p[1]) < .35 and abs((q[0] - p[0] + 180) % 360 - 180) * math.cos(math.radians(p[1])) < .35), default=4.6); out.append([-dot(v, e) / dot(v, c), dot(v, u) / dot(v, c), mag])      # seen from the ground: right ascension grows to the left
    x0, x1, y0, y1 = min(p[0] for p in out), max(p[0] for p in out), min(p[1] for p in out), max(p[1] for p in out); s = 2 / max(x1 - x0, y1 - y0); E = sorted(set(tuple(sorted(x)) for x in E))
    print(f"  {k}: [{json.dumps([v for p in out for v in (round((p[0] - (x0 + x1) / 2) * s, 3), round((p[1] - (y0 + y1) / 2) * s, 3), round(max(.25, min(1, (5.2 - p[2]) / 4.2)), 2))], separators=(',', ':'))}, {json.dumps([v for q in E for v in q], separators=(',', ':'))}],")
