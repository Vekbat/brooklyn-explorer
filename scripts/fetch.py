"""Download only local public records, using cached pages and small retryable requests."""
from geo import *
import requests,datetime,time,concurrent.futures,random,os
soda='https://data.cityofnewyork.us'
datasets={
'buildings':'5zhs-2jue','addresses':'uf93-f8nk','streets':'inkn-q76z','trees':'hn5i-inap',
'roads':'i36f-5ih7','walks':'52n9-sdep','parks':'y6ja-fw4f','elevation':'9uxf-ng6q',
'plazas':'ue2e-9jm2','median':'ees7-4ufv','water':'pjs3-c3z5','shore':'59xk-wagz','structures':'r9cu-9r7b',
'pier':'6hbv-tek4','parking':'7cgt-uhhz','lots':'64uk-42ks','parcels':'i38t-6if2'}
fields={'trees':'location,objectid,dbh,tpstructure,tpcondition,genusspecies,planteddate','addresses':'the_geom,bin,house_number,full_street_name,address_status,collectionmethod,address_source',
'streets':'the_geom,physicalid,streetwidth,full_street_name,stname_label,number_travel_lanes,number_total_lanes,rw_type,trafdir,from_level_code,to_level_code,carto_display_level,nonped',
'lots':'bbl,address,landuse,retailarea,comarea,bldgclass,numfloors,yearbuilt,yearalter1,histdist,landmark,latitude,longitude,version'}
def retrieve(url,path,params=None,fmt='json',retries=5):
 if path.exists():return load(path) if fmt=='json' else path
 for retry in range(retries):
  try:
   r=requests.get(url,params=params,timeout=(10,130))
   if r.status_code!=200:raise ValueError(f'{r.status_code} {r.text[:280]}')
   value=r.json() if fmt=='json' else path
   tmp=path.with_suffix('.part')
   tmp.write_bytes(r.content);tmp.replace(path)
   return value
  except Exception as e:
   print(path.name,repr(e)[:380],flush=True)
   if retry+1==retries:raise
   time.sleep(2**retry+random.random())
def get(layer,area=extent.buffer(90),prefix='',extra=None):
 target=cache/(prefix+layer+'.json')
 if target.exists():return
 west,south,east,north=bounds(area)
 key=datasets[layer]
 typ='json' if layer=='lots' else 'geojson'
 attr='location' if layer=='trees' else 'the_geom'
 where=f'within_box({attr},{north},{west},{south},{east})'
 if layer=='lots':where=f"latitude between {south} and {north} and longitude between {west} and {east}"
 if extra:where+=f' AND ({extra})'
 url=f'{soda}/resource/{key}.{typ}'
 md=retrieve(f'{soda}/api/views/{key}.json',cache/(key+'.metadata.json'))
 params={'$where':where,'$limit':10000,'$order':':id'}
 if layer in fields:params['$select']=fields[layer]
 batch=[]
 while True:
  n=len(batch)
  params['$offset']=n
  page=retrieve(url,cache/f'{prefix}{layer}.page{n}.json',params)
  rows=page['features'] if typ=='geojson' else page
  batch.extend(rows)
  if len(rows)<params['$limit']:break
 info={'url':url,'dataset':key,'filter':where,'retrieved':str(datetime.date.today()),'vintage':str(datetime.date.fromtimestamp(md['rowsUpdatedAt'])),'count':len(batch)}
 write(target,{**info,'features':batch})
 print(prefix+layer,len(batch),info['vintage'],flush=True)
if __name__=='__main__':
 mode=sys.argv[1] if len(sys.argv)>1 else 'full'
 if mode=='pilot':args=[(k,study,'pilot-') for k in ['addresses','buildings','walks','streets','roads','trees','parks','lots']]
 elif mode=='skyline':
  args=[('buildings',box(-7050,-7100,5200,4700),'skyline-','height_roof > 88')]
 else:args=[(k,) for k in (sys.argv[2:] or datasets.keys())]
 errors=[]
 with concurrent.futures.ThreadPoolExecutor(3) as pool:
  for task in concurrent.futures.as_completed([pool.submit(get,*arg) for arg in args]):
   try:task.result()
   except Exception as e:errors.append(e);print('ERROR',e,flush=True)
 if errors:raise SystemExit(f'{len(errors)} requests failed. Resume this stage after checking the errors.')
