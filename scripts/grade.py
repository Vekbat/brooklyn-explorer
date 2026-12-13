"""Remove artificial gullies next to selected facades in the 2017 DEM.

Use an exterior ring of stable ground and a weak prior on recorded footprint
elevation. Robustly estimate a sloping surface in local metres. Retain higher
ground, transition into the original surface and avoid the shore and bluffs.
The explicit list limits this operation to previously checked sites.
"""
from geo import *

def repair(a,minimum,step):
 controls=load(data/'grade-control.json')
 report={}
 old=a.copy()
 for feat in load(cache/'buildings.json')['features']:
  p=feat['properties']
  if p['bin'] not in controls:continue
  key=p['bin']
  entry=controls[key]
  g=Polygon(entry['ring']) if 'ring' in entry else project(feat['geometry'])
  ref=float(p['ground_elevation'])*ft
  x,z,X,Z=g.bounds
  x0,z0=g.centroid.coords[0]
  rangeX=np.arange(math.floor((x-minimum-11)/step),math.ceil((X-minimum+11)/step))
  rangeZ=np.arange(math.floor((z-minimum-11)/step),math.ceil((Z-minimum+11)/step))
  ii,jj=np.meshgrid(rangeX,rangeZ)
  x,z=ii*step+minimum,jj*step+minimum
  src=old[jj,ii]
  dist=shapely.distance(shapely.points(x,z),g)
  perimeter=(dist>=5.2)&(dist<9.1)&(np.abs(src-ref)<1.36+.026*np.hypot(x-x0,z-z0))
  assert np.count_nonzero(perimeter)>14,(key,ref)
  A=np.stack([x[perimeter]-x0,z[perimeter]-z0,np.ones(perimeter.sum())],axis=1)
  y=src[perimeter]
  weights=np.ones(len(y))
  for i in range(5):
   beta=np.linalg.lstsq(A*weights[:,None],y*weights,rcond=None)[0]
   weights=1/np.sqrt(1+np.square((A@beta-y)/.34))
  # Limit the inferred tilt and the residual relative to the recorded grade.
  slope=np.linalg.norm(beta[:2])
  beta[:2]*=min(1,.062/max(slope,.00001))
  beta[2]=np.clip(beta[2],ref-.60,ref+.60)
  est=beta[0]*(x-x0)+beta[1]*(z-z0)+beta[2]-.046
  mask=np.clip((6.3-dist)/4.65,0.,1.)
  fill=mask*mask*(3.-2.*mask)*np.clip(est-src,0.,16.)
  assert np.max(fill)<15 and np.min(src[dist<=1.5])>=.4,key
  a[jj,ii]=np.maximum(a[jj,ii],src+fill)
  report[key]=dict(address=entry['address'],sourceElevationM=round(ref,3),estimatedCenterM=round(float(beta[2]),3),maxFillM=round(float(fill.max()),3),perimeterSamples=int(perimeter.sum()))
 assert set(report)==set(controls),set(controls)-set(report)
 # The replacement ED pavilion meets a new hardscaped plaza. The old DEM
 # places this interface almost 3 m above grade. Retain the uphill driveway.
 ii,jj=np.meshgrid(np.arange(1370,1403),np.arange(1195,1216))
 x=ii*step+minimum-449.82
 z=jj*step+minimum-111.85
 u,v=.99434*x-.10626*z,.10626*x+.99434*z
 edge=np.clip(np.minimum.reduce([u+3.25,41-u,(v+11)*.6,(5.-v)*1.35])/3.,0.,1.)
 feather=edge*edge*(3.-2.*edge)
 target=11.629-.026*v+.0021*u
 existing=a[jj,ii]
 cut=feather*np.maximum(0.,existing-target)
 a[jj,ii]=existing-cut
 write(root/'docs/grade.json',dict(changedGridPoints=int(np.count_nonzero(abs(a-old)>.01)),sites=report,
   medicalPlaza=dict(bin=3058410,reason="Post-survey glazed pavilion rebuilt at the curb grade",maxCutM=round(float(cut.max()),3),cells=int((cut>.01).sum()))))
 print('Revised grade at',len(report),'sites')
 return a

