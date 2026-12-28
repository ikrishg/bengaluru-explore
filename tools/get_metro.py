"""What only OpenStreetMap has: metro lines, stations and exits -> WORK/osm/metro.json, the border of the city -> border.json, famous places -> famous.json

  python tools/get_metro.py CITY WORK

One question at a time, through the public Overpass servers. Please do not run it more often than needed: they are free for everybody.
"""

import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from city import read_city
from common import read_json

SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
WAIT = 12  # seconds after a server was busy
RAILS = '^(subway|monorail|light_rail)$'


def ask(question, seconds=120):
    """The elements that fit"""
    body = urllib.parse.urlencode({'data': f'[out:json][timeout:{seconds}];{question}'}).encode()
    trouble = None
    for attempt in range(6):
        request = urllib.request.Request(SERVERS[attempt % len(SERVERS)], body, {'User-Agent': 'city-3d-builder/0.1'})
        try:
            with urllib.request.urlopen(request, timeout=seconds + 20) as answer:
                found = json.load(answer)
            if found['elements'] or 'remark' not in found:
                time.sleep(2)
                return found['elements']
            trouble = found['remark']
        except (OSError, ValueError, urllib.error.HTTPError) as error:
            trouble = error
        time.sleep(WAIT)
    sys.exit(f'OpenStreetMap does not answer: {trouble}. Try again in some minutes.')


def keep(path, question):
    """Asks once, and keeps the answer"""
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps({'elements': ask(question)}, ensure_ascii=False), encoding='utf-8')
    return read_json(path)['elements']


def metro_in(box, path):
    return keep(
        path,
        f'relation["route"~"{RAILS}"]({box})->.lines;.lines out body geom;node(r.lines);out;'
        f'way["railway"~"^(subway|monorail|light_rail|construction)$"]({box});out tags geom;'
        f'nwr["railway"~"^(station|halt|subway_entrance)$"]({box});out tags center;',
    )


def border_of(city, path):
    ids = read_json(city.folder / 'build.json').get('border') if (city.folder / 'build.json').exists() else None
    if ids:
        return keep(path, f'rel(id:{",".join(map(str, ids))});out geom;')
    if path.exists():
        return read_json(path)['elements']
    around = ask(f'is_in({city.lat},{city.lon})->.a;rel(pivot.a)["boundary"="administrative"]["admin_level"~"^[5-8]$"];out ids bb;')

    def share(area):  # how much of the city it covers, and how little else
        box = area['bounds']
        (left, bottom), (right, top) = (city.to_metres(box[f'{end}lat'], box[f'{end}lon']) for end in ('min', 'max'))
        width, height = min(right, city.east) - max(left, city.west), min(bottom, city.south) - max(top, city.north)
        both = max(0, width) * max(0, height)
        return both / ((right - left) * (bottom - top) + (city.east - city.west) * (city.south - city.north) - both)

    return keep(path, f'rel({max(around, key=share)["id"]});out geom;') if around else []


def main():
    city, work = read_city(sys.argv[1]), Path(sys.argv[2])
    (south, west), (north, east) = city.to_degrees(city.west, city.south), city.to_degrees(city.east, city.north)
    box = f'{south:.4f},{west:.4f},{north:.4f},{east:.4f}'
    metro_in(box, work / 'osm/metro.json')
    border_of(city, work / 'osm/border.json')
    keep(
        work / 'osm/famous.json',
        f'(nwr["wikidata"]["name"]["tourism"~"^(attraction|museum|zoo)$"]({box});nwr["wikidata"]["name"]["historic"]({box});'
        f'nwr["wikidata"]["name"]["amenity"="place_of_worship"]({box});nwr["wikidata"]["name"]["leisure"="stadium"]({box}););out tags bb;',
    )


if __name__ == '__main__':
    main()
