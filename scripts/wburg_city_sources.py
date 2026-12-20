"""Supplemental survey inputs used by the Williamsburg compiler only."""
from concurrent.futures import ThreadPoolExecutor
import json
import zlib

import numpy as np

import fetch
from geo import Polygon, bounds, cache, data, load, out, project
from wburg_survey import scratch, survey


def unpack(name):
    return json.loads(zlib.decompress((out / (name + '.bin')).read_bytes()))


def supplementary(layer):
    for f in load(scratch / (layer + '.json'))['features']:
        if f['geometry']:
            yield project(f['geometry']), f['properties']


def polygon(rings):
    return Polygon(np.array(rings[0]).reshape(-1, 2),
                   [np.array(r).reshape(-1, 2) for r in rings[1:]])


core = polygon(load(data / 'williamsburg.json')['core'])
context = core.buffer(300)
if not survey.contains(context):
    raise ValueError('Survey no longer covers the full Williamsburg context')

# Map the local LiDAR window into city.to_segments' original 0.5 m frame.
shift_x, shift_z = -2432, 1792


def returns():
    import lidar
    if not (cache / 'laz-index.zip').exists():
        lidar.cache = scratch
    tiles = lidar.tiles(context)
    # Names are enough to detect a boundary revision requiring new LAS tiles.
    index = scratch / 'returns.json'
    names = [t.record[0] for t in tiles]
    if index.exists() and names == load(index) and (scratch / 'returns.npy').exists():
        return
    lidar.folder = scratch / 'cloud'
    lidar.folder.mkdir(exist_ok=True)
    surface = np.full((8192, 6144), -10, dtype='f')

    def source(t):
        old = cache / 'lidar' / t.record[0]
        return old if old.exists() else lidar.cloud(t)

    with ThreadPoolExecutor(2) as pool:
        for path in pool.map(source, tiles):
            lidar.rasterize(path, surface, -2304 - shift_x, -2304 - shift_z)
    np.save(scratch / 'returns.npy', surface)
    index.write_text(json.dumps(names))


def supplements():
    fetch.cache = scratch
    fetch.datasets.update(ramps='ufzp-rrqu', bikes='mzxg-pwib')
    for layer in ('ramps', 'bikes'):
        fetch.get(layer, survey)
    # Base lots at 79 S 2nd, 107 S 3rd, 88 N 1st, 66 S 6th, 184 Bedford.
    fetch.get('parcels', survey, 'infill-',
              "bbl in ('3024040043','3024170037','3023790009','3024700011','3023270023')")
    w, s, e, n = bounds(survey)
    cond = (f"latitude between '{s}' and '{n}' and longitude between '{e}' and '{w}' "
            "AND job_type IN ('New Building','Full Demolition') ")
    select = ('bin,bbl,job_filing_number,house_no,street_name,filing_status,job_type,'
              'proposed_no_of_stories,proposed_height,filing_date,first_permit_date,'
              'signoff_date,latitude,longitude')
    rows = fetch.retrieve(fetch.soda + '/resource/w9ak-ipjd.json', scratch / 'jobs.json',
                          {'$select': select, '$where': cond, '$limit': 50000,
                           '$order': 'filing_date DESC'})
    if not 0 < len(rows) < 50000:
        raise ValueError('Unexpected count of building filings')
    print('DOB NOW jobs', len(rows), flush=True)


if __name__ == '__main__':
    scratch.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(2) as pool:
        jobs = [pool.submit(f) for f in (supplements, returns)]
        for job in jobs:
            job.result()
