"""Recheck the eight Concord Street roof profiles against the 2017 returns.
Reads the model controls from src/concord.ts. No data pack edits.
"""
from geo import *
from terrain import Terrain
import re,argparse

def inspect():
 source=(root/'src/concord.ts').read_text()
 controls=[[float(v) for v in row.split(',')] for row in re.findall(r'^ \[(\d+,\d+,\d+,[\d.]+,[\d.]+,[\d.]+),0x',source,re.MULTILINE)]
 relief=float(re.search(r'const relief=([\d.]+)',source)[1])
 assert len(controls)==8
 bids={int(x[1]) for x in controls}
 a=np.load(cache/'surface.npy',mmap_mode='r')
 terrain=Terrain()
 rows=[b for b in load(cache/'model.json') if b[0] in bids and b[9]]
 assert len(rows)==len(bids)
 addresses={int(p['bin']):(int(p['house_number']),g) for g,p in features('addresses') if p.get('full_street_name')=='CONCORD ST' and int(p.get('bin') or 0) in bids}
 checks=[];tot=prior=after=surface=0
 for no,bid,ix,eave,back,depth in controls:
  bid=int(bid);no=int(no);ix=int(ix)
  b,=[b for b in rows if b[0]==bid]
  r=np.array(b[7][0]).reshape(-1,2)
  p=Polygon(r)
  assert addresses[bid][0]==no and p.contains(addresses[bid][1])
  v=r[ix-1]-r[ix];w=np.linalg.norm(v);dx,dz=v/w
  assert w>5 and abs(dz)<.06
  x,z,X,Z=p.bounds
  xx,zz=np.meshgrid(np.arange(x+.25,X,.5),np.arange(z+.25,Z,.5))
  m=shapely.contains_xy(p.buffer(-.34),xx,zz)
  xx=xx[m];zz=zz[m]
  y=a[np.floor(2*zz+4608).astype(int),np.floor(2*xx+4608).astype(int)]
  target=eave+(back-eave)*np.clip(((xx-r[ix,0])*dz-(zz-r[ix,1])*dx)/depth,0,1)
  ghost=0
  if no==194:
   t=(r[3,0]-r[1,0])/(r[5,0]-r[0,0])
   join=r[0]+(r[5]-r[0])*t
   annex=Polygon([join,*r[3:]])
   upper=Polygon([*r[:4],join])
   assert abs(p.area-(upper.area+annex.area))<.0001
   ghost=annex.area
   target[shapely.contains_xy(annex,xx,zz)]=relief
  ok=(y>b[2]+1.5)
  before=np.abs(y[ok]-b[3]);now=np.abs(y[ok]-target[ok]);count=len(now)
  assert count>=130
  checks.append(dict(building=no,bin=bid,footprintM2=round(p.area,2),annexM2=round(ghost,2),samples=count,
                     eaveM=eave,backM=back,beforeMAE=round(float(before.mean()),3),afterMAE=round(float(now.mean()),3)))
  tot+=count;prior+=np.sum(before);after+=np.sum(now);surface+=p.area
 assert after<prior*.68
 site=Point(-40,-730)
 walks,road,wall=[shapely.union_all([g for g,m in features(layer) if g.distance(site)<53]) for layer in ('walks','roads','buildings')]
 cameras=[]
 for x,z in [(-50,-734),(-34,-734.2),(-24,-734),(-62,-723),(-21.47,-734.77),(-24.2,-734.71),(-49.4,-735.54),(-53.1,-734.88),(-32.72,-734.79),(-26.37,-734.39),(-40.26,-735.04),(-52,-723.12),(-31,-721.7),(-25.47,-735.1)]:
  q=Point(x,z)
  assert walks.contains(q) and road.distance(q)>.65 and wall.distance(q)>1.35,(x,z,walks.contains(q),road.distance(q),wall.distance(q))
  cameras.append(dict(x=x,z=z,walk=True,nearestRoadM=round(road.distance(q),3),nearestWallM=round(wall.distance(q),3),gradeM=round(terrain(x,z),3)))
 filings=[dict(bin=int(a['bin']),filing=a['job_filing_number'],status=a['filing_status'],asOf=a['current_status_date'][:10]) for a in load(cache/'filings.json') if int(a.get('bin') or 0) in bids]
 return dict(lots=checks,areaM2=round(surface,2),samples=tot,beforeMAE=round(float(prior/tot),3),afterMAE=round(float(after/tot),3),cameras=cameras,jobs=filings)

if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__)
 p.add_argument('--report',action='store_true')
 args=p.parse_args()
 result=inspect()
 if args.report:(root/'evidence/concord-survey.json').write_text(json.dumps(result,indent=2)+'\n')
 print(json.dumps(result,indent=1))
