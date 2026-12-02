"""Fuentes PXO v8 de iconos del mapa y exportación con Pixelorama 1.2.4.

Las formas se dibujan sobre la cuadrícula nativa, sin escalado ni antialias.
Las tres capas independientes permiten retocar cada pieza en Pixelorama.
"""
import argparse
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = ROOT / 'public/icons'
SIZE = (32, 32)
INK = '#15121c'
IRON = '#52505a'
SHADE = '#25202b'
GOLD = '#d4a45e'
BRONZE = '#795532'
LIGHT = '#f0dfc0'
STEEL = '#a4a0a5'
RED = '#ae494c'
GREEN = '#70b099'
VIOLET = '#9b7bbd'


def icon(kind):
    layers = [Image.new('RGBA', SIZE) for _ in range(3)]
    a, b, c = map(ImageDraw.Draw, layers)
    def poly(points, fill=IRON, edge=INK):
        a.polygon(points, fill=fill, outline=edge)
    def rect(box, fill=IRON):
        a.rectangle(box, fill=fill, outline=INK)
    def line(points, fill=GOLD, width=1):
        b.line(points, fill=fill, width=width)
    def glint(points, fill=LIGHT):
        c.line(points, fill=fill)
    def cross(x, y, color=GOLD):
        c.line([(x-2,y),(x+2,y)], fill=color)
        c.line([(x,y-2),(x,y+2)], fill=color)

    if kind == 'combat':
        # Espadas cruzadas: filos anchos y guardas de bronce.
        for mirror in (False, True):
            def tr(points): return [(31-x if mirror else x,y) for x,y in points]
            poly(tr([(4,3),(10,5),(24,21),(27,20),(29,23),(24,27),(22,25),(19,29),(15,26),(19,22),(5,9)]), STEEL)
            line(tr([(6,5),(21,21)]), LIGHT)
            line(tr([(18,23),(24,17)]), BRONZE, 2)
            line(tr([(23,24),(26,27)]), GOLD, 2)
    elif kind == 'elite':
        poly([(16,2),(22,6),(26,5),(28,11),(26,23),(16,30),(6,23),(4,11),(6,5),(10,6)], BRONZE)
        poly([(16,6),(24,10),(23,22),(16,26),(9,22),(8,10)], SHADE)
        poly([(10,13),(13,8),(19,8),(22,13),(22,20),(19,24),(13,24),(10,20)], STEEL)
        b.rectangle((11,15,14,17),fill=INK); b.rectangle((18,15,21,17),fill=INK)
        line([(14,22),(18,22)], INK); glint([(11,12),(15,9),(18,9)])
        cross(16, 5)
    elif kind == 'boss':
        poly([(3,3),(9,8),(12,5),(16,2),(20,5),(23,8),(28,3),(26,15),(24,23),(20,27),(20,30),(12,30),(12,27),(8,23),(6,15)], BRONZE)
        poly([(8,11),(12,8),(20,8),(24,12),(23,21),(19,25),(19,28),(13,28),(13,25),(9,21)], LIGHT)
        b.polygon([(10,15),(14,16),(15,19),(11,19)],fill=INK); b.polygon([(22,15),(18,16),(17,19),(21,19)],fill=INK)
        b.rectangle((15,21,17,23),fill=INK); line([(13,26),(19,26)], BRONZE)
        glint([(4,4),(7,10)], GOLD); glint([(27,4),(24,10)], GOLD); cross(16,5,RED)
    elif kind == 'event':
        poly([(4,13),(7,8),(11,4),(21,4),(25,8),(28,13),(25,25),(21,28),(11,28),(7,25)], SHADE)
        line([(5,13),(10,7),(14,5),(21,5),(26,12)], BRONZE,2)
        poly([(11,10),(14,7),(20,7),(23,10),(23,14),(21,17),(17,19),(17,22),(14,22),(14,18),(20,13),(20,11),(14,11),(14,14),(10,14)], VIOLET)
        rect((14,24,17,27),LIGHT); glint([(13,10),(16,8),(20,8)])
    elif kind == 'rest':
        poly([(6,25),(24,21),(28,25),(10,29)],BRONZE); poly([(7,21),(26,25),(24,29),(5,25)],BRONZE)
        poly([(9,23),(5,17),(10,12),(11,17),(14,10),(17,3),(21,11),(21,15),(25,11),(27,18),(24,23),(20,25),(12,25)],RED)
        b.polygon([(11,22),(10,18),(15,16),(17,10),(21,17),(23,21),(20,24),(14,24)],fill=GOLD)
        c.polygon([(15,23),(14,20),(18,15),(20,20),(18,23)],fill=LIGHT)
    elif kind == 'shop':
        poly([(11,3),(21,3),(19,9),(25,15),(28,23),(25,28),(7,28),(4,23),(7,15),(13,9)],BRONZE)
        line([(12,5),(17,7),(20,5)], GOLD,2); line([(10,11),(21,11)], LIGHT,2)
        b.ellipse((9,15,23,26),fill=INK); b.ellipse((10,15,22,25),fill=GOLD)
        line([(16,17),(16,23)],BRONZE,2); glint([(12,18),(14,16),(18,16)])
    elif kind == 'treasure':
        poly([(4,14),(7,7),(10,5),(22,5),(27,9),(29,14),(29,27),(3,27),(3,15)],BRONZE)
        rect((5,16,27,25),SHADE); line([(5,14),(27,14)], GOLD,2)
        line([(8,7),(8,26)], GOLD,2); line([(24,7),(24,26)], GOLD,2)
        rect((13,13,19,21),GOLD); b.rectangle((15,16,17,19),fill=INK); glint([(10,7),(20,7)])
    elif kind == 'shrine':
        poly([(16,2),(23,8),(25,19),(27,25),(27,29),(5,29),(5,25),(7,19),(9,8)],IRON)
        poly([(16,6),(21,12),(21,22),(11,22),(11,12)],SHADE)
        b.polygon([(16,9),(20,15),(16,21),(12,15)],fill=GREEN); cross(16,15,LIGHT)
        line([(8,25),(23,25)], GOLD,2); glint([(10,9),(16,4),(20,8)], STEEL)
    elif kind == 'forge':
        poly([(3,11),(29,11),(25,18),(19,20),(19,25),(24,25),(24,29),(8,29),(8,25),(13,25),(13,20),(7,18)],IRON)
        line([(4,12),(27,12)],STEEL,2); line([(12,26),(21,26)],STEEL)
        poly([(10,3),(17,3),(19,6),(16,10),(13,8),(7,15),(4,12),(10,6)],BRONZE); glint([(11,4),(16,4)],GOLD)
        cross(23,6, GOLD); c.point((27,3),fill=LIGHT)
    elif kind == 'altar':
        poly([(5,12),(27,12),(27,17),(23,20),(22,26),(26,26),(26,29),(6,29),(6,26),(10,26),(9,20),(5,17)],IRON)
        line([(6,13),(26,13)],STEEL,2); line([(12,23),(20,23)],BRONZE)
        poly([(16,2),(20,8),(19,12),(13,12),(12,8)],RED); glint([(16,4),(15,8)],LIGHT)
        cross(16,21,GOLD)
    elif kind == 'cage':
        poly([(16,2),(23,6),(27,12),(27,25),(24,29),(8,29),(5,25),(5,12),(9,6)],BRONZE)
        poly([(16,6),(23,12),(23,25),(9,25),(9,12)],SHADE)
        b.ellipse((12,11,20,19),fill=STEEL); b.rectangle((12,18,20,24),fill=IRON)
        for x in (11,16,21): line([(x,9),(x,25)],GOLD,2)
        line([(6,25),(26,25)], GOLD,2); glint([(15,4),(20,7)])
    elif kind == 'sangre':
        poly([(16,2),(20,9),(25,15),(27,21),(24,27),(20,30),(12,30),(7,26),(5,21),(7,15),(12,9)],RED)
        b.polygon([(16,7),(20,15),(22,21),(19,26),(13,26),(10,22),(11,17)],fill='#672b3c')
        glint([(14,10),(10,17),(9,21)],LIGHT); cross(17,21,RED)
    elif kind == 'vault':
        poly([(5,10),(11,4),(21,4),(27,10),(27,28),(5,28)],IRON)
        poly([(8,11),(13,7),(19,7),(24,11),(24,26),(8,26)],SHADE)
        line([(7,11),(12,6),(20,6),(25,11)], STEEL,2)
        b.ellipse((10,11,22,23),fill=BRONZE,outline=GOLD)
        b.rectangle((13,16,19,20),fill=LIGHT); b.rectangle((15,13,17,17),fill=LIGHT); c.point((16,18),fill=INK)
        glint([(7,26),(24,26)],STEEL)
    return layers


NAMES = ['combat','elite','boss','event','rest','shop','treasure','shrine','forge','altar','cage','sangre','vault']


def make(kind, pixelorama):
    name = f'mapa_{kind}'
    export_project(icon(kind), HERE / f'{name}.pxo', OUT / f'{name}.png', pixelorama)


def export_project(layers, pxo, png, pixelorama):
    size = layers[0].size
    composite = Image.new('RGBA', size)
    for layer in layers: composite.alpha_composite(layer)
    info = dict(pixelorama_version='1.2.4-stable', pxo_version=8, size_x=size[0], size_y=size[1],
                layers=[dict(name=n, locked=False, visible=True, type=0, opacity=1) for n in ('Silueta','Material','Luz')],
                frames=[dict(duration=1,cels=[dict(opacity=1) for _ in layers])])
    with ZipFile(pxo, 'w', ZIP_DEFLATED) as z:
        z.writestr('data.json', json.dumps(info))
        for i, layer in enumerate(layers, 1): z.writestr(f'image_data/frames/1/layer_{i}',layer.tobytes())
        z.writestr('image_data/final_images/1',composite.tobytes())
    subprocess.run([pixelorama,'--headless','--quit','--','--size','--framecount','--export','-o',str(png),str(pxo)],check=True,capture_output=True,timeout=60)
    with Image.open(png) as result:
        assert result.size == size and result.convert('RGBA').tobytes() == composite.tobytes(), pxo
    print(f'{pxo.stem}: PXO de 3 capas, PNG Pixelorama cotejado', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pixelorama')
    args = parser.parse_args()
    with ThreadPoolExecutor(max_workers=2) as pool:
        list(pool.map(lambda kind: make(kind,args.pixelorama), NAMES))
