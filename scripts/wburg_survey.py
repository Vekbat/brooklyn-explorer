"""Read NYC Open Data into a Williamsburg-only cache. See docs/wburg-survey.md."""
from concurrent.futures import ThreadPoolExecutor, as_completed
import sys

import fetch
from geo import box, cache, root

# Fixed survey envelope in game metres. Include building overhangs and the
# extra 300 m of visual context, even before the walk boundary is rebuilt.
survey = box(380, -3980, 2800, -80)
layers = ('roads', 'walks', 'streets', 'median', 'parking', 'plazas',
          'parks', 'buildings', 'lots', 'trees', 'addresses')
scratch = root / 'tmp/wburg-survey'
target = cache / 'wburg'


def download(layer):
    path = target / (layer + '.json')
    if path.exists():
        return
    fetch.get(layer, survey)
    (scratch / path.name).replace(path)


def main(requested):
    if not set(requested).issubset(layers):
        raise SystemExit('Available layers: ' + ', '.join(layers))
    target.mkdir(parents=True, exist_ok=True)
    scratch.mkdir(parents=True, exist_ok=True)
    # Keep new metadata and resumable pages separate from original extracts.
    fetch.cache = scratch
    errors = []
    with ThreadPoolExecutor(3) as pool:
        jobs = {pool.submit(download, k): k for k in requested or layers}
        for job in as_completed(jobs):
            try:
                job.result()
            except Exception as e:
                errors.append(jobs[job])
                print(jobs[job], e, flush=True)
    if errors:
        raise SystemExit('Failed downloads: ' + ', '.join(errors))


if __name__ == '__main__':
    main(sys.argv[1:])
