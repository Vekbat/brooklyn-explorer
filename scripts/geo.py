"""World coordinates are metres east, up, south relative to a Brooklyn control point.
NAD83 Long Island US survey feet on input, WGS84 on interchange, NAVD88 heights.
"""
from pathlib import Path
import json, math, sys
import pyproj, shapely
from shapely.ops import transform
from shapely.geometry import shape, mapping, Polygon, box, Point, LineString, MultiPolygon
from shapely import STRtree
import numpy as np
root=Path(__file__).resolve().parents[1]
cache=root/'cache'
out=root/'public/world'
data=root/'data'
for d in (cache,out):d.mkdir(exist_ok=True,parents=True)
ft=1200/3937
center=-73.983,40.691
crs=pyproj.Transformer.from_crs(4326,2263,always_xy=True)
inv=pyproj.Transformer.from_crs(2263,4326,always_xy=True)
x0,y0=crs.transform(*center)
def xz(lon,lat,*args):
 x,y=crs.transform(lon,lat)
 return (x-x0)*ft,(y0-y)*ft
def ll(x,z,*args):
 return inv.transform(x0+x/ft,y0-z/ft)
def load(f):return json.loads(Path(f).read_bytes())
def write(f,obj):Path(f).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'),allow_nan=False))
def project(geo):
 return transform(xz,shape(geo))
def polygons(poly):
 if poly.is_empty:return
 if poly.geom_type=='Polygon':yield poly
 elif hasattr(poly,'geoms'):
  for g in poly.geoms:yield from polygons(g)
districts={f['properties']['name']:project(f['geometry']) for f in load(data/'neighborhoods.geojson')['features']}
extent=project(load(data/'context.geojson')['features'][0]['geometry'])
core=shapely.union_all(list(districts.values())[:7])
study=box(-270,-270,270,270)
def bounds(g):return transform(ll,g).bounds
def features(key):
 for f in load(cache/(key+'.json'))['features']:
  if f['geometry']:
   g=project(f['geometry'])
   if not g.is_valid:g=shapely.make_valid(g)
   if not g.is_empty:yield g,f['properties']

def enclosing_rectangle(g):
 # Some axis-aligned input edges give GEOS a degenerate candidate while
 # enumerating hulls. Validate the returned rectangle before using it.
 with np.errstate(invalid='ignore',divide='ignore'):
  rect=g.minimum_rotated_rectangle
 if rect.is_empty or not rect.is_valid or not np.isfinite(rect.bounds).all() or rect.area<g.area-1.e-5:
  return g.envelope
 return rect
