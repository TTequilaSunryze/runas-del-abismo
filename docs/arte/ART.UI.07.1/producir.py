"""Símbolos compactos del HUD, con tres capas y exportación Pixelorama."""
import argparse
import importlib.util
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('fuentes', HERE.parent / 'ART.UI.06.1/producir.py')
base = importlib.util.module_from_spec(spec)
sys.dont_write_bytecode = True
spec.loader.exec_module(base)


def make(name, pixelorama):
    layers = [Image.new('RGBA',(16,16)) for _ in range(3)]
    a,b,c = map(ImageDraw.Draw,layers)
    def poly(pts,color): a.polygon(pts,fill=color,outline=base.INK)
    def line(pts,color,width=1): b.line(pts,fill=color,width=width)
    def light(pts): c.line(pts,fill=base.LIGHT)
    if name == 'vida':
        poly([(1,4),(3,2),(6,2),(8,4),(10,2),(13,2),(15,4),(15,8),(8,15),(1,8)],base.RED)
        line([(3,4),(3,7),(8,12)],'#e88783'); light([(4,3),(5,3)])
    elif name == 'pa':
        poly([(8,1),(14,6),(14,10),(8,15),(2,10),(2,6)],'#4c99bd')
        line([(8,3),(5,7),(9,7),(7,12),(12,6)],base.LIGHT)
        c.point((4,5),fill='#b0e8ef')
    elif name == 'pm':
        poly([(5,1),(11,1),(10,7),(12,10),(15,11),(15,14),(2,14),(1,11),(4,8)],base.GREEN)
        line([(5,3),(9,3),(5,6),(9,6)],base.LIGHT); line([(3,12),(13,12)],base.INK)
    elif name == 'escudo':
        poly([(8,1),(14,3),(14,10),(8,15),(2,10),(2,3)],base.IRON)
        line([(8,3),(12,5),(12,9),(8,13)],base.GOLD); line([(8,3),(4,5),(4,9),(8,13)],base.STEEL)
        line([(8,5),(8,10)],base.LIGHT); line([(6,7),(10,7)],base.LIGHT)
    elif name == 'bolsa':
        poly([(5,1),(11,1),(10,5),(14,9),(15,13),(12,15),(4,15),(1,13),(2,9),(6,5)],base.BRONZE)
        line([(5,5),(11,5)],base.LIGHT,2); line([(4,8),(3,12),(5,13)],base.GOLD)
    elif name == 'senal':
        poly([(3,1),(5,1),(5,3),(14,3),(14,10),(5,8),(5,15),(3,15)],base.BRONZE)
        line([(5,3),(13,3),(13,6),(5,6)],base.GOLD); light([(4,2),(4,13)])
    elif name == 'libro':
        poly([(1,3),(6,2),(8,4),(10,2),(15,3),(15,13),(10,12),(8,14),(6,12),(1,13)],base.BRONZE)
        line([(2,4),(6,4),(7,5),(7,11),(2,10)],base.LIGHT,2); line([(9,5),(10,4),(13,4),(13,10),(9,11)],base.LIGHT,2)
    elif name == 'reloj':
        poly([(5,1),(11,1),(14,4),(14,11),(11,14),(5,14),(2,11),(2,4)],base.BRONZE)
        line([(5,3),(11,3),(12,10),(9,12),(4,11),(4,5)],base.STEEL); line([(8,4),(8,8),(11,9)],base.LIGHT)
    elif name == 'ojo':
        poly([(1,8),(4,4),(8,2),(12,4),(15,8),(12,12),(8,14),(4,12)],base.IRON)
        line([(3,8),(6,5),(10,5),(13,8),(10,11),(6,11),(3,8)],base.GOLD,2); b.rectangle((6,6,9,10),fill=base.GREEN); c.point((8,7),fill=base.LIGHT)
    elif name == 'salir':
        poly([(2,1),(10,1),(10,3),(13,3),(13,15),(2,15)],base.BRONZE)
        line([(4,3),(9,3),(9,13),(4,13),(4,3)],base.STEEL); line([(8,8),(14,8),(11,5)],base.LIGHT); line([(14,8),(11,11)],base.LIGHT)
    elif name == 'mapa':
        poly([(1,3),(5,1),(10,3),(14,1),(14,13),(10,15),(5,13),(1,15)],base.LIGHT)
        line([(5,2),(5,13)],base.BRONZE); line([(10,4),(10,14)],base.BRONZE); line([(3,8),(6,6),(9,10),(12,7)],base.RED)
    base.export_project(layers,HERE/f'hud_art_{name}.pxo',base.OUT/f'hud_art_{name}.png',pixelorama)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pixelorama'); args = parser.parse_args()
    with ThreadPoolExecutor(max_workers=2) as pool:
        list(pool.map(lambda name: make(name,args.pixelorama), ['vida','pa','pm','escudo','bolsa','senal','libro','reloj','ojo','salir','mapa']))
