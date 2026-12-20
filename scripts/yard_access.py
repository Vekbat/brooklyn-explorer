"""Authored visitor circuits in local metres. These are game routes only.

Anchors follow the NYC street centrelines (inkn-q76z) on the campus and
the gaps in the perimeter survey. Keep the industrial side of the line
out of the map's walk and landing search even within the coast margin.
"""
from geo import data, load, write, np, Polygon, LineString, shapely, polygons

# Gate to gate via Sands, 3rd, Morris, Paulding, Assembly and Washington.
sands=[[200,-967.8],[225,-967],[246,-967],[313,-968],[357,-960],[372,-960],
       [441,-1016],[505,-1069],[575,-980],[629,-913]]
market=[sands[-1],[795,-1048],[874,-955.6],[969,-952],[1125,-945],[1208,-941]]
paulding=[market[-1],[1207,-899],[1123,-902],[1056,-905],[964,-909],[828,-917],[709,-821],sands[-1]]
kent=[market[-1],[1213,-997],[1224,-1030],[1235,-1243],[1248,-1263],[1270,-1288],
      [1293,-1319],[1312,-1339],[1320,-1368],[1322,-1415],[1321,-1441],[1322,-1455],[1335,-1473]]
clinton=[paulding[2],[1121,-865],[1119,-810],[1121,-768],[1121,-757]]
cumberland=[paulding[-2],[696,-804],[694,-779]]
dock=[market[2],[927,-998],[902,-1027],[813,-1134],[804,-1156],[818,-1165]]
dry=[sands[-2],[605,-1008],[607,-1028],[668,-1154],[634,-1173],[566,-1060],[607,-1028]]

def smooth(points):
    p=np.array(points,dtype=float)
    path=[]
    for j,b in enumerate(p):
        a,c=p[j-1],p[(j+1)%len(p)]
        a=b+11*(a-b)/np.linalg.norm(a-b)
        c=b+11*(c-b)/np.linalg.norm(c-b)
        for u in np.linspace(0,1,9):
            path.append(a*(1-u)**2 + 2*b*u*(1-u) + c*u**2)
    return np.round([*path,path[0]],2).tolist()

def main():
    fence=np.array(load(data/'yardFence.json')).reshape(-1,2)
    # Navy St and Flushing Avenue returns stay behind both public sidewalks.
    west=[[315,-1645],[276,-1465],[236,-1356],[258,-1235],[242,-1182],[204,-1153],
          [232,-1089],[228,-1029],[223.15,-973.77],[222.52,-960.37],[216,-820],[223,-817],
          [689.62,-791.97],[700.42,-791.48],[934,-778.9]]
    campus=Polygon([*west[:-1],*fence,[1130,-1560],[1120,-2025],[765,-2045],[538,-1680],[319,-1680]])
    route=sands[:-1]+paulding[::-1]+kent[1:]
    lines=[sands,market,paulding,kent,clinton,cumberland,dock,dry]
    shuttle=smooth(market[:-1]+paulding[:-1])
    # The shuttle uses rounded corners rather than cutting across the curbs.
    walk=shapely.union_all([LineString(path).buffer(r,quad_segs=4,join_style='mitre',
                            mitre_limit=1.2) for path,r in zip(lines,[6.7,8,7,5.8,6,5.4,3,4.7])])
    walk=walk.union(LineString(shuttle).buffer(3,quad_segs=4)).simplify(.08)
    # Stop short of the approach to the bulkhead. Retain the complete gate
    # return, including the narrow strip between the two halves at Kent.
    walk=walk.difference(Polygon([[1170,-1460],[1314,-1458],[1314,-1400],[1160,-1410]]))
    shore=Polygon(np.array(load(data/'eastWalks.json')['zones']['Brooklyn Navy Yard'][0][0]).reshape(-1,2))
    walk=walk.difference(Polygon([[760,-1200],[848,-1026],[906,-1020],[868,-1200]]).difference(shore.buffer(-1.1)))
    assert campus.is_valid and walk.is_valid
    assert walk.covers(LineString(route)) and walk.covers(LineString(shuttle))
    # Only barrier edges separating working and open sides are drawn. The
    # old east fence and the ship berths have their own waterfront geometry.
    rails=walk.boundary.intersection(campus)
    barriers=[np.round(g.coords,2).tolist() for g in shapely.get_parts(rails) if g.length>1]
    # Fill the shoulders between old gate posts and the narrower Kent lane.
    for end in fence[28:30]:
        ties=[p for rail in barriers for p in (rail[0],rail[-1])]
        closest=min(ties,key=lambda p:np.linalg.norm(np.asarray(p)-end))
        assert np.linalg.norm(np.asarray(closest)-end)<4
        barriers.append([closest,end.tolist()])
    restricted=campus.difference(walk)
    assert not restricted.intersects(LineString(route))
    # The map shows land only. The stricter landing mask spans the slips
    # to prevent water taps snapping to inaccessible industrial piers.
    def rings(shape):
        return [[np.round(r.coords,2).flatten().tolist() for r in (p.exterior,*p.interiors)]
                for p in polygons(shape) if p.area>1]
    mapped=restricted.intersection(shore).difference(Polygon(load(data/'kentLot.json')))
    assert not mapped.intersects(LineString(shuttle))
    print('Restricted areas',len(rings(restricted)),'visitor route',round(LineString(route).length),
          'm; shuttle',round(LineString(shuttle).length),'m; barriers',round(rails.length),'m')
    write(data/'yardAccess.json',dict(route=route,shuttle=shuttle,lines=lines,rails=barriers,
          west=west,restricted=rings(restricted),mapped=rings(mapped)))

if __name__=='__main__':
    main()
