"""Inspect the source heights in a local building frame, or print a rectified ortho to stdout.
Usage: .venv/bin/python scripts/landmarks.py [hall | bam | hanson | paramount | park | tennis] [--ortho]
With a preview running on port 5178, --verify exercises landmark walking surfaces in Chrome and WebKit.
The curated interpretations of these observations live in src/landmarks.ts.
"""
import sys, subprocess
from collections import Counter
import math
from geo import cache, ll, load, np, root
from terrain import Terrain
import ortho
from PIL import Image
from scipy import ndimage

# origin, angle of east or stage-right axis in world XZ, frame bounds
sites = {
    "hall":      (3000256, -617, -195,  4.00, (-35, -42, 35, 28)),
    "hanson":    (3059183,  447,  608, -6.28, (-22, -40, 22, 40)),
    "bam":       (3059185,  444,  473, -8.63, (-36, -10, 36, 68)),
    "paramount": (3338887,  147.3,106.22,-6.72, (-15, -70, 65, 20)),
    "park":      (0,   631.29,-87.68, 41.08, (-100, -62, 100, 62)),
    "tennis":    (0,   636.98, 48.39, 24.62, (-58, -40, 58, 40)),
}

def inspect(name, as_image=False):
    bid, x, z, angle, (xmin, zmin, xmax, zmax) = sites[name]
    a = math.radians(angle)
    c, s = math.cos(a), math.sin(a)
    def world(u, v):
        return x+c*u-s*v, z+s*u+c*v
    def local(x1, z1):
        return c*(x1-x)+s*(z1-z), -s*(x1-x)+c*(z1-z)
    if as_image:
        # Rectify a copy in memory for inspection, without modifying original source tiles.
        r = int(math.ceil(math.hypot(max(-xmin,xmax), max(-zmin,zmax))))
        k = min(10, 960//max(xmax-xmin,zmax-zmin))
        src = ortho.read(x-r,z-r,r*2,r*2,2*r*k)
        tx,tz = world(xmin,zmin)
        im = src.transform(((xmax-xmin)*k,(zmax-zmin)*k), Image.Transform.AFFINE,
                           (c,-s,(tx-x+r)*k,s,c,(tz-z+r)*k), Image.Resampling.BILINEAR)
        im.save(sys.stdout.buffer,"JPEG",quality=92)
        return
    print(name, "origin x,z", x,z,"lon/lat",ll(x,z),"bearing from +X",angle)
    for row in load(cache/'model.json'):
        if row[0]!=bid: continue
        ring=np.array(row[7][0]).reshape(-1,2)
        print(row[:5],np.stack(local(*ring.T),axis=1).round(2).tolist())
    elev=Terrain()
    h=np.load(cache/'surface.npy',mmap_mode='r')
    u,v=np.meshgrid(np.arange(xmin,xmax,.5),np.arange(zmin,zmax,.5))
    i,j=world(u,v)
    h=h[np.floor((j+2304)*2).astype(int),np.floor((i+2304)*2).astype(int)]
    h=ndimage.median_filter(np.where(h<0,ndimage.maximum_filter(h,3),h),3)
    print("peak",round(float(h.max()),2))
    if bid:
        print('common heights',Counter(np.rint(h[h>elev(x,z)+6]).astype(int).tolist()).most_common(15))
        m=4
        print('v/u', ''.join(f'{q:4}' for q in range(xmin,xmax,m)))
        for n in range(0,h.shape[0],2*m):
            print(f'{zmin+n//2:3}', ''.join(f'{int(np.median(h[n:n+4,p:p+4])+.5):4}' for p in range(0,h.shape[1],2*m)))
    else:
        for offset in (0,-15,15):
            print('ground traverse at v',offset,[(t,round(elev(*world(t,offset)),2)) for t in range(xmin,xmax,5)])


def verify():
    """Use the project's Playwright install to check the running, integrated scene."""
    subprocess.run(['node','--input-type=module','-'], cwd=root, check=True, text=True, input=r"""
import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
for (const [engine,width,height] of [[chromium,1280,800],[webkit,390,844],[webkit,844,390]]) {
 const browser=await engine.launch(engine===chromium?{channel:'chrome',headless:true}:{})
 try {
  const page=await browser.newPage({viewport:{width,height},hasTouch:engine===webkit,isMobile:engine===webkit})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(process.env.APP||'http://127.0.0.1:5178')
  await page.waitForFunction(()=>window.bk?.land.loaded>0,null,{timeout:30000})
  const result=await page.evaluate(()=>{
   const {nav,place,streets,scene}=window.bk
   const check=(name,[a,b],length,yaw,minRise)=>{
    place(a,b,1.72,yaw,0)
    // Drive the same controller as the W/S bindings, in repeatable 9.5 cm increments.
    const n=Math.ceil(length/.095),dt=length/(n*3.33),start=nav.pos.clone()
    const stats={name,length,minRise,rise:0,largestStep:0,maxEyeChange:0,invalid:0,progressError:0,returnError:0}
    for (const key of ['KeyW','KeyS']) {
     const origin=nav.pos.clone()
     nav.keys.add(key)
     for (let i=0;i<n;i++) {
      const y=nav.pos.y
      nav.step(dt)
      stats.largestStep=Math.max(stats.largestStep,Math.abs(nav.pos.y-y))
      if (!nav.fits(nav.pos.x,nav.pos.z,nav.pos.y,true))stats.invalid++
      stats.maxEyeChange=Math.max(stats.maxEyeChange,Math.abs(nav.h-1.72))
     }
     nav.keys.delete(key)
     if (key==='KeyW') stats.rise=nav.pos.y-origin.y
     const moved=Math.hypot(nav.pos.x-origin.x,nav.pos.z-origin.z)
     stats.progressError=Math.max(stats.progressError,Math.abs(moved-length))
    }
    stats.returnError=nav.pos.distanceTo(start)
    return stats
   }
   const pos=(x,z,u,v,deg)=>{
    const a=deg*Math.PI/180
    return [x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
   }
   return {
    count:scene.getObjectByName('Civic and cultural landmarks').children.length,
    walks:[
     // The crypt occupies the center of the middle flight. Check both flanks.
     ...[-9.15,-4.7,4.7,9.15].map(d=>check('Fort Greene flights '+d,pos(631.29,-87.68,-112,d,43.83),91,133.83,14)),
     check('Borough Hall portico',pos(-617,-195,0,-30,4),12,184,3),
     ...[-2,-1,0,1,2].map(i=>check('BAM entrance '+(i+3),pos(444,473,.44-i*7.6,-5.5,-8.63),4.35,171.37,.5)),
     check('Monument plinth',pos(631.29,-87.68,0,13,41.08),9,41.08,1),
     check('Approach to park destination',[610,-51],17,0,.25),
     check('One Hanson entry',pos(447,608,0,36,-6.28),4.35,-6.28,.025),
     check('Fort Greene visitor center',pos(698.37,-136.44,0,11,41.08),3.75,41.08,.15)
    ],
    shaftSolid:streets.solid(631.29,-87.68,34),cryptSolid:streets.solid(577.28,-139.54,23.3),landing:nav.nearest(610,-68)
   }
  })
  assert.deepEqual(errors,[])
  assert.equal(result.count,6)
  assert.equal(result.shaftSolid,true)
  assert.equal(result.cryptSolid,true)
  assert.deepEqual(result.landing,[610,-68])
  console.log(engine.name(),width,height)
  for (const test of result.walks) {
   console.log(test.name,'travel',test.length,'rise',test.rise.toFixed(3),'max step',test.largestStep.toFixed(3))
   assert.equal(test.invalid,0)
   assert.ok(test.rise>test.minRise)
   assert.ok(test.largestStep<.29 && test.maxEyeChange<.0001)
   assert.ok(test.returnError<.01 && test.progressError<.01)
  }
 } finally {await browser.close()}
}
""")


if __name__=='__main__':
    if '--verify' in sys.argv:
        verify()
    else:
        for name in sys.argv[1:2] or sites:
            inspect(name,'--ortho' in sys.argv)
