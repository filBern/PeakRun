"""PeakRun : fabrique beta/models/parapet.glb (modèle original, sans texture, couleurs par sommet, 400 triangles max.).
Segment de 4 m : âme sombre (joints), blocs biseautés sur deux rangs, socle et quatre pierres de couronnement arrondies."""
import json, os, random, struct
R = random.Random(21); POS, COL = [], []
lin = lambda h: [((c / 255 + 0.055) / 1.055) ** 2.4 if c > 10 else c / 3294 for c in ((h >> 16) & 255, (h >> 8) & 255, h & 255)]
mix = lambda a, b, t: [x + (y - x) * t for x, y in zip(a, b)]
PIERRE = [lin(c) for c in (0xcdbf9f, 0xbfae8e, 0xd8ccb0, 0xb3a48c, 0xc7b59a)]; TETE = [lin(c) for c in (0xe0d5ba, 0xd3c7aa, 0xe8dec6, 0xcbbfa6)]
JOINT, MOUSSE, OMBRE = lin(0x5e5058), lin(0x7f8f4e), lin(0x8d7c78)
def quad(a, b, c, d, ca, cb, cc, cd):
    for p, q in ((a, ca), (b, cb), (c, cc), (a, ca), (c, cc), (d, cd)): POS.append(p); COL.append(q)
def bloc(s, y0, y1, z0, z1, x, coul, pied=0):
    """face biseautée d'un bloc, côté s (+1 ou -1) : 10 triangles"""
    b, xf, xb = 0.035, s * (x + R.uniform(0, 0.022)), s * 0.235
    j = lambda: R.uniform(-0.012, 0.012)
    ext = [(xb, y0, z0), (xb, y0, z1), (xb, y1, z1), (xb, y1, z0)]
    fr = [(xf, y0 + b + j(), z0 + b + j()), (xf, y0 + b + j(), z1 - b + j()), (xf, y1 - b + j(), z1 - b + j()), (xf, y1 - b + j(), z0 + b + j())]
    bas, haut = mix(coul, MOUSSE, pied * R.uniform(0.35, 0.75)), mix(coul, lin(0xf0e4c8), 0.12)
    ce, cf = [mix(bas, OMBRE, 0.45)] * 2 + [mix(haut, lin(0xf0e4c8), 0.3)] * 2, [bas, bas, haut, haut]
    o = (0, 3, 2, 1) if s > 0 else (0, 1, 2, 3)
    quad(*[fr[k] for k in o], *[cf[k] for k in o])
    for k in range(4):
        a, d = o[k], o[(k + 1) % 4]; quad(ext[a], ext[d], fr[d], fr[a], ce[a], ce[d], cf[d], cf[a])
def coupe(n, lo, hi, ec):
    """n longueurs irrégulières entre lo et hi"""
    w = [R.uniform(1 - ec, 1 + ec) for _ in range(n)]; t = sum(w); z = lo; out = []
    for v in w: out.append((z, z + v / t * (hi - lo))); z = out[-1][1]
    return out
L = 1.94 # les blocs s'arrêtent avant le bout : l'âme recouvre le segment voisin sans clignoter
for s in (-1, 1):
    x = s * 0.24; a, b, c, d = (x, 0, -2), (x, 0.8, -2), (x, 0.8, 2), (x, 0, 2)
    quad(*((a, d, c, b) if s < 0 else (a, b, c, d)), *[JOINT] * 4)
    for z0, z1 in coupe(3, -L, L, 0.2): bloc(s, 0.0, 0.17, z0 + 0.012, z1 - 0.012, 0.315, R.choice(PIERRE[1:4]), 1)
    for k, (y0, y1, n) in enumerate(((0.175, 0.475, 4), (0.48, 0.79, 5))):
        for z0, z1 in coupe(n, -L, L, 0.32): bloc(s, y0, y1, z0 + 0.012, z1 - 0.012, 0.262, R.choice(PIERRE), 0.35 if k == 0 else 0)
for z0, z1 in coupe(4, -L - 0.02, L + 0.02, 0.14): # couronnement
    z0 += 0.014; z1 -= 0.014; h, t, c = R.uniform(-0.025, 0.02), R.uniform(-0.012, 0.012), R.choice(TETE); w = 0.345 + R.uniform(-0.012, 0.015)
    prof = [(-w, 0.775), (-w, 0.885 + h), (-w * 0.62, 0.985 + h), (w * 0.62, 0.985 + h + t), (w, 0.885 + h), (w, 0.775)]
    cl = [mix(c, OMBRE, 0.5), c, mix(c, lin(0xfff3d8), 0.35), mix(c, lin(0xfff3d8), 0.25), c, mix(c, OMBRE, 0.5)]
    if R.random() < 0.5: cl[R.choice((2, 3))] = mix(c, MOUSSE, 0.5)
    for k in range(6):
        m = (k + 1) % 6; (xa, ya), (xb, yb) = prof[k], prof[m]; quad((xa, ya, z0), (xa, ya, z1), (xb, yb, z1), (xb, yb, z0), cl[k], cl[k], cl[m], cl[m])
    for z, sens in ((z0, 1), (z1, -1)):
        for a, b, d, e in ((0, 1, 4, 5), (1, 2, 3, 4)):
            q = [(*prof[k], z) for k in (a, b, d, e)]; cc = [mix(cl[k], OMBRE, 0.3) for k in (a, b, d, e)]
            quad(*(q[::sens]), *(cc[::sens]))
n = len(POS); tri = n // 3; assert tri <= 400, tri
b = b''.join(struct.pack('<3f', *p) for p in POS) + b''.join(struct.pack('<3f', *c) for c in COL)
ax = list(zip(*POS))
j = json.dumps({"asset": {"version": "2.0", "generator": "PeakRun parapet.py"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0, "name": "parapet"}],
  "meshes": [{"primitives": [{"attributes": {"POSITION": 0, "COLOR_0": 1}}]}],
  "accessors": [{"bufferView": 0, "componentType": 5126, "count": n, "type": "VEC3", "min": [struct.unpack('<f', struct.pack('<f', min(a)))[0] for a in ax], "max": [struct.unpack('<f', struct.pack('<f', max(a)))[0] for a in ax]}, {"bufferView": 1, "componentType": 5126, "count": n, "type": "VEC3"}],
  "bufferViews": [{"buffer": 0, "byteLength": n * 12}, {"buffer": 0, "byteOffset": n * 12, "byteLength": n * 12}], "buffers": [{"byteLength": len(b)}]}).encode()
j += b' ' * (-len(j) % 4)
out = os.path.join(os.path.dirname(__file__), '..', '..', 'beta', 'models', 'parapet.glb')
open(out, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(b)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(b), b'BIN\0') + b)
print(tri, 'triangles,', os.path.getsize(out), 'octets')
