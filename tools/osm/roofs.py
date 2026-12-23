"""Pitched roofs for real footprints, used by bake.py.

Every wall gets one roof plane that rises inwards at the same slope; a point of the roof belongs to the lowest plane above
it. For rectangles, L, T and U shapes that is exactly the hipped roof a builder would make. Where the shape is too odd for
the rule the planes do not add up to the footprint. Then wings() lays a plain hipped roof over each of the few rectangles
that make up the building; they run into each other as real wings do, and what they leave uncovered stays flat."""
import math
import numpy as np
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
import shapely
import shapely.affinity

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
    if len(tri) < 9: return None
    keep = [i for i in range(len(pts)) if i < n or i in tri]      # corners merged away leave points that belong to no triangle
    at = {i: k for k, i in enumerate(keep)}
    return dict(p=[pts[i] for i in keep], t=[at[i] for i in tri], n=n, rise=top * s)


def merged(v, gap):
    out = []
    for x in sorted(v):
        if out and x - out[-1][-1] < gap: out[-1].append(x)
        else: out.append([x])
    return [(q[0] + q[-1]) / 2 for q in out]


def rectangles(shape, share):
    """The rectangles, along the main walls, that cover most of a footprint: [(x0, z0, x1, z1)] in a turned frame, its angle."""
    p = list(shape.exterior.coords); s = c = 0
    for a, b in zip(p, p[1:]):      # the walls vote for a direction; a right angle counts as the same one
        l, w = math.dist(a, b), 4 * math.atan2(b[1] - a[1], b[0] - a[0]); s += l * math.sin(w); c += l * math.cos(w)
    turn = math.atan2(s, c) / 4
    g = shapely.affinity.rotate(shape, -turn, origin=(0, 0), use_radians=True)
    q = [v for r in [g.exterior, *g.interiors] for v in r.coords]
    for gap in (.6, 1, 1.6, 2.5, 4, 6):
        X, Z = (merged([v[k] for v in q], gap) for k in (0, 1))
        if len(X) < 24 and len(Z) < 24: break
    X, Z = np.array(X[:40]), np.array(Z[:40]); nx, nz = len(X), len(Z)
    if nx < 2 or nz < 2: return [], turn
    cells = shapely.box(X[:-1, None], Z[None, :-1], X[1:, None], Z[None, 1:])
    inside = shapely.area(shapely.intersection(cells, g)); size = shapely.area(cells); left = inside.copy(); out = []
    total = lambda m: np.pad(m, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    i0, j0, i1, j1 = (v.ravel() for v in np.meshgrid(np.arange(nx), np.arange(nz), np.arange(nx), np.arange(nz), indexing='ij'))
    ok = (i1 > i0) & (j1 > j0); i0, j0, i1, j1 = i0[ok], j0[ok], i1[ok], j1[ok]
    over = lambda T: T[i1, j1] - T[i0, j1] - T[i1, j0] + T[i0, j0]
    full, all_ = over(total(size)), over(total(inside))
    fit = (all_ > share * full) & (np.minimum(X[i1] - X[i0], Z[j1] - Z[j0]) > 3.4)
    while fit.any() and len(out) < 7:
        new = np.where(fit, over(total(left)) + all_ * .02, -1); k = int(new.argmax())
        if out and new[k] - all_[k] * .02 < max(14, .035 * g.area): break
        out.append((X[i0[k]], Z[j0[k]], X[i1[k]], Z[j1[k]])); left[i0[k]:i1[k], j0[k]:j1[k]] = 0
    return out, turn


def wings(outer, holes, slope, cap, eaves, least):
    """dict(p, t, k=how many rectangles, rise): the first 4 k points are their corners. None if they cover less than `least`."""
    X, Z = outer[0]
    g = Polygon([(x - X, z - Z) for x, z in outer], [[(x - X, z - Z) for x, z in h] for h in holes])
    if not g.is_valid: return None
    R, turn = rectangles(g, .95)
    if not R: R, turn = rectangles(g, .7)      # nothing square about it: the best single fit
    if not R or unary_union([box(*r) for r in R]).area < least * g.area: return None
    R = [(a - eaves, b - eaves, c + eaves, d + eaves) for a, b, c, d in R]
    s = min(slope, cap / max(min(c - a, d - b) / 2 for a, b, c, d in R)); corners, ridge, t = [], [], []
    for i, (a, b, c, d) in enumerate(R):
        o, w, n = 4 * i, min(c - a, d - b) / 2, 4 * len(R) + 2 * i
        corners += [(a, b, 0), (c, b, 0), (c, d, 0), (a, d, 0)]
        if c - a >= d - b:
            ridge += [(a + w, b + w, w * s), (c - w, b + w, w * s)]
            t += [o, o + 1, n + 1, o, n + 1, n, o + 1, o + 2, n + 1, o + 2, o + 3, n, o + 2, n, n + 1, o + 3, o, n]
        else:
            ridge += [(a + w, b + w, w * s), (a + w, d - w, w * s)]
            t += [o, o + 1, n, o + 1, o + 2, n + 1, o + 1, n + 1, n, o + 2, o + 3, n + 1, o + 3, o, n, o + 3, n, n + 1]
    cs, sn = math.cos(turn), math.sin(turn)
    p = [(x * cs - z * sn + X, x * sn + z * cs + Z, h) for x, z, h in corners + ridge]
    return dict(p=p, t=t, k=len(R), rise=max(q[2] for q in p))
