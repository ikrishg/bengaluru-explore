"""The terminals with models of their own, as they are on the map: outlines, bridges to the planes, and where planes stand.

  python tools/build_terminals.py CITY AREAS.json        (after build_airport.py; before build_airport_town.py, if there is one)

AREAS.json is OpenStreetMap around the airport (see README.md). cities/CITY/build.json says what to take:
"terminals": { "outlines": { name: number on the map, … }, "drawn": { name: outline that is not on the map, … }, "others": [numbers of more
buildings that have a model], "empty": [outlines where no plane stands], "landside": [outlines on the side of the town, not paved],
"areas": [[kind, outline], …] painted there (see src/engine/city/surfaces.js), "paved": how far around a terminal all is paved, where the map has no apron, "wide": share of the places for long journeys }

Writes cities/CITY/airport/map.js, and takes these buildings and the guessed planes out of public/data/CITY/airport.json.
"""

import json
import sys

import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon

from city import read_city

city = read_city(sys.argv[1])
ways = [way for way in json.loads(open(sys.argv[2], encoding='utf-8').read())['elements'] if way.get('tags')]
OWN = json.loads((city.folder / 'build.json').read_text(encoding='utf-8'))['terminals']
AHEAD, ASIDE, WHEEL, FULL = 14.1, 1.95, 14, 0.86  # metres from the middle of a plane to its door and its front wheel; share of places taken
rng = np.random.default_rng(11)

place = lambda p: tuple(round(float(v), 1) for v in city.to_metres(p['lat'], p['lon']))  # noqa: E731
line_of = lambda way: [place(p) for p in way['geometry']]  # noqa: E731
kind = lambda way: way['tags'].get('aeroway')  # noqa: E731
by_id = {way['id']: way for way in ways}
outlines = {name: line_of(by_id[id])[:-1] for name, id in OWN['outlines'].items()} | {k: [tuple(p) for p in v] for k, v in OWN.get('drawn', {}).items()}
models = [Polygon(p).buffer(0) for p in outlines.values()] + [Polygon(line_of(by_id[id])).buffer(0) for id in OWN.get('others', [])]
walls = shapely.union_all(models)
empty = shapely.union_all([Polygon(p) for p in OWN.get('empty', [])])


def plane(x, z, angle, size):
    """Its outline from above, with the space it needs"""
    body = [(20, -2.4), (20, 2.4), (5, 2.6), (-4, 18), (-8, 18), (-5, 2.6), (-14, 2.6), (-19, 7), (-20, 7), (-20, -7), (-19, -7), (-14, -2.6), (-5, -2.6), (-8, -18), (-4, -18), (5, -2.6)]
    c, s = np.cos(angle), np.sin(angle)
    return Polygon([(x + (a * c - b * s) * size, z + (a * s + b * c) * size) for a, b in body])


def at_door(door, angle, size):
    c, s = np.cos(angle), np.sin(angle)
    return door[0] - c * AHEAD * size - s * ASIDE * size, door[1] - s * AHEAD * size + c * ASIDE * size


# the bridges: every way begins at a wall, or branches off another one
bridges = [line_of(way) for way in ways if kind(way) == 'jet_bridge' and 'geometry' in way]
starts = [b[::-1] if walls.distance(Point(b[-1])) < 9 < walls.distance(Point(b[0])) else b for b in bridges]
trunks = [b for b in starts if walls.distance(Point(b[0])) < 9]
branches = [b for b in starts if walls.distance(Point(b[0])) >= 9]
leads = [LineString(line_of(way)) for way in ways if kind(way) == 'parking_position' and 'geometry' in way]
nodes = [place(way) for way in ways if kind(way) == 'parking_position' and 'lat' in way]
lanes = shapely.union_all([LineString(line_of(way)) for way in ways if (kind(way) or '').startswith('taxi') and 'geometry' in way])


def inwards(x, z):
    """The direction from a plane to the terminal: along the line that leads there, or straight at the nearest long wall"""
    here = Point(x, z)
    near = [line for line in leads if line.distance(here) < 16 and line.length > 20]
    if near:
        line = min(near, key=lambda line: line.distance(here))
        p, q = line.coords[0], line.coords[-1]
        if walls.distance(Point(p)) < walls.distance(Point(q)):
            p, q = q, p
        back = line.coords[-2] if q == line.coords[-1] else line.coords[1]
        return float(np.arctan2(q[1] - back[1], q[0] - back[0]))
    best = None
    for shape in models:
        ring = np.array(shape.simplify(4).exterior.coords)
        for a, b in zip(ring[:-1], ring[1:], strict=True):
            if np.hypot(*(b - a)) > 14 and (best is None or LineString([a, b]).distance(here) < best[0]):
                best = LineString([a, b]).distance(here), a, b
    _, a, b = best
    out = np.array([b[1] - a[1], a[0] - b[0]])
    if (a - (x, z)) @ out < 0:
        out = -out
    return float(np.arctan2(out[1], out[0]))


gates, planes, taken = [], [], []
fixed = []
for trunk in trunks:
    mine = [b for b in branches if min(np.hypot(b[0][0] - p[0], b[0][1] - p[1]) for p in trunk) < 2.5]
    if mine:
        node = min(range(len(trunk)), key=lambda i: np.hypot(trunk[i][0] - mine[0][0][0], trunk[i][1] - mine[0][0][1]))
        path, doors = trunk[: node + 1], [trunk[-1], *(b[-1] for b in mine)]
        if node in (0, len(trunk) - 1):
            path, doors = trunk[:2], doors[1:] if node else doors
    else:
        path, doors = trunk[:2], [trunk[-1]]
    if len(path) < 2 or np.hypot(path[-1][0] - doors[0][0], path[-1][1] - doors[0][1]) < 6:
        path = [trunk[0], tuple(np.round((np.array(trunk[0]) * 0.45 + np.array(trunk[-1]) * 0.55), 1).tolist())]
    gates.append((path, doors))
    fixed.append(LineString(path).buffer(2.6))
fixed = shapely.union_all(fixed)


def fits(shape):
    return walls.distance(shape) > 2.5 and not shape.intersects(fixed) and not shape.intersects(empty) and all(shape.distance(other) > 2 for other in taken)


found = []
for path, doors in gates:
    heads, left = [], list(doors)
    # one plane for a long journey at two bridges, or one at each
    order = [(d, 1.6) for d in doors] if len(doors) > 1 and rng.random() < OWN.get('wide', 0.5) else []
    for door, size in order + [(d, 1) for d in doors]:
        if door not in left:
            continue
        angle = inwards(*door)
        x, z = at_door(door, angle, size)
        shape = plane(x, z, angle, size)
        if not fits(shape) or rng.random() > FULL:
            continue
        taken.append(shape)
        planes.append((round(x, 1), round(z, 1), round(angle, 3), size))
        side = np.array([np.sin(angle), -np.cos(angle)])  # to its left
        heads.append((tuple(np.round(np.array(door) + side * 4.2, 1).tolist()), door, size))
        left = [] if size > 1 else [d for d in left if d != door]
    for door in left:  # nobody there: the bridge waits, a little further back
        a, b = np.array(path[-1]), np.array(door)
        reach = 1 if fits(LineString([a, b]).buffer(2)) else 0.55
        end = a + (b - a) * reach
        joint = end - (b - a) / np.hypot(*(b - a)) * 4
        heads.append((tuple(np.round(joint, 1).tolist()), tuple(np.round(end, 1).tolist()), 0))
    found.append((path, heads))

# places away from the terminals
remote = []
for line in leads:
    p, q = line.coords[0], line.coords[-1]
    if lanes.distance(Point(q)) < lanes.distance(Point(p)):
        p, q = q, p
    back = line.coords[-2] if q == line.coords[-1] else line.coords[1]
    remote.append((*q, float(np.arctan2(q[1] - back[1], q[0] - back[0]))))
for x, z in nodes:
    near = sorted((np.hypot(x - a, z - b), a, b) for a, b in nodes if (a, b) != (x, z))[:1]
    if near and 25 < near[0][0] < 75 and not any(np.hypot(x - a, z - b) < 6 for a, b, _ in remote):
        along = np.arctan2(near[0][2] - z, near[0][1] - x) + np.pi / 2
        ends = [(lanes.distance(Point(x + np.cos(a) * 40, z + np.sin(a) * 40)), a) for a in (along, along + np.pi)]
        remote.append((x, z, float(max(ends)[1])))
for x, z, angle in remote:
    middle = x - np.cos(angle) * WHEEL, z - np.sin(angle) * WHEEL
    shape = plane(*middle, angle, 1)
    if walls.distance(shape) > 14 and lanes.distance(Point(middle)) > 12 and rng.random() < 0.62 and fits(shape):
        taken.append(shape)
        planes.append((round(middle[0], 1), round(middle[1], 1), round(angle % (2 * np.pi), 3), 1))

number = lambda v: f'{v:g}'  # noqa: E731
point = lambda p: '[' + ', '.join(number(v) for v in p) + ']'  # noqa: E731
row = lambda points: '[' + ', '.join(point(p) for p in points) + ']'  # noqa: E731
text = ['/* Written by tools/build_terminals.py from OpenStreetMap. Metres of the map: x east, z south */']
text += ['export const OUTLINES = {', *(f'  {name}: {row(points)},' for name, points in outlines.items()), '};']
text += ['/** The fixed way from the wall, then for every plane there: joint, door and size of the plane (0: nobody) */', 'export const GATES = [']
text += ['  { path: %s, heads: [%s] },' % (row(path), ', '.join(f'[{point(a)}, {point(b)}, {number(size)}]' for a, b, size in heads)) for path, heads in found]
text += ['];', '/** [x, z, angle, size] */', 'export const PLANES = [', *(f'  {point(p)},' for p in planes), '].map(([x, z, angle, size]) => ({ x, z, angle, size }));']
folder = city.folder / 'airport'
folder.mkdir(exist_ok=True)
(folder / 'map.js').write_text('\n'.join(text) + '\n', encoding='utf-8')

path = city.data / 'airport.json'
airport = json.loads(path.read_text(encoding='utf-8'))
pairs = lambda numbers: list(zip(numbers[::2], numbers[1::2], strict=True))  # noqa: E731
airport['halls'] = [hall for hall in airport['halls'] if not Polygon(pairs(hall[1:])).buffer(0).buffer(-1).intersects(walls)]
airport['stands'] = []  # these were guesses


def without_holes(shape):
    """The painted ground is drawn from outlines only: an area with a hole is cut in two through it"""
    if not shape.interiors:
        return [shape]
    middle, (west, north, east, south) = Polygon(shape.interiors[0]).centroid, shape.bounds
    halves = shapely.box(west, north, middle.x, south), shapely.box(middle.x, north, east, south)
    return [q for half in halves for p in shapely.get_parts(shape.intersection(half)) if p.geom_type == 'Polygon' for q in without_holes(p)]


aprons = shapely.union_all([Polygon(pairs(p)).buffer(0) for p in airport['aprons']])
if reach := OWN.get('paved'):
    close = walls.buffer(reach)
    lines = shapely.union_all([line.buffer(26) for line in leads if line.intersects(close)]).union(lanes.buffer(16).intersection(close))
    lawns = shapely.union_all([Polygon(line_of(way)).buffer(0) for way in ways if way['tags'].get('landuse') == 'grass' and len(way.get('geometry', [])) > 3])
    aprons = aprons.union(shapely.union_all([walls.buffer(60), lines, fixed, *(shape.buffer(10) for shape in taken)]).buffer(45).buffer(-45).difference(lawns))
aprons = aprons.difference(shapely.union_all([Polygon(p) for p in OWN.get('landside', [])]))
aprons = [s for s in shapely.get_parts(aprons.simplify(0.8)) if s.geom_type == 'Polygon' and s.area > 900]
airport['aprons'] = [[round(v, 1) for p in q.exterior.coords[:-1] for v in p] for s in aprons for q in without_holes(s)]
if 'areas' in OWN:
    airport['areas'] = [{'kind': kind, 'points': points} for kind, points in OWN['areas']]
# on the slabs only the yellow line of a lane is painted
slabs = shapely.union_all(aprons).buffer(3)
airport['taxiways'] = [[3 if w < 20 and slabs.contains(LineString(pairs(p))) else w, *p] for w, *p in airport['taxiways']]
airport['models'] = [[round(v, 1) for p in shape.buffer(5).simplify(2).exterior.coords[:-1] for v in p] for shape in shapely.get_parts(walls)]
path.write_text(json.dumps(airport, separators=(',', ':')))
print(city.id, len(found), 'gates,', len(planes), 'planes,', len(airport['halls']), 'other halls')
