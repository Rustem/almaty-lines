"""Pitched roofs for real footprints, used by bake.py.

Every wall gets one roof plane that rises inwards at the same slope; a point of the roof belongs to the lowest plane above
it. For rectangles, L, T and U shapes that is exactly the hipped roof a builder would make. Where the shape is too odd for
the rule the planes do not add up to the footprint, and the building keeps a flat roof."""
import math
import numpy as np
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
import shapely

BIG = 400.0


def offset(ring, d):
    """The ring moved outwards by d, one corner for each corner. Rings run with the building on their left."""
    out, n = [], len(ring)
    for i in range(n):
        a, b, c = ring[i - 1], ring[i], ring[(i + 1) % n]
        u = (b[0] - a[0], b[1] - a[1]); v = (c[0] - b[0], c[1] - b[1])
        lu, lv = math.hypot(*u) or 1, math.hypot(*v) or 1
        p, q = (u[1] / lu, -u[0] / lu), (v[1] / lv, -v[0] / lv)      # outward normals
        k = max(.35, 1 + p[0] * q[0] + p[1] * q[1])
        out.append((b[0] + (p[0] + q[0]) * d / k, b[1] + (p[1] + q[1]) * d / k))
    return out


def planes(rings):
    E = []
    for r in rings:
        n = len(r)
        for i in range(n):
            a, b, o, c = r[i], r[(i + 1) % n], r[i - 1], r[(i + 2) % n]
            l = math.hypot(b[0] - a[0], b[1] - a[1])
            if l < .05: return None
            u = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); m = (-u[1], u[0])
            def side(p, q, r_, end):      # direction of the roof plane's edge at a corner
                e1 = np.subtract(q, p); e2 = np.subtract(r_, q)
                if e1[0] * e2[1] - e1[1] * e2[0] >= -1e-9: return m      # an outer corner
                n1 = np.array([-e1[1], e1[0]]) / np.hypot(*e1); n2 = np.array([-e2[1], e2[0]]) / np.hypot(*e2)
                s = n1 + n2; k = np.hypot(*s)
                return tuple(s / k / max(.2, k / 2)) if k > .1 else m    # an inner corner: along the valley
            A, B = side(o, a, b, 0), side(a, b, c, 1)
            E.append((a, m, Polygon([a, b, (b[0] + B[0] * BIG, b[1] + B[1] * BIG), (a[0] + A[0] * BIG, a[1] + A[1] * BIG)])))
    return E


def lower(f, e):
    """The half plane where f's plane is lower than e's."""
    (a, m, _), (b, k, _) = f, e
    n = (m[0] - k[0], m[1] - k[1]); c = m[0] * a[0] + m[1] * a[1] - k[0] * b[0] - k[1] * b[1]
    l = math.hypot(*n)
    if l < 1e-6: return Polygon() if c <= 1e-6 else None
    n = (n[0] / l, n[1] / l); p = (n[0] * c / l, n[1] * c / l); t = (-n[1], n[0])
    Q = lambda s, d: (p[0] + t[0] * s * 3 * BIG - n[0] * d, p[1] + t[1] * s * 3 * BIG - n[1] * d)
    return Polygon([Q(-1, 0), Q(1, 0), Q(1, 3 * BIG), Q(-1, 3 * BIG)])


def roof(outer, holes, slope, cap, eaves, gabled):
    """None, or dict(p=[x, z, height, ...], t=[corners of triangles], n=corners that repeat the walls, g=first gable wall)."""
    X, Z = outer[0]      # near the origin the geometry is exact
    if X or Z:
        near = lambda r: [(x - X, z - Z) for x, z in r]
        q = roof(near(outer), [near(h) for h in holes], slope, cap, eaves, gabled)
        if q: q['p'] = [(x + X, z + Z, h) for x, z, h in q['p']]
        return q
    rings = [offset(outer, eaves)] + [offset(h[::-1], eaves)[::-1] for h in holes]
    pts, tri, index = [], [], {}
    def corner(x, z, h):
        k = (round(x, 1), round(z, 1))
        if k not in index: index[k] = len(pts); pts.append((x, z, h))
        return index[k]
    if gabled and len(outer) == 4 and not holes:
        r = rings[0]; L = [math.dist(r[i], r[(i + 1) % 4]) for i in range(4)]
        g = 0 if L[0] + L[2] < L[1] + L[3] else 1
        w = (L[g] + L[g + 2]) / 2; rise = min(cap, slope * w / 2)
        mid = lambda i: ((r[i][0] + r[(i + 1) % 4][0]) / 2, (r[i][1] + r[(i + 1) % 4][1]) / 2)
        p = [(*q, 0) for q in r] + [(*mid(g), rise), (*mid(g + 2), rise)]
        a, b, c, d = g, (g + 1) % 4, (g + 2) % 4, (g + 3) % 4
        return dict(p=p, t=[b, c, 5, b, 5, 4, d, a, 4, d, 4, 5], n=4, g=g, rise=rise)
    if sum(map(len, rings)) > 26: return None
    P = Polygon(rings[0], [h for h in rings[1:]])
    if not P.is_valid: return None
    E = planes([rings[0]] + [h[::-1] for h in rings[1:]])
    if not E: return None
    faces, total, top = [], 0, 0
    for e in E:
        cut = []
        for f in E:
            if f is e: continue
            h = lower(f, e)
            cut.append(f[2] if h is None else f[2].intersection(h))
        g = e[2].intersection(P).difference(unary_union(cut))
        total += g.area
        for q in getattr(g, 'geoms', [g]):
            if q.geom_type == 'Polygon' and q.area > .15:
                faces.append((e, q)); top = max(top, max((x - e[0][0]) * e[1][0] + (z - e[0][1]) * e[1][1] for x, z in q.exterior.coords))
    if abs(total - P.area) > .02 * P.area or top < .4: return None
    s = min(slope, cap / top)
    for r in rings:
        for x, z in r:
            pts.append((x, z, 0)); index.setdefault((round(x, 1), round(z, 1)), len(pts) - 1)
    n = len(pts)
    for (a, m, _), q in faces:
        q = q.simplify(.05)
        for t in shapely.constrained_delaunay_triangles(q).geoms:
            c = [corner(x, z, max(0, ((x - a[0]) * m[0] + (z - a[1]) * m[1]) * s)) for x, z in t.exterior.coords[:3]]
            if len(set(c)) == 3: tri += c
    return dict(p=pts, t=tri, n=n, rise=top * s) if len(tri) >= 9 else None
