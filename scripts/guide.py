"""Make a linked pictorial index of the actual viewer captures. Run after tests/scenes.mjs."""
from pathlib import Path
import argparse
import json
import re
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab import rl_config
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "evidence"
OUTPUT = ROOT / "output" / "pdf" / "Brooklyn-guide.pdf"
INDEX = json.loads((EVIDENCE / "logs/trace.json").read_text())["poses"]
URLS = {title: f"http://127.0.0.1:4178/{frag}" for title, frag in re.findall(
    r"\[([^\]]+)\]\((?:https://brooklyn-explorer-3bhkj\.vercel\.app|http://127\.0\.0\.1:4178)/(#[a-z0-9-]+)\)",
    (ROOT / "docs/PLACES.md").read_text())}
# Order the views as outings. Each number refers to an existing camera in the city.
SECTIONS = [
    ("City Point", "Stand on Albee Square, then look up from Fleet Street.",
     [(0, "The square between City Point and the bank."),
      (2, "Look for the revolving door under the glass canopy."),
      (36, "Trace the silver roof back down to the podium."),
      (24, "Tap the bank to hide the sidewalk shed."),
      (37, "Find the bank dome at the foot of 9 DeKalb."),
      (33, "Look up the white frame from Willoughby Street.")]),
    ("Flatbush & Fulton", "Find the clock below the red letters, then follow Fulton Mall west.",
     [(18, "The vertical sign and clock above the crossing."),
      (35, "Step back to see the restaurant beside the bank."),
      (15, "The theater marquee wraps around the corner."),
      (32, "Follow the bronze grid up from the pale base."),
      (13, "Look along the shopfronts from the sidewalk."),
      (40, "Board a bus at Hoyt Street for a ride along Fulton.")]),
    ("Civic center", "Walk from the old storefronts to the steps of Borough Hall.",
     [(30, "Find the green arched windows below the glass."),
      (46, "A quieter view from the benches and winter trees."),
      (14, "Face the portico from the plaza at the foot of the steps."),
      (31, "Follow the arched windows to the corner tower."),
      (34, "The Brooklyn War Memorial across the lawn."),
      (1, "Look back across Downtown from above the roofs.")]),
    ("Fort Greene", "Start at the top of the park. Head south toward the clock tower.",
     [(3, "The Prison Ship Martyrs’ Monument from the path."),
      (42, "The hospital entrance across DeKalb Avenue."),
      (41, "Look above the doors for the carved school name."),
      (16, "Spot the golden dome above the opera house."),
      (17, "Orbit the clock faces and stepped roofline."),
      (28, "The curved glass corner across the crosswalk.")]),
    ("From the arena to the Heights", "Look for the shift from broad avenues to narrow brownstone streets.",
     [(29, "Look up into the rust-colored canopy."),
      (4, "Follow the iron railings along Bergen Street."),
      (38, "Find the bell tower on Pacific Street."),
      (10, "A line of brick houses and stoops on Strong Place."),
      (39, "Follow the curve of the path by Verandah Place."),
      (5, "Look down Montague Street toward the river.")]),
    ("The Promenade & piers", "Look out over the East River, then descend to the ferry landing.",
     [(6, "Follow the railing along the bluff."),
      (25, "Find One World Trade Center across the water."),
      (47, "Look out past the piers toward the harbor."),
      (20, "Study the shape of Brooklyn Bridge Park from above."),
      (9, "See the bridge tower from the timber landing."),
      (49, "White walls, green trim and a small lookout tower.")]),
    ("Below Brooklyn Bridge", "Watch the ferry cross the river, then climb to the bridge walkway.",
     [(50, "Walk down the sloping ramp to the floating pier."),
      (48, "Board LUNCH BOX for a view from the top deck."),
      (8, "Look through the stone arches from the boardwalk."),
      (43, "The winter rink in the shadow of the bridge."),
      (19, "The carousel inside its glass pavilion."),
      (23, "Look for the four clock faces above the warehouses.")]),
    ("DUMBO & Vinegar Hill", "Line up the blue bridge between the warehouses on Washington Street.",
     [(22, "Orbit the curved terraces above the bridge approach."),
      (7, "Look past the brick piers toward the steel tower."),
      (21, "The Manhattan Bridge framed by two warehouses."),
      (44, "Walk into the vaulted space under the bridge."),
      (45, "A winter market between the tents on the plaza."),
      (11, "Look up at the cornices along Hudson Avenue.")]),
    ("Manhattan Bridge", "Follow the span to Canal Street. Finish high above both bridges.",
     [(12, "Painted shopfronts on Concord Street."),
      (26, "See the blue trusses from above the water."),
      (51, "A view through the fence from the narrow path."),
      (52, "The arch and curved colonnades at the far end."),
      (27, "Turn back toward Brooklyn across the East River.")]),
]

W, H = 552, 806
M = 27
DARK, TEXT, SUB, BLUE = "#132532", "#192A37", "#465B66", "#1358A4"
RULE, PAPER = "#B8C7CE", "#FAF9F5"
BOLD, REG, FACE, ITALIC = "Helvetica-Bold", "Helvetica", "Times-Roman", "Times-Italic"
rl_config.useA85 = 0  # Keep the original JPEG data for inspection at full resolution.


def build(output=OUTPUT):
    output.parent.mkdir(exist_ok=True, parents=True)
    c = canvas.Canvas(str(output), pagesize=(W, H), pageCompression=1, invariant=1)
    c.setTitle("Brooklyn Explorer | 53 places")
    c.setAuthor("Brooklyn Explorer")
    c.setSubject("A clickable guide to the local 3D reconstruction, December 13, 2026")

    def box(x, y, w, h, color):
        c.setFillColor(HexColor(color))
        c.rect(x, H - y - h, w, h, stroke=0, fill=1)

    def line(x, y, x2, y2, color=RULE, sw=.55):
        c.setLineWidth(sw)
        c.setStrokeColor(HexColor(color))
        c.line(x, H - y, x2, H - y2)

    def words(x, y, s, font=REG, size=10, color=TEXT, right=False, limit=None):
        width = stringWidth(s, font, size)
        if right:
            x -= width
        if x < 0 or x + width > W or (limit and width > limit):
            raise ValueError((s, width, limit))
        c.setFillColor(HexColor(color))
        c.setFont(font, size)
        c.drawString(x, H - y, s)
        return x + width

    def arrow(x, y, color=BLUE, side=7):
        line(x, y, x + side, y - side, color, 1.15)
        line(x, y - side, x + side, y - side, color, 1.15)
        line(x + side, y, x + side, y - side, color, 1.15)

    def rect(x, y, w, h):
        return x, H - y - h, x + w, H - y

    def jump(key, x, y, w, h):
        c.linkRect("", key, rect(x, y, w, h), relative=0, thickness=0)

    def picture(n, x, y, w):
        h = w * 5 / 8
        files = list(EVIDENCE.glob(f"final-{n:02d}-*.jpg"))
        if len(files) != 1:
            raise ValueError((n, files))
        c.drawImage(str(files[0]), x, H - y - h, w, h)
        return y + h

    def page(key, title):
        c.bookmarkPage(key)
        c.addOutlineEntry(title, key, level=0)
        box(0, 0, W, H, PAPER)

    page("contents", "Start exploring")
    words(M, 32, "53 VIEWS  /  NINE OUTINGS", BOLD, 9, BLUE)
    words(W-M, 32, "DECEMBER 13, 2026", BOLD, 9, SUB, True)
    line(M, 43, W-M, 43)
    x = words(M-1, 99, "Brooklyn", FACE, 66, DARK)
    words(x+14, 99, "Explorer", ITALIC, 66, DARK)
    picture(1, 0, 119, W)
    jump("s1", 0, 119, W, 345)
    words(M, 498, "Choose a starting point", FACE, 25)
    words(M, 519, "Build and start the local viewer as shown in the README. On a Mac with a built copy,", REG, 11.5)
    words(M, 535, "double-click Open Brooklyn.command. Choose an outing and click a picture to enter.", REG, 11.5)
    for i, (title, _, _) in enumerate(SECTIONS, start=1):
        x, y = M + (i-1)//5 * 255, 564 + (i-1)%5 * 33
        line(x, y, x+243, y)
        words(x, y+21, f"{i:02d}", BOLD, 10, BLUE)
        words(x+26, y+21, title, BOLD, 11.2, TEXT, limit=202)
        arrow(x+233, y+20)
        jump(f"s{i}", x, y, 243, 33)
    line(M, 729, W-M, 729)
    line(M+255, 696, W-M, 696)
    words(M+255, 717, "On iPhone, tap the place name at top left.", ITALIC, 11.2, SUB)
    words(M, 752, "All views are renders from a reconstruction. Some buildings and finishes are estimated.", REG, 10, SUB)
    words(M, 768, "The picture links use the local server on this Mac at 127.0.0.1, port 4178.", REG, 10, SUB)
    x = words(M, 784, "Aerial imagery © City of New York, ", REG, 9, SUB)
    right = words(x, 784, "NYC OTI", BOLD, 9, BLUE)
    c.linkURL("https://finder.nyc.gov/nyc-lib/tiles/index.html", rect(x, 774, right-x, 13), thickness=0)
    x = words(right, 784, ", March 2024, reprojected and color adjusted. ", REG, 9, SUB)
    right = words(x, 784, "CC BY 4.0", BOLD, 9, BLUE)
    c.linkURL("https://creativecommons.org/licenses/by/4.0/", rect(x, 774, right-x, 13), thickness=0)
    words(right, 784, ". See docs/SOURCES.md.", REG, 9, SUB)
    c.showPage()

    for section, (title, subtitle, stops) in enumerate(SECTIONS, start=1):
        page(f"s{section}", title)
        words(M, 32, f"BROOKLYN EXPLORER     /     {section:02d}", BOLD, 9, BLUE)
        words(W-M, 32, "Click a picture to enter the scene", ITALIC, 12, SUB, True)
        line(M, 43, W-M, 43)
        words(M-1, 85, title, FACE, 34, DARK, limit=W-2*M)
        words(M, 108, subtitle, REG, 11, SUB, limit=W-2*M)
        for j, (n, description) in enumerate(stops):
            x, y = M + (j%2)*255, 131 + j//2*207
            name = INDEX[n]["name"]
            end = picture(n, x, y, 243)
            words(x, end + 17.5, name, BOLD, 12, TEXT, limit=221)
            arrow(x+233, end+16.5)
            words(x, end + 32.5, description, REG, 9.4, SUB, limit=243)
            c.linkURL(URLS[name], rect(x, y, 243, end+37-y), relative=0, thickness=0)
        if section == 9:
            x, y = M+255, 545
            box(x, y, 243, 151.875, DARK)
            words(x+16, y+27, "At the controls", FACE, 19, "#FFFFFF")
            for k, (key, action) in enumerate([
                ("W A S D", "Move, drag to look"),
                ("1   2   3", "Walk, fly, orbit"),
                ("E   Q", "Rise or descend in flight"),
                ("P   B", "Places or bookmark"),
                ("R   Z", "City Point, then undo"),
            ]):
                words(x+16, y+51+20*k, key, BOLD, 10, "#AFD9FF")
                words(x+82, y+51+20*k, action, REG, 10.5, "#FFFFFF")
            words(x, y+171, "In Places, choose Routes for a guided walk or flight.", REG, 9.4, SUB, limit=243)
            words(x, y+185, "Try Last Light for a 90-second photo outing.", REG, 9.4, SUB, limit=243)
        line(M, 754, W-M, 754)
        words(M, 780, "Contents", BOLD, 10, BLUE)
        jump("contents", M, 758, 87, 37)
        words(W/2+12, 780, f"{section+1} / 10", REG, 10, SUB, True)
        nxt = section%9 + 1
        words(W-M, 780, "Next outing" if section != 9 else "Back to City Point", BOLD, 10, BLUE, True)
        jump(f"s{nxt}", W-150, 758, 150-M, 37)
        c.showPage()
    c.save()
    verify(output)


def verify(path):
    doc = PdfReader(path)
    assert len(doc.pages) == 10
    unique = []
    for page_no, p in enumerate(doc.pages):
        places = [] if page_no == 0 else SECTIONS[page_no-1][-1]
        links = [a.get_object() for a in p["/Annots"]]
        launches = [a for a in links if "/A" in a and a["/A"]["/URI"].startswith("http://127.0.0.1:4178/")]
        if page_no == 0:
            assert {a["/A"]["/URI"] for a in links if "/A" in a} == {
                "https://finder.nyc.gov/nyc-lib/tiles/index.html",
                "https://creativecommons.org/licenses/by/4.0/"}
        assert len(launches) == len(places)
        for (n, _), a in zip(places, launches):
            target = a["/A"]["/URI"]
            title = INDEX[n]["name"]
            assert target == URLS[title]
            assert title in p.extract_text()
            unique.append(target)
        for a in links:
            if "/Dest" in a:
                assert a["/Dest"][0].idnum in [d.indirect_reference.idnum for d in doc.pages]
    assert len(unique) == len(set(unique)) == len(URLS) == len(INDEX) == 53
    print("Verified", len(unique), "viewer links and", len(doc.pages), "pages in", path.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=OUTPUT, help="Destination for the linked PDF")
    build(parser.parse_args().out)
