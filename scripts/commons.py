"""Compile the Commons trace and audit the walkable layout. See docs/COMMONS.md."""
import argparse
import json
import math
import numpy as np
from geo import Point, Polygon, box, LineString, cache, data, features, load, out, root, write
from terrain import Terrain

# Metres along and across Myrtle. Controls traced in the 2024 OTI ortho.
origin = np.array([-262., -368.])
axes = np.array([[.999060556, .043336], [-.043336, .999060556]])
beds = [[-62.85,-50.8],[-44.48,-11.33],[1.84,26.48],[47.16,70.61],[88.35,134.3]]
# [start, end, station, type], 0 paired back-to-back, 1 common table, 2 short lounge
furniture = [
    [.12,4.9,11.55,2],[8.76,20.79,9.72,1],[26.36,29.42,9.86,0],
    [44.32,47.39,9.86,0],[52.99,64.98,9.88,1],[69.04,73.81,11.62,2],
    [.08,4.91,47.49,2],[15.92,27.9,45.65,0],[46.0,57.92,45.65,0],[69.13,73.85,47.59,2]
]
lawns = [[[0.,13.52],[33.23,13.52],[7.43,41.13],[0.,41.13]],
         [[40.12,13.52],[73.65,13.52],[73.65,40.18],[66.67,40.18]]]
poles = [[u,v] for u in (-4.38,79.) for v in (3.35,14,25,36,47.5)]
poles += [[u,v] for u in (5.97,23.8,49.81,67.56) for v in (4.7,49.71)]
poles += [[u,60.24] for l,r in beds for u in np.linspace(l+1.82,r-1.82,math.ceil((r-l)/11))]
poles += [[u,67.72] for l,r in beds for u in np.linspace(l+1.92,r-1.92,math.ceil((r-l)/14))]
poles = np.round(poles,2).tolist()

def world(u,v):
    return origin+np.array([u,v])@axes

def build():
    old = np.array([p[:2] for p in load(cache/'tree-model.json')])
    h = Terrain()
    surface = np.load(cache/'surface.npy',mmap_mode='r')
    plaza = next(g for g,p in features('plazas') if g.contains(Point(-267,-346)))
    outline = np.round((np.array(plaza.simplify(.12).exterior.coords[:-1])-origin)@axes.T,2).tolist()
    walk = Polygon(outline)
    blocks = [box(l,59.03,r,68.89) for l,r in beds]
    for l,r,v,t in furniture:
        d = [.83,1.13,1.51][t]
        blocks.append(box(l,v-d,r,v+d))
    for i,b in enumerate(blocks):
        assert walk.contains(b)
        assert all(b.distance(k)>1.2 for k in blocks[i+1:])
    intersections = 0
    for route in load(out/'paths.json'):
        line = LineString(route)
        if plaza.intersects(line):
            intersections += 1
            local = LineString((np.array(route)-origin)@axes.T)
            assert min(local.distance(k) for k in blocks)>.32, 'Walking route meets a seat or planter'
    streets = sorted({p['stname_label'] for g,p in features('streets') if g.intersects(plaza)})
    existing = [tuple(xz) for xz in old if plaza.contains(Point(*xz))]
    # The facade piers follow edges of the city's ground shells. Report lengths
    # so the attachment points can be reviewed when the source is refreshed.
    faces = {3000274:[1],3000265:[0,1],3348771:[6,5],3255603:[7]}
    frontage = {}
    for row in load(cache/'model.json'):
        if row[0] in faces and row[9]:
            ring = np.array(row[7][0]).reshape(-1,2)
            edges = np.linalg.norm(np.roll(ring,-1,axis=0)-ring,axis=1)
            frontage[str(row[0])] = np.round(edges[faces[row[0]]],2).tolist()
    assert len(frontage)==4 and min(min(v) for v in frontage.values())>25
    for a,b in [((-69,54.91),(136,54.91)),((36.9,72.),(36.9,-14.4)),((-9.,-9.),(-9.,101.))]:
        path = LineString([a,b])
        assert walk.contains(path) and min(path.distance(k) for k in blocks)>2.
    tree_rows = []
    peaks = []
    def tree(u,v,scale=1):
        x,z = world(u,v)
        i = round((x+2304)*2)
        j = round((z+2304)*2)
        height = np.percentile(surface[j-3:j+4,i-3:i+4],91)-h(x,z)
        if height<3.45:
            return
        assert walk.buffer(-.43).contains(Point(u,v))
        assert math.hypot(*min(((u-p,v-q) for p,q in poles),key=lambda a:math.hypot(*a)))>.55
        assert min(k.distance(Point(u,v)) for k in blocks[len(beds):])>.74
        assert min(np.linalg.norm(old-[x,z],axis=1))>1.8
        # DBH proxy for the winter canopy generator. Constrain crown width in dense rows.
        gauge = round(float(np.clip((height-2.4)**2/5.3*scale,4.2,18.9)),1)
        tree_rows.append([round(float(u),2),round(float(v),2),gauge])
        peaks.append(float(height))
    # The two clipped grass panels, gravel grove and Myrtle islands have distinct grids.
    for u in (26.12,32.7,39.33,45.97,52.6,59.21,65.87):
        tree(u,4.1,.94)
    for i in range(17):
        tree(2.01+4.386*i,16.72,.63)
    for u in (2.08,71.43):
        for v in (20.94,25.48,30.28,35.17,39.67,43.76):
            tree(u,v,.59)
    for i,n in enumerate([4,6,8,10,12]):
        v = 21.12+4.61*i
        for j in range(n):
            tree(36.83+(j-(n-1)*.5)*4.34,v,.62)
    for u in (8.14,12.18,16.36,20.64,25.06,29.36,33.61,40.1,44.4,48.62,52.96,57.32,61.6,65.9):
        tree(u,42.36,.72)
    for u in (8.1,14.34,20.6,26.9,33.1,40.4,46.7,52.74,59.36,65.8):
        tree(u,49.11,.76)
    for u in (-11.56,84.13):
        for v in (-6.1,2.,10.4,17.8,25.32,32.86,40.47,47.61):
            tree(u,v,.69)
    for (l,r),n in zip(beds,[2,6,4,4,8]):
        for u in np.linspace(l+3.85,r-3.85,n):
            for v in [61.41,66.57]:
                tree(u,v,.53)
    for i,(u,v,_) in enumerate(tree_rows):
        assert all(math.hypot(u-a,v-b)>2.85 for a,b,_ in tree_rows[i+1:])
    for u,v in poles:
        assert walk.contains(Point(u,v))
    all_grades = [h(*world(x,y)) for x,y in outline+[[u,v] for u,v,_ in tree_rows]+poles]
    report = dict(areaM2=round(plaza.area,1),traceM2=round(walk.area,1),minGrade=round(min(all_grades),2),
                  maxGrade=round(max(all_grades),2),inferredTrees=len(tree_rows),
                  crownReturnsM=np.round(np.percentile(peaks,[0,50,100]),2).tolist(),
                  planters=len(beds),plantingFrontM=round(sum(r-l for l,r in beds),2),
                  furnitureRuns=len(furniture),luminaires=len(poles),routeIntersections=intersections,
                  borderingWalks=streets,existingTreeRecords=len(existing),distinctExistingTreePoints=len(set(existing)),
                  facadeLengthsM=frontage)
    return dict(origin=origin.tolist(),axis=axes[0].tolist(),outline=outline,beds=beds,lawns=lawns,
                furniture=furniture,poles=poles,trees=tree_rows),report

if __name__=='__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--write',action='store_true',help='Update data/commons.json')
    ap.add_argument('--report',action='store_true',help='Update evidence/commons-survey.json')
    args = ap.parse_args()
    model,stats = build()
    dest = data/'commons.json'
    if args.write:
        write(dest,model)
    if load(dest)!=model:
        raise SystemExit('Commons plan has changed. Review, then run with --write.')
    if args.report:
        (root/'evidence'/'commons-survey.json').write_text(json.dumps(stats,indent=2)+'\n')
    print(json.dumps(stats,indent=2))
