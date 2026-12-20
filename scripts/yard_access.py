"""Authored visitor circuits in local metres. These are game routes only.

Anchors follow the NYC street centrelines (inkn-q76z) on the campus and
the gaps in the perimeter survey. The paths guide walking and shuttle
travel without limiting free movement.
"""
from geo import data, write, np, LineString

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
    # Navy St and Flushing Avenue returns stay behind both public sidewalks.
    west=[[315,-1645],[276,-1465],[236,-1356],[258,-1235],[242,-1182],[204,-1153],
          [232,-1089],[228,-1029],[223.15,-973.77],[222.52,-960.37],[216,-820],[223,-817],
          [689.62,-791.97],[700.42,-791.48],[934,-778.9]]
    route=sands[:-1]+paulding[::-1]+kent[1:]
    lines=[sands,market,paulding,kent,clinton,cumberland,dock,dry]
    shuttle=smooth(market[:-1]+paulding[:-1])
    print('Yard route',round(LineString(route).length),'m, shuttle',round(LineString(shuttle).length),'m')
    write(data/'yardAccess.json',dict(route=route,shuttle=shuttle,lines=lines,west=west))

if __name__=='__main__':
    main()
