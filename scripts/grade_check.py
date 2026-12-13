"""Evaluate the generated street frontages against the prepared and corrected DEM.
Run after terrain dem, city and street. Positive values are uphill looking
out from the facade. This is a screen for implausible slopes, not a survey.
"""
from geo import *
from terrain import Terrain

def audit(surface):
    frontages=[]
    for t in load(cache/'street-model.json').values():
        for i,x,z,u,v,w in t['a']:
            length=math.hypot(u-x,v-z)
            if w>2.5 or length<.01:continue
            dx=-(v-z)/length
            dz=(u-x)/length
            rise=[]
            for f in [.15,.30,.5,.70,.85]:
                X=x+(u-x)*f
                Z=z+(v-z)*f
                rise.append(surface(X+dx*5,Z+dz*5)-surface(X,Z))
            frontages.append((i,float(np.median(rise)),round(x,2),round(z,2)))
    return frontages

if __name__=='__main__':
    base=Terrain()
    base.a=np.load(cache/'before-grade.npy')
    clean=Terrain()
    model=load(cache/'model.json')
    result={'distanceM':5,'samplesPerFront':5,'units':'metres'}
    for name,surface in [('before',base),('after',clean)]:
        entries=audit(surface)
        deltas=np.array([v[1] for v in entries])
        result[name]=dict(count=len(entries),riseAbove1=int((deltas>1).sum()),riseAbove1_5=int((deltas>1.5).sum()),
                          fallAbove1=int((deltas<-1).sum()),fallAbove1_5=int((deltas<-1.5).sum()))
        if name=='after':
            result['remaining']= [dict(bin=model[i][0],street=model[i][8],x=x,z=z,riseM=round(r,3))
                                  for i,r,x,z in entries if abs(r)>1]
    print(json.dumps(result,indent=2))
    write(root/'docs/grade-check.json',result)
