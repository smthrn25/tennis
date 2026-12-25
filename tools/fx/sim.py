#!/usr/bin/env python3
"""Dust, mist and fire for the particles (js/vfx.js): a small solver for moving air, and a camera that looks at the result.
  python3 tools/fx/sim.py <book> <out.npz> [size of the grid, 160] [seed]        books: burst, ground, wisp, fire      (needs numpy, scipy, numba)
Air that cannot be squeezed (the pressure is found with a Fourier transform, so the box closes on itself; the edges are calmed), smoke carried along twice
(MacCormack) to keep it sharp, a push for the small whirls that a coarse grid loses. What burns or bursts makes room for itself: air is born there.
Every picture is seen from the front, and says for each point: how much is there, and how much light arrives from above, from the right, the left and from
behind, dimmed by what lies in the way (light bounces on inside the dust: a few weaker, longer rays stand for that)."""
import sys, time
import numpy as np, numba as nb, scipy.fft as sf
F = np.float32

@nb.njit(parallel=True, fastmath=True, cache=True)
def carry(q, u, v, w, dt, out):      # where did it come from (two half steps back), and what was there; closed box
    X, Y, Z = q.shape
    for i in nb.prange(X):
        for j in range(Y):
            for k in range(Z):
                a, b, c = i - 0.5 * dt * u[i, j, k], j - 0.5 * dt * v[i, j, k], k - 0.5 * dt * w[i, j, k]
                i0, j0, k0 = int(np.floor(a)), int(np.floor(b)), int(np.floor(c)); fx, fy, fz = a - i0, b - j0, c - k0
                i1, j1, k1 = (i0 + 1) % X, (j0 + 1) % Y, (k0 + 1) % Z; i0 %= X; j0 %= Y; k0 %= Z
                g = (1 - fx) * (1 - fy) * (1 - fz); h = (1 - fx) * (1 - fy) * fz; l = (1 - fx) * fy * (1 - fz); m = (1 - fx) * fy * fz; n = fx * (1 - fy) * (1 - fz); o = fx * (1 - fy) * fz; p = fx * fy * (1 - fz); r = fx * fy * fz
                U = g * u[i0, j0, k0] + h * u[i0, j0, k1] + l * u[i0, j1, k0] + m * u[i0, j1, k1] + n * u[i1, j0, k0] + o * u[i1, j0, k1] + p * u[i1, j1, k0] + r * u[i1, j1, k1]
                V = g * v[i0, j0, k0] + h * v[i0, j0, k1] + l * v[i0, j1, k0] + m * v[i0, j1, k1] + n * v[i1, j0, k0] + o * v[i1, j0, k1] + p * v[i1, j1, k0] + r * v[i1, j1, k1]
                W = g * w[i0, j0, k0] + h * w[i0, j0, k1] + l * w[i0, j1, k0] + m * w[i0, j1, k1] + n * w[i1, j0, k0] + o * w[i1, j0, k1] + p * w[i1, j1, k0] + r * w[i1, j1, k1]
                a, b, c = i - dt * U, j - dt * V, k - dt * W
                i0, j0, k0 = int(np.floor(a)), int(np.floor(b)), int(np.floor(c)); fx, fy, fz = a - i0, b - j0, c - k0
                i1, j1, k1 = (i0 + 1) % X, (j0 + 1) % Y, (k0 + 1) % Z; i0 %= X; j0 %= Y; k0 %= Z
                out[i, j, k] = (1 - fx) * ((1 - fy) * ((1 - fz) * q[i0, j0, k0] + fz * q[i0, j0, k1]) + fy * ((1 - fz) * q[i0, j1, k0] + fz * q[i0, j1, k1])) + fx * ((1 - fy) * ((1 - fz) * q[i1, j0, k0] + fz * q[i1, j0, k1]) + fy * ((1 - fz) * q[i1, j1, k0] + fz * q[i1, j1, k1]))

@nb.njit(parallel=True, fastmath=True, cache=True)
def mend(q, a, b, u, v, w, dt, out):      # MacCormack: put back half of what going there and back again has lost, never beyond the neighbours it came from
    X, Y, Z = q.shape
    for i in nb.prange(X):
        for j in range(Y):
            for k in range(Z):
                i0, j0, k0 = int(np.floor(i - dt * u[i, j, k])), int(np.floor(j - dt * v[i, j, k])), int(np.floor(k - dt * w[i, j, k])); lo, hi = 1e30, -1e30
                for x in (i0 % X, (i0 + 1) % X):
                    for y in (j0 % Y, (j0 + 1) % Y):
                        for z in (k0 % Z, (k0 + 1) % Z): t = q[x, y, z]; lo = min(lo, t); hi = max(hi, t)
                out[i, j, k] = min(hi, max(lo, a[i, j, k] + 0.5 * (q[i, j, k] - b[i, j, k])))

def move(q, u, v, w, dt, sharp=True):
    a = np.empty_like(q); carry(q, u, v, w, dt, a)
    if not sharp: return a
    b, o = np.empty_like(q), np.empty_like(q); carry(a, u, v, w, -dt, b); mend(q, a, b, u, v, w, dt, o); return o

class Box:
    def __init__(s, n, seed):
        s.n = n; s.r = np.random.default_rng(seed); X, Y, Z = n; k = [sf.fftfreq(X), sf.fftfreq(Y), sf.rfftfreq(Z)]; s.K = [(2 * np.pi * a).astype(F).reshape(sh) for a, sh in zip(k, [(-1, 1, 1), (1, -1, 1), (1, 1, -1)])]
        s.k2 = sum(a * a for a in s.K); s.k2[0, 0, 0] = 1; s.g = [np.arange(m, dtype=F).reshape(sh) for m, sh in zip(n, [(-1, 1, 1), (1, -1, 1), (1, 1, -1)])]
        m = np.sqrt(s.k2) / np.pi; s.low = np.exp(-(m / 0.72) ** 8).astype(F); e = [np.minimum(1, np.minimum(a, m - 1 - a) / (0.10 * m)) for a, m in zip(s.g, n)]; s.edge = np.clip(e[0] * e[1] * e[2], 0, 1).astype(F) ** 0.25
    f = staticmethod(lambda a: sf.rfftn(a, workers=4)); i = lambda s, a: sf.irfftn(a, s.n, workers=4).astype(F)
    def free(s, u, v, w, born=None):      # take out what squeezes the air; born: how much new air comes out of each cell
        a, b, c = s.f(u), s.f(v), s.f(w); d = 1j * (s.K[0] * a + s.K[1] * b + s.K[2] * c)
        if born is not None: d = d - s.f(born)
        p = d / -s.k2; p[0, 0, 0] = 0; return s.i((a - 1j * s.K[0] * p) * s.low), s.i((b - 1j * s.K[1] * p) * s.low), s.i((c - 1j * s.K[2] * p) * s.low)      # (low: without the finest ripples, which the grid cannot carry)
    def thin(s, q, r): return np.maximum(0, s.i(s.f(q) * np.exp(-s.k2 * r * r / 2)))      # spreads out by r cells
    def whirl(s, lo, hi, slope=-5 / 3):      # a field of whirls between two sizes (in cells), of strength 1
        q = [s.r.standard_normal(s.n).astype(F) for _ in range(3)]; m = np.sqrt(s.k2); band = np.where((m > 2 * np.pi / hi) & (m < 2 * np.pi / lo), m ** ((slope - 2) / 2), 0).astype(F); a, b, c = [s.f(x) * band for x in q]
        o = [s.i(1j * (s.K[1] * c - s.K[2] * b)), s.i(1j * (s.K[2] * a - s.K[0] * c)), s.i(1j * (s.K[0] * b - s.K[1] * a))]; k = np.sqrt(np.mean(sum(x * x for x in o))) + 1e-9; return [x / k for x in o]
    def noise(s, lo, hi, slope=-2.2):
        m = np.sqrt(s.k2); q = s.i(s.f(s.r.standard_normal(s.n).astype(F)) * np.where((m > 2 * np.pi / hi) & (m < 2 * np.pi / lo), m ** slope, 0)); return q / (q.std() + 1e-9)
    def spin(s, u, v, w, e):      # vorticity confinement
        g = lambda a, ax: (np.roll(a, -1, ax) - np.roll(a, 1, ax)) * 0.5
        a, b, c = g(w, 1) - g(v, 2), g(u, 2) - g(w, 0), g(v, 0) - g(u, 1); m = np.sqrt(a * a + b * b + c * c); x, y, z = g(m, 0), g(m, 1), g(m, 2); l = np.sqrt(x * x + y * y + z * z) + 1e-5; x /= l; y /= l; z /= l; return e * (y * c - z * b), e * (z * a - x * c), e * (x * b - y * a)

def look(rho, sig, axis_top=1):
    """from the front (+z looks at us): covered, and the light from above, the right, the left, behind and in front (each 0..1 where something is)"""
    r = rho * sig; cum = lambda a, ax, back: (np.flip(np.cumsum(np.flip(a, ax), ax), ax) if back else np.cumsum(a, ax)) - 0.5 * a
    T = np.exp(-cum(r, 2, True)); w = (r * T); A = 1 - np.exp(-r.sum(2)); n = np.maximum(w.sum(2), 1e-6)
    def lit(ax, back): t = cum(r, ax, back); l = 0.55 * np.exp(-t) + 0.28 * np.exp(-0.35 * t) + 0.17 * np.exp(-0.10 * t); return (w * l).sum(2) / n
    return np.stack([A, lit(1, True), lit(0, True), lit(0, False), lit(2, False), lit(2, True)], -1).astype(F)      # x: right is the high end, y: up is the high end

def main():
    book, out = sys.argv[1:3]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 160; seed = int(sys.argv[4]) if len(sys.argv) > 4 else 3; t0 = time.time(); P = []; n = 32
    n3 = (N, N, max(64, N * 3 // 4)); B = Box(n3, seed); X, Y, Z = B.g; cx, cy, cz = (N - 1) / 2, (N - 1) / 2, (n3[2] - 1) / 2; o = np.zeros(n3, F); u, v, w = o.copy(), o.copy(), o.copy(); q = N / 160
    ball = lambda x, y, z, r, e: np.clip((r - np.sqrt((X - x) ** 2 + (Y - y) ** 2 + (Z - z) ** 2)) / e + 0.5, 0, 1)
    AT = {int(round(95 * (i / 31) ** 1.35)) for i in range(32)}; i = 0
    while len(AT) < 32: AT.add(i); i += 1      # (at first everything changes fast: the pictures lie closer together there)
    snap = P.append
    if book in ('burst', 'ground'):
        # a blow: dust thrown out in fingers, some ahead of the others, that curl up and thin out
        g = book == 'ground'; y0 = 0.16 * N if g else cy; r0 = 0.05 * N; rho = np.clip(ball(cx, y0, cz, r0 * 1.4, 6 * q) * (0.9 + 0.8 * B.noise(4 * q, 26 * q)), 0, 3); a, b, c = B.whirl(7 * q, 70 * q); a2, b2, c2 = B.whirl(5 * q, 26 * q); src = ball(cx, y0, cz, r0, 6 * q); steps = 96; h = B.r
        J = []      # the fingers: small lumps with a speed of their own
        for i in range(54 if g else 64):
            t, p = i * 2.39996 + h.uniform(-0.3, 0.3), (h.uniform(-0.05, 0.6) if g else np.arcsin(np.clip(1 - 2 * (i + 0.5) / 64 + h.uniform(-0.1, 0.1), -1, 1))); d = np.array([np.cos(t) * np.cos(p), np.sin(p), np.sin(t) * np.cos(p)]); J.append((d, (h.uniform(0.25, 1.0) ** 0.7 * 1.35 if g else h.uniform(0.55, 1.0)), h.uniform(0.45, 1.0) * (1 if g else 0.8)))
        for s in range(steps):
            if s < 7:
                k = (1 - s / 7); 
                for d, sp, sz in J: m = ball(cx + d[0] * r0 * (0.9 + 0.35 * s * sp), y0 + d[1] * r0 * (0.9 + 0.35 * s * sp), cz + d[2] * r0 * (0.9 + 0.35 * s * sp), 4.2 * q * sz, 4 * q); f = 5.2 * q * sp * k; u += m * d[0] * f; v += m * d[1] * f * (0.8 if g else 1); w += m * d[2] * f; rho += m * 0.26 * k
            l = np.clip(rho * 1.5, 0, 1); e = (0.30 if g else 0.62) * np.exp(-s / 7) * q; e2 = (0.075 if g else 0.17) * np.exp(-s / 26) * q; u += l * (a * e + a2 * e2); v += l * (b * e + b2 * e2); w += l * (c * e + c2 * e2); x = B.spin(u, v, w, 0.05 * np.exp(-s / 40)); u += x[0]; v += x[1]; w += x[2]
            if g: lo = np.clip((Y - 0.13 * N) / (3 * q), 0, 1); v = v * lo + np.maximum(v, 0) * (1 - lo)      # (the ground: nothing goes down through it)
            u, v, w = B.free(u, v, w, src * (0.55 * np.exp(-s / 2.2)) if s < 10 else None); fade = 0.994 if s > 8 else 1; u, v, w = [move(z * B.edge * fade, u, v, w, 1.0, s < 40) for z in (u, v, w)]
            rho = B.thin(move(rho, u, v, w, 1.0), (0.42 if s < 40 else 0.34) * q) * 0.988; rho = np.maximum(0, rho - 0.0010 * (s > 14)); rho[:, :1] = 0
            if g: rho *= np.clip((Y - 0.12 * N) / (2 * q), 0, 1)
            if s in AT: snap(look(rho, 0.060 / q)); print(book, s, round(time.time() - t0, 1), 's', round(float(rho.sum()) / 1e3, 1), flush=True)
    elif book == 'wisp':
        # mist: a cloud with holes that is drawn out into threads
        rho = np.clip(ball(cx, cy, cz, 0.15 * N, 14 * q) * (0.55 + 0.9 * B.noise(7 * q, 44 * q)), 0, 2.5); a, b, c = B.whirl(12 * q, 80 * q); a2, b2, c2 = B.whirl(5 * q, 24 * q); rx, ry, rz = X - cx, Y - cy, Z - cz; r = np.sqrt(rx ** 2 + ry ** 2 + rz ** 2) + 1; ph = np.exp(-(r / (0.24 * N)) ** 2)
        u += (a * 1.5 + rx / r * 0.9) * q * ph; v += (b * 1.5 + ry / r * 0.9) * q * ph; w += (c * 1.5 + rz / r * 0.9) * q * ph
        for s in range(96):
            if s < 30: k = 0.06 * q; u += a2 * k * ph; v += b2 * k * ph; w += c2 * k * ph
            x = B.spin(u, v, w, 0.05); u += x[0]; v += x[1]; w += x[2]; u, v, w = B.free(u, v, w); u, v, w = [move(z * B.edge * 0.996, u, v, w, 1.0, s < 40) for z in (u, v, w)]; rho = np.maximum(0, B.thin(move(rho, u, v, w, 1.0), 0.30 * q) * 0.992 - 0.0009 * (s > 10))
            if s in AT: snap(look(rho, 0.085 / q)); print(book, s, round(time.time() - t0, 1), 's', flush=True)
    else:
        # fire: a lump of something that burns; hot air rises, tears into tongues and goes out from the edges
        y0 = 0.20 * N; T = np.clip(ball(cx, y0, cz, 0.085 * N, 8 * q) * (1.25 + 0.6 * B.noise(5 * q, 30 * q)), 0, 1.6); a, b, c = B.whirl(6 * q, 50 * q); u += a * 1.1 * q * T; v += b * 1.1 * q * T + 1.3 * q * T; w += c * 1.1 * q * T; sm = o.copy()
        for s in range(96):
            if s < 44: m = ball(cx + 0.02 * N * np.sin(s * 0.5), y0 - 0.02 * N, cz + 0.02 * N * np.cos(s * 0.41), 0.055 * N * (1 - s / 80), 7 * q) * (0.8 + 0.5 * B.noise(6 * q, 30 * q)); T = np.maximum(T, np.clip(m, 0, 1.4) * (1 - s / 40))
            v += T * 0.125 * q; x = B.spin(u, v, w, 0.15); u += x[0]; v += x[1]; w += x[2]; u, v, w = B.free(u, v, w, np.clip(T, 0, 1) * 0.020 * (s < 40)); u, v, w = [move(z * B.edge * 0.997, u, v, w, 1.0, s < 60) for z in (u, v, w)]
            T0 = move(T, u, v, w, 1.0); T = np.maximum(0, T0 * 0.9935 - 0.0056 - 0.0085 * np.clip(T0, 0, 1.3) ** 3); sm = np.maximum(0, move(sm, u, v, w, 1.0) * 0.985 + np.clip(T0 - T, 0, 1) * 0.55 - 0.001)
            if s in AT:
                e = np.clip((T - 0.10) / 0.9, 0, None); ab = e * 0.10 / q + sm * 0.012 / q; tr = np.exp(-(np.flip(np.cumsum(np.flip(ab, 2), 2), 2) - 0.5 * ab)); g_ = e ** 1.25 * 0.085 / q * tr; E = g_.sum(2); H = (g_ * T).sum(2) / np.maximum(E, 1e-5); S = 1 - np.exp(-(sm * 0.030 / q).sum(2)); snap(np.stack([E, H, S], -1).astype(F)); print(book, s, round(time.time() - t0, 1), 's', round(float(E.max()), 2), flush=True)
    np.savez_compressed(out, P=np.stack(P).astype(np.float16)); print(book, 'done', len(P), round(time.time() - t0, 1), 's')
main()
