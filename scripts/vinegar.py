"""Compile the Hudson Avenue frontages and measure the fit to the 2017 surface.
Use after city.py, terrain.py and routes.py. Visual controls refer to docs/VINEGAR.md.
"""
from geo import *
from terrain import Terrain
from shapely.geometry.polygon import orient
import argparse

# (BIN, front corner index, runs of [front depth, rear depth, edge levels])
# Absolute metres NAVD88. Each run is clipped, including the court in 49.
controls={
  49:(3000068,3,[(0,13.92,18.84,17.55),(13.92,16.92,15.13,14.63),(16.92,24,12.7,12.42)]),
  51:(3325896,2,[(0,1.8,17.40,17.30),(1.8,5.2,17.30,18.48),(5.2,10.0,18.48,17.27),(10.,13.,17.27,17.18)]),
  53:(3000067,0,[(0,1.67,20.61,20.61),(1.67,13.67,21.18,21.33),(13.67,17.25,19.78,19.62),(17.25,21,13.17,12.72)]),
  55:(3000066,3,[(0,13.3,19.98,19.02)]),
  57:(3000065,3,[(0,1.85,23.43,23.30),(1.85,6.96,23.3,25.67),(6.96,13.3,25.67,22.57)]),
  59:(3000064,7,[(0,1.85,23.43,23.30),(1.85,6.92,23.3,25.54),(6.92,13.48,25.54,22.61),(13.48,24,13.66,14.26)]),
  50:(3000059,0,[(0,13.72,19.63,18.16),(13.72,24.,12.65,12.86)]),
  52:(3000060,1,[(0,13.14,19.66,18.22),(13.14,22,12.52,12.74)]),
  54:(3000061,1,[(0,13.01,19.95,18.39),(13.01,16.,16.32,16.53)])
}

def compile_block():
 model=load(cache/'model.json')
 surface=np.load(cache/'surface.npy',mmap_mode='r')
 addresses={int(p['bin']):(int(p['house_number']),np.array(g.coords[0])) for g,p in features('addresses')
            if p.get('full_street_name')=='HUDSON AVE' and p['house_number'].isdigit() and 49<=int(p['house_number'])<=59}
 terrain=Terrain()
 report={}
 output=[]
 rows=[]
 for number,(bid,ix,profile) in controls.items():
  b,=[b for b in model if b[0]==bid and b[9]]
  assert b[8]==f'{number} HUDSON AVENUE',b
  r=np.array(b[7][0]).reshape(-1,2)
  origin=r[ix]
  endpoint=r[ix-1]
  w=np.linalg.norm(endpoint-origin)
  dx,dz=(endpoint-origin)/w
  assert 6.15<w<7.9 and ((dz>0)==(number%2==1)) and abs(dx)<.049
  frame=np.array([[dx,dz],[dz,-dx]])
  local=lambda p: (np.array(p).reshape(-1,2)-origin)@frame
  world=lambda q: np.array(q)@frame+origin
  rings=[local(a) for a in b[7]]
  g=Polygon(rings[0],rings[1:])
  n,pt=addresses[bid]
  assert n==number and g.contains(Point(*local(pt)[0]))
  parts=[]; area=0.
  for a,d,lo,hi in profile:
   cut=g.intersection(box(-.5,a-.01 if a==0 else a,w+.5,d))
   for p in polygons(cut):
    if p.area<.003:continue
    p=orient(p,sign=1)
    def pack(r):
     out=np.array(r.coords[:-1])
     out[np.abs(out)<.00005]=0
     return out.round(5).tolist()
    parts.append(dict(run=[a,d,lo,hi],loops=[pack(p.exterior),*[pack(z) for z in p.interiors]]))
    area+=p.area
  assert abs(g.area-area)<.002,(number,g.area,area)
  u,v=np.meshgrid(np.arange(.25,w,.5),np.arange(.25,24,.5))
  mask=shapely.contains_xy(g.buffer(-.27),u,v)
  u,v=u[mask],v[mask]
  x,z=world(np.stack([u,v],axis=1)).T
  measured=surface[np.floor(z*2+4608).astype(int),np.floor(x*2+4608).astype(int)]
  predicted=np.zeros_like(v)
  for a,d,lo,hi in profile:
   predicted=np.where((v>=a)&(v<d),lo+(hi-lo)*(v-a)/(d-a),predicted)
  assert (predicted>0).all()
  ok=measured>b[2]+1.5
  init=np.abs(measured[ok]-b[3])
  err=np.abs(measured[ok]-predicted[ok])
  rows.append([len(err),init.sum(),err.sum()])
  report[number]=dict(bin=bid,areaM2=round(g.area,2),eaveM=profile[0][2],cells=int(ok.sum()),
                      beforeMAE=round(float(init.mean()),3),afterMAE=round(float(err.mean()),3))
  plan=dict(number=number,bin=bid,origin=origin.tolist(),end=endpoint.tolist(),parts=parts)
  output.append(plan)
 sample,old,new=np.sum(rows,axis=0)
 assert new<old
 check=dict(records=report,coverageM2=round(sum(v['areaM2'] for v in report.values()),1),samples=int(sample),
            beforeMAE=round(old/sample,3),afterMAE=round(new/sample,3))
 # The on-axis camera on the west sidewalk is addressed separately from doors.
 road=shapely.union_all([g for g,p in features('roads') if g.distance(Point(155.8,-1392.45))<28])
 walks=shapely.union_all([g for g,p in features('walks') if g.distance(Point(155.8,-1392.45))<28])
 check['views']=[]
 for x,z in [[155.8,-1392.45],[156.15,-1385.72],[166.92,-1374.5],[155.56,-1389.5],[155.75,-1383.36],[155.21,-1376.4],[157.30,-1383.82]]:
  p=Point(x,z)
  check['views'].append(dict(position=[x,z],grade=round(terrain(x,z),3),sidewalk=walks.contains(p),roadDistance=round(road.distance(p),3)))
 assert all(v["sidewalk"] and v["roadDistance"]>=.68 for v in check["views"])
 return output,check

if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('--write',action='store_true')
 parser.add_argument('--report',action='store_true')
 args=parser.parse_args()
 result,check=compile_block()
 target=data/'vinegar.json'
 if args.write:write(target,result)
 if not target.exists() or load(target)!=result:raise SystemExit('Review the changed Hudson Avenue survey before using --write')
 if args.report:(root/'evidence/vinegar-survey.json').write_text(json.dumps(check,indent=2)+'\n')
 print(json.dumps(check,indent=1))
