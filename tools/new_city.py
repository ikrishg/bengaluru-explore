"""Sets up the folder of a city that is not there yet: cities/NAME/. make_city.py calls it; afterwards the files are yours to change."""

import collections
import json
import math
import re

import shapely
import tzfpy

from city import read_city
from common import distance, is_latin, only_letters, read_json, write_json
from get_metro import ask, metro_in

SEARCH = 0.32  # degrees around the middle, for metro lines
MARGIN = 2600  # metres around the outermost stations
LEAST, MOST = 8000, 22000  # metres from the middle to each side
SOUTH_ASIA = ('IN', 'PK', 'BD', 'LK', 'NP')  # as in src/core/south-asia.js
WITHOUT_METRO = 6  # km from the middle to each side
# where traffic keeps to the left
LEFT = set(
    'AG AI AU BB BD BM BN BS BT BW CC CK CX CY DM FJ FK GB GD GG GY HK ID IE IM IN JE JM JP KE KI KN KY LC LK LS MO MS MT MU MV MW MY MZ '
    'NA NF NP NR NU NZ PG PK PN SB SC SG SH SR SZ TC TH TK TL TO TT TV TZ UG VC VG VI WS ZA ZM ZW'.split()
)
COLOURS = {
    'red': '#d8312b', 'blue': '#1f6fd1', 'green': '#2c9a4b', 'yellow': '#f0c000', 'orange': '#ee7a22', 'purple': '#7a3f98', 'violet': '#6a4fb3', 'pink': '#e85a9b',
    'aqua': '#1fa9b5', 'magenta': '#c2307f', 'grey': '#83898f', 'gray': '#83898f', 'brown': '#8a5a35', 'black': '#3a3d42',
}  # fmt: skip
SPARE = ['#1f6fd1', '#d8312b', '#2c9a4b', '#ee7a22', '#7a3f98', '#1fa9b5', '#c2307f', '#8a5a35']
KINDS = {'museum': 'Museum', 'stadium': 'Stadium'}


def write_neatly(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


# where it is


def middle_of(name):
    """The largest place with this English name"""
    name = re.sub(r'["\\]', '', name)
    found = ask(f'(node["place"~"^(city|town)$"]["name:en"="{name}"];node["place"~"^(city|town)$"]["name"="{name}"];);out;')
    if not found:
        raise SystemExit(f'OpenStreetMap has no city called {name}. Try --at LATITUDE,LONGITUDE')

    def people(node):
        digits = re.sub(r'\D', '', node['tags'].get('population', ''))
        return int(digits or 0)

    best = max(found, key=people)
    return best['lat'], best['lon']


def country_at(lat, lon):
    """Its two letters, such as JP"""
    found = ask(f'is_in({lat},{lon})->.a;area.a["admin_level"="2"]["ISO3166-1"];out tags;')
    return found[0]['tags']['ISO3166-1'] if found else ''


def metres_in_a_degree(lat):
    angle = math.radians(lat)
    along = 111412.84 * math.cos(angle) - 93.5 * math.cos(3 * angle) + 0.118 * math.cos(5 * angle)
    return round(along), round(111132.954 - 559.822 * math.cos(2 * angle) + 1.175 * math.cos(4 * angle))


def write_measures(folder, work, name, place, km):
    lat, lon = place or middle_of(name)
    per_lon, per_lat = metres_in_a_degree(lat)
    elements = metro_in(f'{lat - SEARCH:.4f},{lon - SEARCH:.4f},{lat + SEARCH:.4f},{lon + SEARCH:.4f}', work / 'osm/metro.json')
    stops = [
        ((member['lon'] - lon) * per_lon, (lat - member['lat']) * per_lat)
        for relation in routes_of(elements)
        for member in relation['members']
        if member['role'].startswith('stop') and 'lat' in member
    ]
    if not stops:
        print(f'{name} has no metro on the map: the city is made without one')
    half = (km or (0 if stops else WITHOUT_METRO)) * 1000
    stops = stops or [(0, 0)]
    west, east = (round(limit(side * max(side * x for x, _ in stops), side, half) / 1000) for side in (-1, 1))
    north, south = (round(limit(side * max(side * z for _, z in stops), side, half) / 1000) for side in (-1, 1))
    west, north = west - west % 2, north - north % 2  # the data comes in blocks of 2 km
    wide, high = (value + value % 2 for value in (east - west, south - north))
    middle = [(west + wide / 2) * 1000, (north + high / 2) * 1000]
    near, far = max(wide, high) * 1000 + 3000, 90000
    country = country_at(lat, lon)
    write_neatly(
        folder / 'city.json',
        {
            'name': {'en': name},
            'lat': round(lat, 4),
            'lon': round(lon, 4),
            'metresPerLon': metres_in_a_degree(round(lat, 4))[0],
            'metresPerLat': per_lat,
            'country': country,
            'timeZone': tzfpy.get_tz(lon, lat),
            'drivesOnRight': country not in LEFT,
            'squares': [west, north, wide, high],
            'pictures': {key: [round(middle[0] - side / 2), round(middle[1] - side / 2), side] for key, side in (('soil', near), ('land', far))},
        },
    )
    print(f'{name}: {wide} by {high} km around {lat:.4f}, {lon:.4f}')


def limit(metres, side, half):
    if half:
        return side * half
    return side * min(MOST, max(LEAST, side * metres + MARGIN))


# its lines


def routes_of(elements):
    """The lines in service"""
    for element in elements:
        tags = element.get('tags', {})
        if element['type'] == 'relation' and tags.get('route') in ('subway', 'light_rail', 'monorail') and not {'state', 'construction', 'proposed'} & set(tags):
            if sum(member['role'].startswith('stop') for member in element['members']) > 1:
                yield element


def line_name(tags, number):
    name = tags.get('name:en') or tags.get('name') or tags.get('ref') or f'Line {number}'
    name = re.split(r'\s*(?:[(:\[]|→|=>|->|–>| - | – )', name)[0]
    short = re.sub(r'\b(metro|line)\b', '', name, flags=re.IGNORECASE).strip()
    return (short if short and not short.isdigit() else name.strip() or f'Line {number}')[:22]


def find_lines(city, elements):
    """{ key: line } for build.json: both directions of a line are one, and a branch is a line of its own"""
    names, groups = collections.Counter(), collections.defaultdict(list)
    for number, relation in enumerate(routes_of(elements), 1):
        stops = [city.to_metres(member['lat'], member['lon']) for member in relation['members'] if member['role'].startswith('stop') and 'lat' in member]
        stops = stops[city.longest_part(stops)]  # a line may go on beyond the city
        if len(stops) > 2:
            groups[line_name(relation['tags'], number)].append((relation, stops))
    lines, taken = {}, []
    for name, found in groups.items():
        covered = []
        for relation, stops in sorted(found, key=lambda pair: -len(pair[1])):
            if all(any(distance(stop, other) < 350 for other in covered) for stop in stops):
                continue  # the way back, or a train that turns earlier
            covered += stops
            back = [other['id'] for other, its in found if other is not relation and distance(its[0], stops[-1]) < 500 and distance(its[-1], stops[0]) < 500]
            names[name] += 1
            key = re.sub(r'[^A-Z0-9]', '', name.upper())[:10] or f'LINE{len(lines) + 1}'
            key += str(names[name]) if names[name] > 1 or key in lines else ''
            colour = relation['tags'].get('colour', '').lower()
            colour = COLOURS.get(colour) or next((c for word, c in COLOURS.items() if word in name.lower()), None) or colour
            if not re.fullmatch('#[0-9a-f]{6}', colour):
                colour = next((c for c in SPARE if c not in taken), SPARE[0])
            taken.append(colour)
            lines[key] = {
                'name': name if names[name] == 1 else f'{name} branch',
                'colour': colour,
                'relations': [[relation['id'], *back[:1]]],
                'first': '6:00',
                'last': '22:30',
                'every': [6, 10],
            }
    return lines


# what people look for


def famous_places(city, elements):
    """The best known first: those with names in the most languages"""
    rows = []
    for element in elements:
        tags, box = element['tags'], element.get('bounds')
        lat, lon = (element['lat'], element['lon']) if 'lat' in element else ((box['minlat'] + box['maxlat']) / 2, (box['minlon'] + box['maxlon']) / 2)
        name = tags.get('name:en') or tags['name']
        x, z = city.to_metres(lat, lon)
        if not is_latin(name) or len(name) > 40 or not city.contains(x, z):
            continue
        size = distance(*(city.to_metres(box[f'{end}lat'], box[f'{end}lon']) for end in ('min', 'max'))) if box else 60
        known = sum(key.startswith('name:') for key in tags) + 3 * ('wikipedia' in tags)
        kind = 'Temple' if tags.get('religion') == 'hindu' else KINDS.get(tags.get('tourism') or tags.get('leisure'), 'Sight')
        rows.append(dict(name=name, kind=kind, lat=round(lat, 5), lon=round(lon, 5), x=round(x), z=round(z), size=size, known=known))
    chosen = []
    for row in sorted(rows, key=lambda row: (-row['known'], row['name'])):
        if all(distance((row['x'], row['z']), (other['x'], other['z'])) > 250 and only_letters(row['name']) != only_letters(other['name']) for other in chosen):
            chosen.append(row)
    return chosen[:16]


def local_language(elements):
    count = collections.Counter(key[5:] for element in elements for key in element.get('tags', {}) if re.fullmatch('name:[a-z]{2}', key) and key not in ('name:en', 'name:hi'))
    return count.most_common(1)[0][0] if count else 'hi'


def write_build(id, work):
    """What the scripts need to know. The times and the fares are only examples"""
    city = read_city(id)
    metro, famous = (read_json(work / f'osm/{name}.json')['elements'] for name in ('metro', 'famous'))
    lines = find_lines(city, metro)
    if not lines and any(routes_of(metro)):
        print('No metro line lies in this part of the city as a whole, so it is made without one. A larger part has it: --km 15')
    places = famous_places(city, famous)
    write_neatly(
        city.folder / 'build.json',
        {
            'towersFrom': 90,
            'language': local_language(metro),
            'lines': lines,
            'fares': {'all': [[2, 10], [5, 20], [12, 30], [18, 40], [99, 50]]},
            'places': [[place['name'], place['kind'], place['lat'], place['lon'], ''] for place in places],
            'known': [],
            'names': [],
        },
    )
    write_neatly(
        city.folder / 'sights.json',
        [
            {
                'name': {'en': place['name']},
                'note': {'en': ''},
                **{'x': place['x'], 'z': place['z']},
                **{'d': round(min(700, 170 + place['size'] * 1.3)), 'p': 0.42, 'a': round(0.6 + 0.9 * i, 1)},
            }
            for i, place in enumerate(places[:10])
        ],
    )


# its code


def letters_for(names):
    """A letter for each line, two where the first is taken"""
    out = {}
    for key, name in names.items():
        letters = re.sub('[^A-Za-z0-9]', '', re.sub(r'^line\s*', '', name, flags=re.IGNORECASE)) or key
        options = [letters[0].upper(), *(letters[0].upper() + letter for letter in letters[1:].lower()), key[:2] + key[-1:]]
        out[key] = next(option for option in options if option not in out.values())
    return out


NO_METRO = {
    **dict.fromkeys(('lineNames', 'lineLetters', 'trackLetters', 'fronts'), {}),
    **dict.fromkeys(('quickPicks', 'wellKnown', 'popular', 'named', 'namedWhenLarge'), []),
    'sample': {'from': '', 'to': '', 'text': ''},
    'middle': {'x': 0, 'z': 0},
    'cardDiscount': {'busy': 0, 'quiet': 0},
    'openNote': '',
}


def metro_facts(city):
    """What the planner and the map need besides net.json"""
    net = read_json(city.data / 'net.json')
    stations, lines = net['st'], net['lines']
    if not stations:
        return NO_METRO
    count = collections.Counter(i for line in lines.values() for i in line['st'])
    changes = [i for i, times in count.items() if times > 1]
    ends = [line['st'][end] for line in lines.values() for end in (0, -1)]
    middle = [sorted(station[axis] for station in stations)[len(stations) // 2] for axis in (4, 5)]
    central = sorted(range(len(stations)), key=lambda i: distance(stations[i][4:6], middle))
    unique = lambda numbers: [stations[i][0] for i in dict.fromkeys(numbers)]  # noqa: E731
    best = unique([*changes, *ends, *central])
    # a sample trip between two known places that are far enough apart
    places = net['places']
    known = places[: len(read_json(city.folder / 'build.json')['places'])] if len(places) > 1 else []
    near = shapely.STRtree(shapely.points([station[4:6] for station in stations]))
    known = [p for p in known if len(near.query(shapely.points(p[2], p[3]), predicate='dwithin', distance=1800))] or places
    pairs = [(a, b) for i, a in enumerate(known[:8]) for b in known[i + 1 : 8]]
    apart = lambda pair: distance(pair[0][2:4], pair[1][2:4])  # noqa: E731
    start, goal = next((pair for pair in pairs if apart(pair) > 3500), max(pairs, key=apart, default=(known[0], known[-1])))
    return {
        'lineNames': {key: line['name'] for key, line in lines.items()},
        'lineLetters': letters_for({key: line['name'] for key, line in lines.items()}),
        'trackLetters': {},
        'fronts': {key: ['round', 0] for key in lines},
        'quickPicks': best[:3],
        'wellKnown': best[:8],
        'popular': best[:6],
        'sample': {'from': start[0], 'to': goal[0], 'text': f'{start[0]} to {goal[0]}, door to door'},
        'middle': dict(zip('xz', middle, strict=True)),
        'named': unique([*ends, *changes])[:9],
        'namedWhenLarge': best[:16],
        'cardDiscount': {'busy': 0, 'quiet': 0},
        'openNote': '{n} stations are open.',
    }


INDEX = '''import {{ plainCity }} from '../../src/plain/city.js';
import {{ LOOK }} from '{look}';
import measures from './city.json';
import metro from './metro.json';
import sights from './sights.json';

/** Made by tools/make_city.py. What can be added or replaced here: see cities/README.md */
export default plainCity({{ ...measures, look: LOOK, metro, sights, hasAirport: {has_airport} }});
'''
SCENE = '''import {{ plainScene }} from '../../src/plain/scene.js';
import towers from './towers.json';

/** What only the 3D view needs. Your own landmarks and vehicles go here: see cities/README.md */
export default plainScene({{ towers, boards: {boards} }});
'''


def write_code(id, like, has_airport):
    city = read_city(id)
    like = like or ('bangalore' if city.country in SOUTH_ASIA else None)
    look = f'../{like}/look.js' if like else '../../src/plain/look.js'
    facts = metro_facts(city)
    write_neatly(city.folder / 'metro.json', facts)
    stations = {station[0]: station[1] for station in read_json(city.data / 'net.json')['st']}
    names = [stations[key] for key in facts['popular']] or [place[0] for place in read_json(city.data / 'net.json')['places'] if place[1] == 'Area'][:6]
    boards = [name.upper()[:22] for name in names] or ['CITY CENTRE']
    (city.folder / 'index.js').write_text(INDEX.format(look=look, has_airport=str(has_airport).lower()), encoding='utf-8')
    (city.folder / 'scene.js').write_text(SCENE.format(boards=json.dumps(boards, ensure_ascii=False)), encoding='utf-8')


__all__ = ['write_build', 'write_code', 'write_json', 'write_measures']
