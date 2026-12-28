"""Buildings, streets, water, parks, places and names of a city -> WORK/ov/*.parquet, from Overture Maps

  python tools/get_maps.py CITY WORK

A file that is there already is not fetched again: delete it for newer data.
"""

import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from city import read_city

KINDS = ['building', 'segment', 'water', 'land_use', 'land', 'infrastructure', 'place', 'division']
ATTEMPTS = 3


def box_around(city, west, north, east, south):
    (top, left), (bottom, right) = city.to_degrees(west, north), city.to_degrees(east, south)
    return ','.join(f'{value:.4f}' for value in (left, bottom, right, top))


def fetch(kind, box, path):
    if path.exists():
        return
    part = path.with_suffix('.part')
    command = [Path(sys.executable).with_name('overturemaps'), 'download', f'--bbox={box}', '-f', 'geoparquet', f'--type={kind}', '-o', part]
    for _ in range(ATTEMPTS):
        result = subprocess.run(command, capture_output=True, text=True)
        if not result.returncode and part.exists():
            part.rename(path)
            print(f'  {path.name} {path.stat().st_size / 1e6:.0f} MB', flush=True)
            return
    sys.exit(f'{path.name} could not be fetched: {result.stderr[-400:]}')


def main():
    city, work = read_city(sys.argv[1]), Path(sys.argv[2])
    folder = work / 'ov'
    folder.mkdir(parents=True, exist_ok=True)
    near = box_around(city, city.west, city.north, city.east, city.south)
    x, z, size = city.pictures['land']
    jobs = [(kind, near, folder / f'{kind}.parquet') for kind in KINDS]
    jobs.append(('water', box_around(city, x, z, x + size, z + size), folder / 'wide_water.parquet'))
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(lambda job: fetch(*job), jobs))


if __name__ == '__main__':
    main()
