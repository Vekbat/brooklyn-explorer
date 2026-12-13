"""Preserve exact agency identifiers, source filters, dates and checksums.
Run with a complete acquisition cache. A row update is not a survey date.
"""
from fetch import *
from zoneinfo import ZoneInfo
from hashlib import sha256
from datetime import datetime as dt
local=ZoneInfo("America/New_York")
def day(epoch):return str(dt.fromtimestamp(epoch,local).date())
def digest(f):return sha256(f.read_bytes()).hexdigest()
units={
 'buildings':'footprint, ground and roof in US feet',
 'lots':'lot location, year, floors and floor area in ft²',
 'addresses':'point, house number, street, BIN',
 'trees':'point, DBH in inches, species and status',
 'streets':'centreline, segment ID, lanes, width in ft',
 'bikes':'segment and facility class',
 'ramps':'point, surface condition and width interpreted as inches',
 'elevation':'point elevation in ft',
 'parcels':'tax polygon and BBL',
 'subway':'entrance location, station name, route codes',
 'filings':'BIN and BBL, status, dates, heights in feet, floors',
 'permits':'BIN, permit category, issue date, status',
 'dob':'BIN, job type and CO issue date',
 'certificates':'BIN, CO type, issue date and status',
 'land':'borough land polygons','bk-nta':'2020 reporting polygons',
}
confidence={
 'buildings':'High for footprint, variable for vertical profile and activity',
 'lots':'High at lot scale, mixed for individual structures',
 'addresses':'High for registered address, mixed for public approach',
 'trees':'Medium for tree location, low for exact canopy and current condition',
 'streets':'High for road network, estimated lane placement and signals',
 'bikes':'Medium for status, side and paint position estimated',
 'ramps':'Historical only, variable for present-day condition',
 'subway':'Medium for historical stair location, orientation inferred',
 'parcels':'High for recorded lot line, estimated building setback',
 'filings':'High for filing, low as evidence of completed work',
 'permits':'High for permit, low as evidence of work on site',
 'dob':'High for document, limited for exterior condition',
 'certificates':'High for document, limited for exterior condition',
 'bk-nta':'High for statistical geography only',
}
extra={
 'land':('gthc-hcne','All five boroughs'),
 'subway':('i9wp-a4ja','System-wide, filtered to Brooklyn staircases in the coverage area'),
 'bk-nta':('9nt8-h7nd','Brooklyn, checked for alternate borders'),
 'filings':('w9ak-ipjd','Context bounding rectangle with 70 m margin. Three types of work in filings.py'),
 'certificates':('pkdm-hqz6','Context bounding rectangle with 50 m margin. See other.py'),
 'permits':('rbx6-tga4','Context bounding rectangle with 50 m margin. See other.py'),
 'dob':('bs8b-p36w','Context bounding rectangle with 50 m margin. See other.py'),
 'fulton-gkb8-hn5i':('gkb8-hn5i','NYC stops with main street beginning Fulton'),
 'fulton-t4f2-8md7':('t4f2-8md7','NYC shelters with on street beginning Fulton'),
}
def record(k):
 f=cache/(k+'.json')
 d=load(f)
 kind='buildings' if k.endswith('-buildings') else k
 base='https://data.ny.gov' if kind=='subway' else soda
 if kind in extra:
  id,selection=extra[kind]
  url=base+'/resource/'+id+('.json' if isinstance(d,list) else '.geojson')
  acquired=day(f.stat().st_mtime)
 else:
  id,selection,url,acquired=[d[i] for i in ('dataset','filter','url','retrieved')]
 md=retrieve(base+'/api/views/'+id+'.json',cache/(id+'.metadata.json'))
 n=len(d if isinstance(d,list) else d['features'])
 when={'ramps':'2017–19 GeoCyclorama fields','subway':'2024 inventory, individual visits unknown','bk-nta':'2020 statistical geography'}.get(kind,'unknown per feature, refer to record attributes')
 if kind in ('filings','permits','certificates','dob'):when='Administrative dates per record, no observed scene date'
 if kind.startswith('fulton-'):
  units[kind]='stop and location references'
  confidence[kind]='Medium for stop location, shelter style estimated'
 return dict(layer=k,source=md['name'],catalog=base+'/d/'+id,endpoint=url,selection=selection,
     rows=n,acquired=acquired,portalDataUpdate=day(md['rowsUpdatedAt']),observations=when,
     units=units.get(kind,'polygon or line, dimensions by projection'),confidence=confidence.get(kind,'High for published geometry, physical changes may postdate mapping'),
     terms=md.get('license',{}).get('name') or ('New York State Open Data and MTA terms' if kind=='subway' else 'NYC Open Data and NYC.gov terms'),
     sha256=digest(f))
if __name__=='__main__':
 names=[*datasets,'bikes','ramps','skyline-buildings','nearby-buildings','waterfront-buildings','midtown-buildings','island-buildings','liberty-buildings',*extra]
 entries=[record(k) for k in names]
 from harbor import surveys
 harbor=[]
 for item in surveys():
  name,crs,url=item.record[:3]
  f=cache/'lidar'/name
  harbor.append(dict(endpoint=url,crs=crs,vertical='NAVD88 m',observations=dt.strptime(name[:8],'%Y%m%d').date().isoformat()+' from filename',acquired=day(f.stat().st_mtime),sha256=digest(f)))
 props=[dict(name=k,url='https://mint.gg/free-3d-models/'+k,license='CC0',acquired=day((cache/'glbs'/(k+'.glb')).stat().st_mtime),
  sha256=digest(cache/'glbs'/(k+'.glb'))) for group in load(data/'props.json').values() for k in group]
 m=dict(coordinates='WGS84 longitude and latitude in degrees. Scene metres in a translated East, Up, South frame. See SOURCES.md for non-tabular sources, licenses and transformations.',
  layers=entries,props=props,harbor=dict(source='USGS New Jersey post-Sandy LiDAR via NOAA, dataset 4921',
    catalog='https://www.fisheries.noaa.gov/inport/item/49867/full-list',coverage='Jersey City waterfront, distant silhouettes only',
    terms='Unrestricted access. See NOAA metadata for use constraints.',confidence='Historical outline only',tiles=harbor))
 (root/'docs/manifest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
 print('Recorded',len(entries),'public extracts and',len(props),'prop sources')

