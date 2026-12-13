"""Reproduce and check the illustrated East River passage. No network access.
Use --write to regenerate data/ferry.json. Coordinates are local metres.
"""
from geo import *
from scipy.interpolate import CubicSpline, PchipInterpolator
from terrain import Terrain

# A closed northbound run and a distinct return. The route schematic and two
# landing features establish the setting only. The curve and speeds are art.
# X east, Z south, illustrative target speed m/s, always clear of the terminals.
control=np.array([
 [-1786,-1248,1.8],[-1734,-1252,4.13],[-1628,-1276,6.71],
 [-1528,-1301,6.92],[-1408,-1339,6.36],[-1286,-1382,4.64],
 [-1198,-1427,3.58],[-1141,-1481,3.31],[-1103,-1544,4.86],
 [-1032,-1616,6.35],[-922,-1685,7.57],[-774,-1740,8.47],
 [-602,-1762,8.84],[-438,-1779,8.48],[-279,-1794,8.04],
 [-118,-1809,8.22],[74,-1832,7.56],[247,-1848,6.58],
 [357,-1876,4.28],[411,-1920,3.11],[413,-1968,2.51],
 [372,-2006,2.28],[311,-2009,2.62],[190,-1966,4.21],
 [76,-1929,6.08],[-95,-1910,7.84],[-259,-1897,8.11],
 [-412,-1881,8.43],[-583,-1854,8.65],[-710,-1829,8.76],
 [-870,-1775,8.49],[-975,-1722,8.17],[-1083,-1652,6.58],
 [-1161,-1562,4.28],[-1224,-1477,3.61],[-1338,-1429,4.34],
 [-1471,-1396,6.23],[-1597,-1369,6.13],[-1707,-1343,4.02],
 [-1774,-1318,2.8],[-1802,-1294,1.7],[-1807,-1269,1.3],[-1786,-1248,1.8]
],dtype=float)

def route():
 t=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(control[:,:2],axis=0),axis=-1))]
 u=np.linspace(0,t[-1],math.ceil(t[-1]/.25)+1)
 curve=CubicSpline(t,control[:,:2],bc_type='periodic')
 pts=curve(u)
 sf=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=-1))]
 st=np.linspace(0,sf[-1],math.ceil(sf[-1]/11)+1)
 sample=np.interp(st,sf,u)
 np_s=np.c_[curve(sample),PchipInterpolator(t,control[:,2])(sample)]
 # The first 409 metres give the opening view a physically continuous wake.
 # This station is visible from the Lower Manhattan and East River presets.
 return {'length':round(st[-1],4),'start':409.,'rows':np_s.round(4).tolist()}

def audit(path):
 # Match the viewer's cubic interpolation, sampling at a quarter-metre or less.
 points=np.asarray(path['rows'])
 s=np.linspace(0,path['length'],math.ceil(path['length']/.25)+1)
 v=s*(len(points)-1)/path['length']
 j=np.clip(np.floor(v).astype(int),0,len(points)-2)
 a=points[np.maximum(0,j-1)];b=points[j];c=points[j+1];d=points[np.minimum(len(points)-1,j+2)]
 a[0==j]=points[-2]
 d[j==len(points)-2]=points[1]
 k=(v-j)[:,None]
 weights=b+.5*k*(c-a+k*(2*a-5*b+4*c-d+k*(3*(b-c)+d-a)))
 x,z=weights[:,:2].T
 speed=b[:,2]+(c[:,2]-b[:,2])*(v-j)
 speed=np.minimum(speed,np.sqrt(.8*np.abs(s-693)))
 a=np.unwrap(np.arctan2(np.gradient(z),np.gradient(x)))
 c=np.gradient(a,s)
 ds=s[1]
 # Entire hull plus allowance for rotation, and a conservative 48 m full wake
 # spread. The ribbon follows the same curve at each downstream section.
 line=LineString(weights[:,:2])
 land=shapely.union_all([g.intersection(box(-2700,-2470,1200,-100)) for g,p in features('land')])
 piers=list(features('pier'))
 wall=next(g for g,p in piers if p['source_id']=='21280000029.0')
 dumbo=max((g for g,p in piers if g.intersects(box(-1110,-1433,-1040,-1394))),key=lambda g:g.area)
 hydro=shapely.union_all([p for p,_ in piers])
 supports=shapely.union_all([Point(*h).buffer(43) for h in [(-960.25,-1454.4),(-1296.63,-1805.61),(-542.55,-1565.26),(-716.22,-1978.29)]])
 marina=box(-1700,-764,-1331,-323)
 platforms=shapely.union_all([box(-1092,-1423,-1038,-1375),box(-1054,-1362,-995,-1330)])
 # Conservative envelopes for modeled Wall Street and the maritime museum.
 # These encompass the side floats, ship, rig and the full dry pier length.
 wallModel=LineString([(-2002,-1403),(-1892,-1275)]).buffer(25)
 museum=LineString([(-1624,-1506),(-1736,-1639)]).buffer(32)
 obstacle=dict(mappedLand=land,OTIPiers=hydro,towerBuffers=supports,marina=marina,
               modeledPlatforms=platforms,wallStreetModel=wallModel,museumModel=museum)
 distances={k:round(line.distance(g),3) for k,g in obstacle.items()}
 assert min(distances.values())>53,distances
 terrain=Terrain()
 floor=max(terrain(p,q) for p,q in zip(x,z))
 assert floor<-.75,floor
 # Mirror the main-span deck function in src/bridges.ts. Consider every
 # station whose 14 m hull circle could overlap a 50 m deck strip, then
 # extend its long-axis projection another 14 m and subtract 6 m below
 # the road for beams. The tallest local vertex is 9.75 m above the sea.
 headroom={}
 for name,bx,bz,dx,dz,length,base,rise in [
     ('Brooklyn',-960.25,-1454.4,.6917,.7222,486.3084,37.35,5.68),
     ('Manhattan',-542.55,-1565.26,.3876,.9218,448.056,42.35,3.85)]:
  dx,dz=np.array([dx,dz])/np.hypot(dx,dz)
  lateral=-(x-bx)*dz+(z-bz)*dx
  across=(x-bx)*dx+(z-bz)*dz
  assert np.count_nonzero(np.diff(np.signbit(lateral)))==2
  u=across[np.abs(lateral)<=39]
  offset=np.maximum(u,-length-u)+14
  assert offset.max()<0
  deck=base+rise*(1-(1+2*offset/length)**2)
  gap=float(np.min(deck)-6-(-1.58+10.25))
  assert gap>22
  headroom[name]=round(gap,2)
 # Integrate a complete circuit, including a five-second Fulton pause.
 assert np.array_equal(points[0],points[-1])
 sim=2*ds/(speed[1:]+speed[:-1])
 accel=np.abs(np.gradient(.5*speed**2,s))
 stats=dict(samples=len(s),arcLengthM=path['length'],dockDwellS=5,estimatedDurationS=round(float(sim.sum()+5),2),minModelHeadroomM=headroom,peakSpeedMs=round(float(speed.max()),3),
     peakForwardAccelMs2=round(float(accel.max()),3),peakLateralAccelMs2=round(float(np.max(np.abs(c)*speed**2)),3),
     maxYawRateDegS=round(float(np.degrees(np.max(np.abs(c)*speed))),3),minCenterClearanceM=distances,
     worstConservativeHullClearanceM=round(min(distances.values())-14,3),maxGroundM=round(float(floor),3),
     terminalCentroidsXZ=[[round(g.centroid.x,2),round(g.centroid.y,2)] for g in [wall,dumbo]],
     terminalCentroidSpanM=round(wall.centroid.distance(dumbo.centroid),2),
     closestToFultonLandingM=round(line.distance(dumbo),2),closestToPier11M=round(line.distance(wall),2))
 print(json.dumps(stats,indent=2))
 assert stats['peakForwardAccelMs2']<.45 and stats['peakLateralAccelMs2']<.48 and stats['maxYawRateDegS']<5
 return stats

if __name__=='__main__':
 path=route()
 result=audit(path)
 if '--write' in sys.argv:write(data/'ferry.json',path)
 assert path==load(data/'ferry.json')
 if '--report' in sys.argv:write(root/'evidence/ferry-survey.json',result)
