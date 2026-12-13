"""Inspect bridge control points and infer waterfront tree crowns from 2017 NOAA
first returns. Requires the local city, street, LiDAR and terrain caches. Run
`python scripts/bridges.py --refresh` to replace only the marked geometry arrays.
Run `python scripts/bridges.py --check` for surface tests against local Vite.
"""
import subprocess
from geo import *
from scipy import ndimage as ndi
from scipy.spatial import cKDTree

def canopies(surface,ground):
    # Clip out buildings, the sports sheds, bridge towers and side spans. Each
    # envelope follows a planted area visible in the 2024 NYC orthophotography.
    areas=[
      [(-1271,-1170),(-1113,-1361),(-1077,-1353),(-1096,-1266),(-1159,-1121),(-1248,-1153)],
      [(-1145,-1122),(-1189,-1039),(-1280,-794),(-1348,-619),(-1374,-568),(-1437,-426),(-1471,-342),(-1553,-148),(-1577,-134),(-1485,-380),(-1437,-454),(-1397,-585),(-1333,-732),(-1229,-976),(-1163,-1128)],
      [(-1565,-223),(-1584,-172),(-1761,-251),(-1725,-329),(-1610,-277)],
      [(-939,-1478),(-877,-1510),(-852,-1510),(-840,-1500),(-805,-1506),(-807,-1452),(-734,-1439),(-898,-1443)],
      [(-747,-1464),(-687,-1466),(-644,-1524),(-598,-1540),(-575,-1516),(-555,-1464),(-582,-1441),(-746,-1444)],
    ]
    surface=np.load(surface,mmap_mode='r')
    height=np.load(ground,mmap_mode='r')
    trees=load(cache/'tree-model.json')
    index=cKDTree([t[:2] for t in trees])
    buildings=STRtree([g for g,p in features('buildings')])
    result=[]
    for poly in areas:
        shape=Polygon(poly).buffer(0)
        l,t,r,b=map(int,shape.bounds)
        a=surface[4608+t*2:4608+b*2,4608+l*2:4608+r*2]
        y,x=np.indices(a.shape)
        above=a-height[1152+np.rint((y*.5+t)*.5).astype(int),1152+np.rint((x*.5+l)*.5).astype(int)]
        # Discontinuous first-return crowns must have multiple adjacent high
        # returns. Isolated poles, fences and the elevated roadways are rejected.
        masked=np.where((above>1.8)&(above<18),above,0)
        score=ndi.gaussian_filter(ndi.maximum_filter(masked,size=3),2.7)
        peaks=(score==ndi.maximum_filter(score,size=17))&(score>3.2)
        choices=[]
        for row,col in np.argwhere(peaks):
            x,z=l+col*.5+.25,t+row*.5+.25
            p=Point(x,z)
            if not shape.contains(p) or p.distance(buildings.geometries[buildings.nearest(p)])<3:continue
            if index.query([x,z])[0]<4:continue
            size=masked[max(row-5,0):row+6,max(col-5,0):col+6]
            if np.std(size)<1.05 or np.count_nonzero(size)<11:continue
            h=np.percentile(size,95)
            # Diameter is the inverse of the renderer's approximate height
            # curve. It encodes canopy scale, not a physical trunk survey.
            diameter=max(3,min(36,int(((h-2.35)/2.21)**2)))
            choices.append([round(x),round(z),diameter])
        print(f'{len(choices):3d} candidate crowns within {shape.bounds}')
        result.extend(choices)
    return result

def controls(surface):
    # Independent check for placement errors or a changed vertical datum.
    for x,z in [(-960.25,-1454.4),(-1298,-1807),(-542.55,-1565.26),(-716,-1978)]:
        i,j=round(4608+2*x),round(4608+2*z)
        tile=surface[j-49:j+49,i-49:i+49]
        print(f'{ll(x,z)} first-return maximum {tile.max():.1f} m NAVD88')

def marina():
    # Keep the public perimeter and playing fields on the DEM. Clip only
    # the floating docks and breakwater from the combined Pier 5 survey.
    boundary=[(-1642.2,-522.5),(-1544,-730),(-1455,-702),(-1405,-634),
              (-1399.5,-584),(-1402.5,-564.6),(-1462.55,-441.99)]
    area=Polygon(boundary)
    pier=next(g for g,p in features('pier') if p['source_id']=='19280000197.0')
    clipped=max(polygons(pier.intersection(area).simplify(.46)),key=lambda p:p.area)
    vertices=np.array(clipped.exterior.coords)[:-1].round(1).tolist()
    ring=Polygon(vertices)
    if not ring.is_valid or clipped.interiors or abs(ring.area-clipped.area)>15:
        raise ValueError('Updated dock outline requires review')
    print(len(vertices),'pontoon vertices,',round(ring.area),'square metres')
    return [v for pair in boundary for v in pair],vertices

def replace(text,name,values,count=6):
    start=f'/* begin {name} */'
    a=text.index(start)+len(start)
    b=text.index(f'/* end {name} */',a)
    lines=[json.dumps(values[i:i+count],separators=(',',':'))[1:-1]+',' for i in range(0,len(values),count)]
    return text[:a]+'\n '+('\n '.join(lines))+'\n '+text[b:]

def check():
    # Use precisely the navigation collision, floor and 63 cm step tests used
    # for a 1.72 m adult walking in the integrated scene.
    script=r"""
import {launchBrowser} from './tests/browser.mjs'
const browser=await launchBrowser()
try{
 const page=await browser.newPage()
 await page.goto(process.env.APP||'http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.bk?.nav)
 console.log(await page.evaluate(async()=>{
  const {nav,bridgeFloor}=window.bk
  const axis=(x,z,a,b)=>(u,d=0)=>[x+(a*u-b*d)/Math.hypot(a,b),z+(b*u+a*d)/Math.hypot(a,b)]
  const bb=axis(-960.25,-1454.4,.6917,.7222),mb=axis(-542.55,-1565.26,.3876,.9218),pr=axis(-1133.83,-944.89,-166.39,456.08)
  const pier2=axis(-1392.28,-1025.35,146.45,65.88),pier5=axis(-1641.2,-521.9,176.6,80.5)
  const report={}
  const test=(name,points)=>{
   for(const reverse of [0,1]){
    const path=reverse?[...points].reverse():points
    let eye=nav.floor(...path[0])+1.72,max=0,n=0,err=0,lost=0,first=null
    for(let j=1;j<path.length;j++){
     const [x,z]=path[j-1],[X,Z]=path[j],N=Math.ceil(Math.hypot(X-x,Z-z)/.25)
     for(let i=1;i<=N;i++){
      const a=x+(X-x)*i/N,b=z+(Z-z)*i/N
      const h=nav.floor(a,b,eye)+1.72
      const step=Math.abs(h-eye)
      if(step>.63||!nav.fits(a,b,h,true)){err++;first??=[a,b,h,step]}
      if(bridgeFloor(a,b,eye)===undefined)lost++
      max=Math.max(max,step);n++;eye=h
     }
    }
    report[name+(reverse?' back':' out')]={n,max,err,lost,first}
   }
  }
  const L=1595.5*.3048
  test('Brooklyn',[[-477.3,-810.2],[-472.8,-919.8],[-475.4,-938.6],[-481.2,-958.9],[-488.1,-972.9],[-496.3,-985.3],[-508.3,-999.4],bb(558),bb(26),bb(14,5.5),bb(-14,5.5),bb(-26),bb(26-L),bb(14-L,-5.5),bb(-14-L,-5.5),bb(-26-L),bb(-805-L)])
  test('Manhattan',[mb(658,17.38),mb(-1470*.3048-724,17.38)])
  test('Second path',[mb(658,-17.38),mb(-1470*.3048-724,-17.38)])
  // Cross at the foot of the ramp. Keep the retaining wall between grades.
  test('Canal arch',[mb(-1171.7,17.38),mb(-1193,17.38),mb(-1219,17.6),mb(-1219,4.56),mb(-1280,4.56)])
  if(nav.floor(...mb(-1200,10))-nav.floor(...mb(-1200,16))<.84)
    throw Error('Missing ramp edge')
  if(nav.streets.solid(...mb(-1232,4.56),21.2,.32)||!nav.streets.solid(...mb(-1232,13),21.2,.32))
    throw Error('Canal Street portal collision')
  for(const [u,y] of [[-938,26.84],[-1058,23.154],[-1172,20],[-1232,19.44]]){
   const level=nav.floor(...mb(u,u>-1200?17.38:4.56))
   if(Math.abs(y-level)>.33)throw Error('Survey control mismatch '+u+' '+level)
  }
  test('Montague',[[-1252.75,-533.75],[-1273.25,-540.25],pr(428,-3.2),pr(0,-3.2)])
  test('Heights',[pr(0,-3.2),pr(485.3,-3.2)])
  test('Pier 2',[pier2(2,29),pier2(159,29)])
  test('Pier 5',[pier5(8,9),pier5(167,9),pier5(167,102),pier5(8,102)])
  if(bridgeFloor(...bb(65),4)!==undefined||bridgeFloor(...pr(75,-4),4)!==undefined||
     bridgeFloor(...bb(0))!==undefined)throw Error('Underpass or pier exclusion failed')
  if(!nav.streets.heights||nav.streets.heights.at(-1556,-496)>-1.5)
    throw Error('Pontoon basin still uses the terrain raster')
  return JSON.stringify(report)
 }))
}finally{await browser.close()}
"""
    result=subprocess.run(['node','--input-type=module'],input=script,text=True,
                          capture_output=True,cwd=root)
    if result.returncode:
        raise RuntimeError(result.stderr)
    report=json.loads(result.stdout)
    errors=0
    for name,row in report.items():
        # Montague starts on sloping native ground before the access ramp.
        lost=row['lost']
        failures=row['err']+int(lost>(32 if name.startswith('Montague') else 0))
        print(f'{name:<12} {row["n"]:5d} points  {row["max"]:.4f} m max step  {lost} on DEM  {failures} errors')
        if failures:print('First issue',row['first'])
        errors+=failures
    if errors:raise ValueError('Walkability regression')

if __name__=='__main__':
    if '--check' in sys.argv:
        check()
        sys.exit(0)
    controls(np.load(cache/'surface.npy',mmap_mode='r'))
    trees=canopies(cache/'surface.npy',cache/'height.npy')
    print(len(trees),'inferred crowns')
    area,outline=marina()
    if '--refresh' in sys.argv:
        dest=root/'src/bridges.ts'
        old=dest.read_text()
        text=replace(old,'crown samples',trees)
        text=replace(text,'basin boundary',area,14)
        text=replace(text,'pontoon samples',outline)
        if old!=text:dest.write_text(text)
