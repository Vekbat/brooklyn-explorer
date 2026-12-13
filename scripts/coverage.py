"""Check exact shared boundaries, nearby DCP composites and ground tiles.
Adapted neighborhood data and measures are shared under CC BY-SA 4.0. See data/BOUNDARIES.md.
"""
from geo import *
from fetch import retrieve,soda
from pyproj import Transformer
from terrain import sections
source='https://raw.githubusercontent.com/chriswhong/nyc-neighborhood-boundaries/a14c924b16ce659d034ab15a8f45229b05a1f1f5/dist/nyc-neighborhood-boundaries.geojson'
def main():
 raw=retrieve(source,cache/'all-neighborhoods.json')
 nta=retrieve(soda+'/resource/9nt8-h7nd.geojson',cache/'bk-nta.json',{'$where':"boroname='Brooklyn'",'$limit':1000})
 local=Transformer.from_crs('EPSG:4326','EPSG:32618',always_xy=True).transform
 def metric(f):return transform(local,shape(f['geometry']))
 mapped={f['properties']['name']:metric(f) for f in raw['features'] if f['properties']['borough']=='brooklyn' and f['properties']['kind']=='neighborhood'}
 saved={f['properties']['name']:metric(f) for f in load(data/'neighborhoods.geojson')['features']}
 union=shapely.union_all([g for k,g in saved.items() if k in mapped])
 center=mapped['Downtown Brooklyn']
 matches={}
 nearby={}
 for label,g in mapped.items():
  if label=='Downtown Brooklyn':continue
  common=g.boundary.intersection(center.boundary).length
  if common>.1:matches[label]=round(common,2)
  elif center.distance(g)<1100:nearby[label]=round(center.distance(g),2)
  if label in saved:assert g.equals(saved[label])
 expected={'Brooklyn Heights','Boerum Hill','DUMBO','Fort Greene'}
 assert set(matches)==expected,('Review shared segments',matches)
 dcp={}
 for feature in nta['features']:
  p=feature['properties']
  g=metric(feature)
  if g.distance(center)<350:
   dcp[p['ntaname']]={'overlapM2':round(g.intersection(center).area,2),'distanceM':round(g.distance(center),2)}
 a=metric(load(data/'context.geojson')['features'][0])
 tiles=sections()
 ground=shapely.union_all([box(i*256-128,j*256-128,i*256+128,j*256+128) for i,j in tiles])
 playable=box(-3100,-3000,1750,1650)
 assert ground.covers(extent) and playable.covers(extent)
 byDistrict={name:round(g.area/1e6,5) for name,g in saved.items() if name in mapped}
 dif=union.buffer(300).symmetric_difference(a).area
 assert dif<.25,dif
 results={'source':source,'attribution':'NYC Neighborhood Boundaries contributors, derived from Zillow. Adapted under CC BY-SA 4.0. See data/BOUNDARIES.md.','neighborhoodsChecked':len(mapped),'sharedM':matches,'nearbyM':nearby,'individualKm2':byDistrict,'unionKm2':round(union.area/1e6,5),'contextKm2':round(a.area/1e6,5),'bufferSymmetricDifferenceM2':round(dif,5),'dcpCrossCheck':dcp,'tileCount':len(tiles),'uncoveredContextM2':extent.difference(ground).area,'uncoveredMappedM2':core.difference(ground).area,'outsideControllerBoundsM2':extent.difference(playable).area}
 write(root/'docs/area-check.json',results)
 print(json.dumps(results,indent=2))
if __name__=='__main__':main()
