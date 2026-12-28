"""A 3D city from open map data, with one command. It needs only Python 3.11 or newer; what else it uses goes into work/venv.

  python3 tools/make_city.py Pune
  python3 tools/make_city.py Copenhagen --km 6
  python3 tools/make_city.py Pune --km 8 --like bangalore --at 18.5204,73.8567

Then: npm run dev, and open ?city=pune. The first time takes 5 to 30 minutes, much of it for downloads into work/pune (0.2 to 1 GB).
Run it again after changing cities/pune/build.json: what is downloaded stays.
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOOLS, WORK = ROOT / 'tools', ROOT / 'work'
VENV = WORK / 'venv'
LOOKS = ['bangalore']
DOWNLOADS = ['get_metro', 'get_maps', 'get_heights', 'get_satellite']
# the order matters: each one uses what those before it wrote
STEPS = ['build_metro', 'build_city', 'build_shapes', 'build_surroundings', 'build_towers']


def use_own_python():
    """Goes on in an environment of its own that has everything in requirements.txt"""
    python = VENV / ('Scripts/python.exe' if os.name == 'nt' else 'bin/python')
    needed = (TOOLS / 'requirements.txt').read_text(encoding='utf-8')
    done = VENV / 'installed.txt'
    if Path(sys.prefix).resolve() == VENV.resolve():
        return
    if not done.exists() or done.read_text(encoding='utf-8') != needed:
        print('Setting up Python in work/venv ...', flush=True)
        subprocess.run([sys.executable, '-m', 'venv', VENV], check=True)
        subprocess.run([python, '-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', '-r', TOOLS / 'requirements.txt'], check=True)
        done.write_text(needed, encoding='utf-8')
    raise SystemExit(subprocess.run([python, *sys.argv]).returncode)


def run(script, *words):
    start = time.time()
    print(f'\n{script}', flush=True)
    result = subprocess.run([sys.executable, TOOLS / f'{script}.py', *map(str, words)], cwd=ROOT)
    if result.returncode:
        raise SystemExit(f'{script} stopped. Nothing is lost: fix the reason above and run the same command again.')
    print(f'  {time.time() - start:.0f} s', flush=True)


def read_wishes():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('name', help='the English name of the city')
    parser.add_argument('--at', metavar='LAT,LON', help='the middle, if the name is not found or not unique')
    parser.add_argument('--km', type=int, help='how far to each side; without it, as far as the metro goes, or 6 where there is none')
    parser.add_argument('--like', choices=LOOKS, help='whose colours of houses and ground a new city starts with; without it, dry ones in South Asia and green ones elsewhere')
    return parser.parse_args()


def main():
    wishes = read_wishes()
    id = re.sub('[^a-z0-9]+', '-', wishes.name.lower()).strip('-')
    if id == 'bangalore':
        raise SystemExit('Bangalore has a real timetable and is made step by step: see tools/README.md')
    folder, work, data = ROOT / 'cities' / id, WORK / id, ROOT / 'public/data' / id
    is_new = not (folder / 'index.js').exists()
    if is_new:
        import new_city

        if not (folder / 'city.json').exists():
            place = [float(value) for value in wishes.at.split(',')] if wishes.at else None
            new_city.write_measures(folder, work, wishes.name.strip(), place, wishes.km)
    for script in DOWNLOADS:
        if script != 'get_heights' or not (work / 'heights.npz').exists():
            if script != 'get_satellite' or not (work / 'sat.png').exists() or not (data / 'land.webp').exists():
                run(script, id, work)
    if is_new and not (folder / 'build.json').exists():
        new_city.write_build(id, work)
    (data / 'city').mkdir(parents=True, exist_ok=True)
    for script in STEPS:
        run(script, id, work)
    if 'offices' in json.loads((folder / 'build.json').read_text(encoding='utf-8')):
        run('build_offices', id, work)
    run('build_street', id, work / 'ov/infrastructure.parquet')
    if is_new:
        run('build_airport', id, work / 'ov/infrastructure.parquet', work / 'ov/building.parquet')
        shutil.copyfile(ROOT / 'public/data/bangalore/train.bin', data / 'train.bin')
        new_city.write_code(id, wishes.like, has_airport(data))
    print(f'\nReady. Start the site with "npm run dev" and open http://127.0.0.1:5190/?city={id}')


def has_airport(data):
    import json

    return bool(json.loads((data / 'airport.json').read_text(encoding='utf-8'))['runways'])


if __name__ == '__main__':
    use_own_python()
    main()
