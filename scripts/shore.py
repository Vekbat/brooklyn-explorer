"""Small local coastline for the navigation map."""
from terrain import landforms
from geo import *
from city import pack,geom
def main():
 around=box(-10300,-10300,10300,10300)
 coast=shapely.union_all([p.intersection(around) for p in ([g for g,_ in features('land')]+[g for g,_ in features('pier') if g.area>125]) if around.intersects(p)],grid_size=.1)
 pack(out/'coast.bin',[geom(g.simplify(1.7)) for g in polygons(coast) if g.area>20])
if __name__=='__main__':main()
