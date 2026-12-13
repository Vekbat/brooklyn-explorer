"""Measured parcel joins and an explicit journal of site changes. Reviewed 2026-12-13."""
from geo import *
from collections import Counter

edits=load(data/'changes.json')

def local_sites(records):
 # A partial DOB sign-off or a permit is insufficient to suppress the previous mass.
 jobs={j['job_filing_number']:j for j in load(cache/'jobs-all.json')}
 ids=set(k for v in edits.values() for k in v.get('lots',[]))
 lots={f['properties']['bbl']:project(f['geometry']) for f in load(cache/'parcels.json')['features'] if f['properties']['bbl'] in ids}
 assert ids==set(lots),'Missing tax parcels, verify merged lots before updating changes.json'
 buildings={str(p['bin']):g for g,p in records if p['bin'] in edits}
 for key,item in edits.items():
  if 'closed' in item:
   j=jobs[item['closed']]
   if not (j['bin']==key and j['job_type']=='Full Demolition' and j['filing_status']=='LOC Issued' and j['signoff_date'][:10]==item['date']<='2026-12-13'):
    raise ValueError(f'Check demolition sign-off for {key}')
   yield key,item,buildings[key],[[2.64,17,1,.06]]
  elif item.get('existing'):
   yield key,item,buildings[key],item['levels']
  else:
   if key in buildings:raise ValueError(f'GIS now has a footprint for {key}. Retire or revise the supplemental geometry first.')
   lot=shapely.union_all([lots[k] for k in item['lots']],grid_size=.02).buffer(.04).buffer(-.04).simplify(.075)
   yield key,item,lot,item['levels']

def add_parts(rows,records,stats,coverage,ground_at,geom):
 from shapely.geometry.polygon import orient
 sites=[]
 ground=[Polygon(np.asarray(r[7][0]).reshape(-1,2),[np.asarray(s).reshape(-1,2) for s in r[7][1:]]).buffer(0) for r in rows if r[9]]
 reserved=STRtree(ground)
 for key,item,lot,levels in local_sites(records):
  base=ground_at(*lot.representative_point().coords[0])
  name=item['name'];low=0
  for j,(top,style,n,plan) in enumerate(levels):
   if type(plan)==list:g=Polygon(plan)
   else:g=lot.buffer(-plan,join_style='mitre').simplify(.15)
   if g.geom_type!='Polygon' or not g.is_valid:raise ValueError(f'Invalid footprint of {name} {j}')
   assert g.area>10 and top>low
   if j==0:
    # Suppress small cadastral seams by retaining immutable adjacent footprints.
    overlap=sum(g.intersection(ground[i]).area for i in reserved.query(g))
    if overlap>min(16,g.area*.08):raise ValueError(f'Check overlap at {name}: {overlap:.1f} sq m')
    if overlap>.01:
     g=g.difference(shapely.union_all([ground[i].buffer(.015) for i in reserved.query(g)])).simplify(.02)
     g=max(polygons(g),key=lambda p:p.area)
    case=('cleared' if 'closed' in item else 'revised' if item.get('existing') else 'foundation' if style==17 else 'supplemental')
    stats[case]+=1
    zones=[zone for zone in coverage if districts[zone].intersects(g)]
    for zone in zones:coverage[zone][case]+=1
    sites.append({'bin':key,'address':name,'type':case,'districts':zones,'footprintM2':round(g.area,1),'heightM':levels[-1][0],'upperLevels':len(levels)-1,'position':[round(v,2) for v in g.centroid.coords[0]],'evidence':item['source']})
   else:
    if g.intersection(prior).area<.79*g.area:raise ValueError('Unstable tier '+name)
   prior=g
   rows.append([int(key),style,round(base+low,2),round(base+top,2),n,int(key)%65521,item.get('retail',0) if j==0 else 0,geom(orient(g,sign=1)),name.upper() if j==0 else '',int(j==0)])
   low=top
 write(root/'docs/site-changes.json',sites)

def ground_shells():
 for r in load(cache/'model.json'):
  if r[9] and str(r[0]) in edits:yield Polygon(np.asarray(r[7][0]).reshape(-1,2)).buffer(0)
