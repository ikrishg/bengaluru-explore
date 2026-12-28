"""A district of offices with real outlines -> cities/CITY/offices.json: [name, metres, x, z, angle, [x, z, x, z, …] around that, turned to its angle]

  python tools/build_offices.py CITY WORK

"offices" in cities/CITY/build.json: "area" is [south, west, north, east], "least" the square metres from which on a building counts,
"names" those the map does not know: { name: [lat, lon] }, "heights" in metres by name, "not" names to leave out.
src/engine/city/offices.js draws them.
"""

import math
import sys
from pathlib import Path

import numpy as np
import pyarrow.compute as pc
import pyarrow.dataset as ds
import shapely

from city import read_city
from common import read_json, write_json

city, work = read_city(sys.argv[1]), Path(sys.argv[2])
wanted = read_json(city.folder / 'build.json')['offices']
south, west, north, east = wanted['area']
box = lambda key: pc.field('bbox', key)
inside = (box('xmin') > west) & (box('xmax') < east) & (box('ymin') > south) & (box('ymax') < north)
table = ds.dataset(work / 'ov/building.parquet').to_table(columns=['names', 'geometry'], filter=inside)
to_metres = lambda c: np.column_stack(city.to_metres(c[:, 1], c[:, 0]))
extra = {name: shapely.points(city.to_metres(*place)) for name, place in wanted.get('names', {}).items()}

shapes = [(shapely.transform(shapely.from_wkb(g.as_py()), to_metres), (n.as_py() or {}).get('primary') or '') for g, n in zip(table['geometry'], table['names'])]
rows, taken = [], []
for shape, name in sorted(shapes, key=lambda item: -item[0].area):
    name = next((other for other, place in extra.items() if shape.contains(place)), name)
    if shape.area < wanted['least'] or name in wanted.get('not', []) or any(shape.intersection(other).area > 0.2 * shape.area for other in taken):
        continue
    taken.append(shape)
    # turned so that its longer side runs along x
    corners = shapely.get_coordinates(shapely.oriented_envelope(shape))
    side = max(corners[1] - corners[0], corners[2] - corners[1], key=lambda v: math.hypot(*v))
    angle = (math.atan2(side[1], side[0]) + math.pi / 2) % math.pi - math.pi / 2
    x, z = shape.centroid.x, shape.centroid.y
    outline = shapely.get_coordinates(shapely.simplify(max(shapely.get_parts(shape), key=lambda part: part.area).exterior, 2))[:-1] - (x, z)
    turned = outline @ np.array([[math.cos(angle), -math.sin(angle)], [math.sin(angle), math.cos(angle)]])
    rows.append([name, wanted['heights'].get(name, 0), round(x), round(z), round(angle, 3), [round(v, 1) for v in turned.flatten().tolist()]])
write_json(city.folder / 'offices.json', rows)
print(len(rows), 'offices, named:', [row[0] for row in rows if row[0]])
