"""Optional edition artwork. Run after build.py with Pillow and Georgia/Arial installed."""
import json
import math
import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent
data = json.loads((root / '_site/index-data.json').read_bytes())
rows = [dict(zip(data['fields'], r)) for r in data['countries']]
world, grid = json.loads((root / 'world.json').read_bytes())
out = root / 'figures'
out.mkdir(exist_ok=True)
fonts = Path(os.getenv('GLI_FONTS', 'C:/Windows/Fonts'))
scale = 3


def draw(index, title, palette, ink, accent, paper):
    score, rank = index+'_score', index+'_rank'
    values = {r['iso3']: r[score] for r in rows if r[score] is not None}
    ordered = sorted(values.values())
    cuts = [ordered[math.floor(len(ordered)*i/6)] for i in range(1, 6)]
    leaders = sorted((c[rank], c['country'], c[score]) for c in rows if c[rank])[:5]
    image = Image.new('RGB', (1600*scale, 840*scale), paper)
    page = ImageDraw.Draw(image)
    grey = '#53627a'
    line = '#ced2da'

    def pt(x, y):
        return (round(scale*x), round(scale*y))

    def text(x, y, words, size, face='arial', color=ink, anchor='ls'):
        font = ImageFont.truetype(str(fonts / (face+'.ttf')), size*scale)
        page.text(pt(x, y), words, font=font, fill=color, anchor=anchor)
        return font.getlength(words)/scale

    def rule(x1, y, x2, color=line, width=1):
        page.line([pt(x1,y),pt(x2,y)], fill=color, width=scale*width)

    # Brand and edition
    for polygon in [[(0,12),(48,0),(39,10),(5,18)],[(7,21),(36,14),(27,24),(12,27)],[(14,30),(25,27),(17,43)]]:
        page.polygon([pt(68+x,40+y) for x,y in polygon],fill=accent)
    text(131,73,'Global Liberty Index',29,'arialbd')
    text(1532,72,'EDITION  '+data['edition'],22,'arialbd',accent,'rs')
    rule(68,110,1532,ink,2)
    a,b = title.split()
    text(65,224,a,90,'georgia')
    width = text(65,322,b,90,'georgia')
    text(81+width,322,'Index',90,'georgiai',accent)
    text(70,386,str(len(rows))+' jurisdictions',30,'arial')
    text(70,460,'TOP FIVE',19,'arialbd',grey)
    text(554,460,'SCORE / 10',19,'arialbd',grey,'rs')
    rule(70,477,554,ink,2)
    for i,(place,name,val) in enumerate(leaders):
        y = 514+i*50
        text(70,y,str(place),25,'arialbd',accent)
        text(119,y,name,25)
        text(554,y,f'{val:.3f}',25,'arialbd',ink,'rs')
        if i<4:
            rule(70,y+14,554)
    # Projected Natural Earth outlines use the same coordinates as the reader.
    def worldpt(x,y):
        return pt(603+.94*x,208+.94*y)
    def pieces(s):
        for part in s.strip('M').split('M'):
            if part:
                yield [worldpt(*map(float,v.split(','))) for v in part.strip('Z').split()]
    for points in pieces(grid):
        page.line(points,fill='#d8dbe0',width=2)
    dots=[]
    for iso,(path,center) in world.items():
        fill=palette[sum(values[iso]>=v for v in cuts)] if iso in values else '#d3d4d4'
        for points in pieces(path):
            if len(points)>2:
                page.polygon(points,fill=fill,outline=paper,width=2)
        if center and iso in values:
            dots.append((worldpt(*center),fill))
    for (x,y),color in dots:
        page.ellipse((x-9,y-9,x+9,y+9),fill=color,outline=paper,width=2)
    text(896,694,'Lower',22,'arial',grey,'rs')
    for i,color in enumerate(palette):
        rule(914+48*i,686,962+48*i,color,16)
    text(1220,694,'Higher',22,'arial',grey)
    rule(1351,686,1369,'#d3d4d4',17)
    text(1381,694,'No score',22,'arial',grey)
    rule(68,760,1532,ink,2)
    text(68,807,'mycroftroark.github.io/global-liberty-index',23,'arialbd',accent)
    text(1532,807,'Relative score bands   /   Equal Earth projection',21,'arial',grey,'rs')
    image.resize((1600,840), Image.Resampling.LANCZOS).save(out / f'{index}-{data["edition"]}.png',optimize=True)


draw('global','Global Liberty',['#d5e7fa','#a8cdf8','#70a6ea','#387de0','#194fb8','#102972'],'#131e34','#1645be','#f8f8f5')
draw('youth','Youth Rights',['#f8dbc2','#f4b181','#ed8552','#d95230','#a72c2d','#671635'],'#311c26','#ae3222','#fcf6f0')
