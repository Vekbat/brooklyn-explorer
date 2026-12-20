"""Collect the part of Clinton Hill beyond the two existing street surveys."""
from concurrent.futures import ThreadPoolExecutor

import fetch
from geo import box, cache

survey = box(1450, -410, 2560, 1720)
target = cache / 'east'
layers = ('roads', 'walks', 'streets', 'median', 'parking', 'plazas', 'parks',
          'buildings', 'lots', 'trees', 'addresses', 'ramps', 'bikes')

if __name__ == '__main__':
    fetch.datasets.update(ramps='ufzp-rrqu', bikes='mzxg-pwib')
    target.mkdir(exist_ok=True)
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(lambda layer: fetch.get(layer, survey, 'east/'), layers))
