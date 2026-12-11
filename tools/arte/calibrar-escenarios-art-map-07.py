#!/usr/bin/env python3
"""ART.MAP.07.4 — Configuración táctica de los quince escenarios de las Zonas 2–4 → src/game/stageZones.ts.

    python3 -I tools/arte/calibrar-escenarios-art-map-07.py [--revision DIR]

Fuente única de la calibración: este archivo describe cada escenario en píxeles de su ilustración y genera el catálogo
TypeScript (que no se edita a mano). Por escenario:
  - `grid`: origen y rombo de casilla (ancho, alto) obtenidos con `ajustar-rejilla.py` sobre las juntas del pavimento;
    en suelos de juntas regulares la casilla coincide con la losa; en empedrados y tierra se usa ≈100 px con la pendiente
    medida.
  - `floor` y `holes`: contorno pisable y zonas que no se pisan (agua, lava, grietas, estrados).
  - `blocks`: huellas en el suelo de los obstáculos físicos (polígonos); son obstáculo las casillas cuyo centro cae dentro.
  - `heroes`/`enemies`: punto de la ilustración alrededor del cual se toman las casillas libres más cercanas.
  - `occluders`: silueta (polígono) recortada de la ilustración y punto de su base (su casilla da la profundidad);
    `base=None` = primer plano, siempre delante.
  - `lights`: resplandores aditivos (x, y, radio, intensidad, «r,g,b»).
Con `--revision DIR` dibuja además, por escenario, la rejilla, el pavimento, los obstáculos, los inicios y los oclusores
sobre la ilustración (`DIR/<id>.jpg`), para revisar la calibración.
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
HUD_768 = 643  # corte del HUD (83,8 % de la altura), como MAX_Y_768
WARN: set[str] = set()

ZONE_KINDS = {1: ['lobo', 'arana', 'tejedora'], 2: ['sabueso', 'ceniciento', 'piromante'], 3: ['vacio', 'ojo', 'larva']}

S: list[dict] = [
    # ------------------------------------------------------------------ Zona 2 — El Bosque Corrompido
    dict(id='bosque_claro', zone=1, const='CLARO', name='El Claro de las Raíces',
         doc='claro empedrado entre troncos colosales y arcos góticos en ruinas; centro despejado (normal y élite)',
         grid=((690, 492.5), 102, 50),
         floor=[(330, 250), (600, 232), (900, 240), (1010, 290), (1060, 380), (1060, 470), (1010, 520), (960, 600), (880, 640), (500, 640),
                (420, 600), (300, 560), (280, 420), (290, 300)],
         blocks=[],
         heroes=(450, 545), enemies=(880, 345),
         occluders=[dict(id='arcos góticos', base=None, poly=[(1036, 480), (1050, 462), (1080, 452), (1110, 462), (1140, 450), (1180, 452), (1210, 440), (1250, 445), (1290, 470), (1376, 460), (1376, 768), (1036, 768)]),
                    dict(id='pilar caído', base=None, poly=[(458, 598), (478, 585), (500, 592), (510, 640), (515, 700), (512, 768), (470, 768), (468, 700), (460, 640)]),
                    dict(id='pilar inclinado', base=None, poly=[(872, 622), (900, 605), (915, 620), (935, 700), (945, 768), (905, 768), (895, 700), (880, 660)]),
                    dict(id='pilar roto', base=None, poly=[(962, 668), (985, 655), (1003, 665), (1003, 768), (962, 768)])], lights=[(120, 380, 90, .12, '150,230,120'), (480, 250, 70, .1, '150,230,120'), (1280, 520, 80, .1, '150,230,120'), (700, 80, 220, .07, '120,220,150')],
         decor=['setas luminosas', 'raíces planas', 'cascotes'], fog=(0.08, '70,120,90'), motes=False),
    dict(id='bosque_hondonada', zone=1, const='HONDONADA', name='La Hondonada Pútrida',
         doc='tierra y losas entre charcas de savia que no se pisan; favorece la distancia y la movilidad (normal)',
         grid=((901.2, 468.6), 100, 49),
         floor=[(200, 430), (300, 330), (420, 290), (600, 280), (850, 290), (900, 380), (1100, 430), (1130, 470), (1050, 490), (800, 520),
                (760, 560), (600, 610), (560, 643), (420, 643), (400, 600), (260, 580), (190, 520)],
         holes=[[(285, 330), (330, 312), (560, 318), (590, 360), (560, 395), (420, 400), (300, 390)]],
         blocks=[dict(id='pata izquierda del arco', poly=[(870, 395), (930, 395), (930, 440), (870, 440)]),
                 dict(id='pata derecha del arco', poly=[(1020, 390), (1100, 390), (1100, 440), (1020, 440)]),
                 dict(id='ruinas de la izquierda', poly=[(295, 500), (350, 485), (360, 530), (305, 545)])],
         heroes=(450, 560), enemies=(960, 440),
         occluders=[dict(id='arco en ruinas', base=(1000, 405), poly=[(866, 300), (880, 285), (905, 272), (930, 262), (950, 228), (975, 212), (1010, 215), (1040, 240), (1060, 280), (1080, 330), (1085, 405), (1015, 408), (1012, 330), (1005, 270), (985, 255), (968, 262), (960, 290), (960, 405), (866, 405)]),
                    dict(id='columna delantera', base=None, poly=[(428, 578), (450, 575), (456, 590), (456, 655), (468, 665), (468, 695), (412, 695), (414, 665), (426, 655)])], lights=[(130, 260, 110, .14, '90,230,200'), (480, 200, 90, .12, '90,230,200'), (750, 180, 90, .12, '90,230,200'), (1300, 240, 120, .12, '210,230,120'), (120, 640, 100, .12, '90,230,200'), (1000, 560, 180, .06, '80,200,170')],
         decor=['charcas de savia', 'setas luminosas', 'juncos'], fog=(0.14, '60,140,120'), motes=False),
    dict(id='bosque_templo', zone=1, const='TEMPLO', name='El Templo Engullido',
         doc='nave de un templo devorado por el bosque; el altar y su escalinata quedan fuera (normal, élite)',
         grid=((707.6, 496.6), 100, 49.4),
         floor=[(300, 420), (430, 330), (560, 300), (900, 300), (960, 420), (1100, 480), (1260, 560), (1270, 640), (470, 640), (400, 600),
                (280, 560), (250, 470)],
         blocks=[dict(id='árbol de la columnata', poly=[(920, 400), (1060, 410), (1060, 480), (930, 470)])],
         heroes=(560, 590), enemies=(760, 360),
         occluders=[dict(id='árbol', base=(1000, 466), poly=[(950, 140), (990, 130), (1010, 180), (1030, 260), (1045, 360), (1060, 420), (1065, 470), (1000, 470), (930, 465), (940, 420), (960, 360), (965, 260), (955, 190)]),
                    dict(id='columna izquierda', base=(242, 572), poly=[(226, 462), (242, 455), (262, 462), (262, 540), (272, 548), (272, 572), (212, 572), (214, 545), (226, 538)]),
                    dict(id='columna delantera', base=None, poly=[(431, 578), (448, 573), (461, 580), (461, 640), (472, 648), (472, 668), (416, 668), (418, 648), (430, 640)])], lights=[(330, 200, 140, .16, '190,80,230'), (760, 120, 200, .06, '120,220,150'), (1250, 690, 80, .1, '200,230,120')],
         decor=['raíces', 'losas rotas', 'estatuas cubiertas de musgo'], fog=(0.08, '70,120,90'), motes=False),
    dict(id='bosque_nido', zone=1, const='NIDO', name='El Nido de la Tejedora',
         doc='claro de tierra entre troncos envueltos en telarañas (normal, élite)',
         grid=((718.7, 442.4), 100, 50),
         floor=[(300, 400), (420, 320), (560, 300), (820, 300), (950, 360), (1010, 420), (1120, 480), (1200, 540), (1200, 640), (560, 640),
                (450, 600), (330, 560), (280, 480)],
         blocks=[dict(id='tronco caído con telarañas', poly=[(320, 520), (440, 480), (460, 515), (340, 555)], sight=False),
                 dict(id='tronco caído', poly=[(730, 585), (850, 550), (865, 590), (745, 620)], sight=False)],
         heroes=(520, 600), enemies=(860, 380),
         occluders=[dict(id='tronco delantero', base=None, poly=[(300, 560), (330, 540), (365, 560), (375, 640), (380, 768), (290, 768), (292, 640)]),
                    dict(id='tocón con telarañas', base=(1160, 505), poly=[(1143, 395), (1158, 378), (1172, 372), (1182, 380), (1182, 505), (1140, 505)])], lights=[(760, 120, 220, .06, '130,210,160'), (120, 690, 70, .1, '200,230,120'), (1260, 690, 70, .1, '200,230,120')],
         decor=['telarañas', 'capullos', 'huesos'], fog=(0.1, '80,120,100'), motes=False),
    dict(id='bosque_corazon', zone=1, const='CORAZON_BOSQUE', name='El Corazón del Bosque',
         doc='explanada en abanico ante el árbol-madre (jefe y élite); el árbol y sus raíces quedan fuera',
         grid=((709.2, 532.1), 100, 48),
         floor=[(130, 420), (250, 350), (420, 330), (560, 335), (850, 335), (1050, 330), (1150, 380), (1250, 450), (1260, 640), (120, 640),
                (100, 500)],
         blocks=[],
         heroes=(690, 600), enemies=(690, 380),
         occluders=[dict(id='menhir izquierdo', base=(258, 345), poly=[(234, 220), (248, 200), (262, 203), (276, 220), (280, 330), (290, 345), (236, 350), (232, 330)]),
                    dict(id='menhir derecho', base=(1058, 330), poly=[(1036, 200), (1052, 182), (1066, 190), (1078, 215), (1080, 320), (1090, 330), (1032, 335), (1030, 310)]),
                    dict(id='cristales', base=(1272, 455), poly=[(1243, 400), (1268, 393), (1284, 354), (1298, 360), (1305, 410), (1300, 455), (1245, 455)])], lights=[(690, 140, 200, .22, '190,80,240'), (80, 400, 90, .14, '180,90,240'), (1280, 410, 90, .14, '180,90,240'), (300, 290, 80, .1, '180,90,240'), (1000, 290, 80, .1, '180,90,240'), (120, 450, 70, .1, '150,230,120')],
         decor=['círculo rúnico', 'cristales violeta', 'setas'], fog=(0.08, '90,70,130'), motes=False),
    # ------------------------------------------------------------------ Zona 3 — Las Ruinas de Ceniza
    dict(id='ceniza_plaza', zone=2, const='PLAZA', name='La Plaza Calcinada', size=(1344, 756),
         doc='gran plaza enlosada entre escalinatas y braseros (normal, élite)',
         grid=((694.6, 580.2), 106, 51.4),
         floor=[(150, 400), (300, 330), (480, 300), (620, 290), (850, 300), (1000, 350), (1100, 360), (1160, 400), (1200, 500), (1344, 560), (1344, 640), (0, 640), (0, 560), (110, 470)],
         blocks=[dict(id='muro bajo derruido', poly=[(590, 330), (760, 270), (790, 300), (620, 375)], sight=False),
                 dict(id='brasero sobre pedestal', poly=[(850, 340), (930, 340), (930, 370), (850, 370)]),
                 dict(id='columna rota', poly=[(380, 450), (440, 450), (440, 480), (380, 480)]),
                 dict(id='cristal', poly=[(920, 460), (990, 460), (990, 490), (920, 490)])],
         heroes=(430, 610), enemies=(960, 400),
         occluders=[dict(id='columna rota', base=(415, 478), poly=[(396, 395), (410, 388), (428, 394), (430, 440), (440, 455), (442, 478), (390, 478), (388, 455), (396, 440)]),
                    dict(id='brasero sobre pedestal', base=(905, 370), poly=[(862, 320), (895, 282), (935, 300), (945, 335), (945, 358), (905, 372), (862, 355)]),
                    dict(id='cristal', base=(955, 478), poly=[(934, 440), (950, 428), (960, 425), (972, 450), (975, 475), (935, 478)])], lights=[(275, 335, 110, .2, '255,140,60'), (493, 240, 110, .2, '255,140,60'), (897, 300, 120, .2, '255,140,60'), (925, 210, 100, .18, '255,140,60'), (1147, 300, 100, .18, '255,140,60'), (775, 80, 120, .12, '190,90,255'), (950, 455, 80, .12, '190,90,255'), (30, 410, 90, .1, '255,90,40')],
         decor=['ceniza', 'grietas', 'cascotes'], fog=(0.06, '120,80,70'), motes=True),
    dict(id='ceniza_forja', zone=2, const='FORJA', name='La Forja de los Condenados',
         doc='nave industrial con calderas, rejillas y bancos de trabajo (normal, élite)',
         grid=((433, 685.5), 121, 60.4),
         floor=[(200, 470), (300, 380), (500, 330), (520, 240), (800, 220), (950, 260), (1050, 330), (1250, 470), (1376, 520), (1376, 640),
                (150, 640), (180, 520)],
         blocks=[dict(id='máquina de vapor', poly=[(390, 480), (560, 440), (580, 500), (410, 540)]),
                 dict(id='cajas y barriles', poly=[(730, 340), (880, 320), (900, 380), (740, 390)]),
                 dict(id='yunque y banco', poly=[(890, 460), (1030, 440), (1040, 490), (900, 500)]),
                 dict(id='torre de la grúa', poly=[(700, 600), (770, 600), (770, 640), (700, 640)]),
                 dict(id='tablones y cajas', poly=[(1040, 560), (1140, 540), (1150, 600), (1050, 610)])],
         heroes=(330, 600), enemies=(1000, 380),
         occluders=[dict(id='torre de la grúa', base=(725, 617), poly=[(697, 488), (715, 470), (722, 462), (730, 470), (748, 488), (748, 560), (760, 565), (762, 617), (688, 617), (688, 565), (697, 560)]),
                    dict(id='máquina de vapor', base=(480, 535), poly=[(390, 470), (395, 450), (440, 440), (470, 400), (500, 405), (510, 425), (560, 430), (575, 470), (575, 500), (520, 528), (470, 535), (420, 525), (392, 500)])], lights=[(400, 250, 170, .24, '255,130,50'), (90, 320, 140, .18, '255,110,40'), (130, 480, 100, .15, '255,110,40'), (60, 470, 60, .12, '190,90,255'), (1310, 465, 60, .12, '190,90,255')],
         decor=['rejillas', 'lingotes', 'herramientas'], fog=(0.05, '120,80,70'), motes=True),
    dict(id='ceniza_catedral', zone=2, const='CATEDRAL', name='La Catedral de Ceniza',
         doc='nave con bancos volcados y sarcófagos; el presbiterio elevado queda fuera (normal, élite)',
         grid=((960, 548.3), 113, 55.4),
         floor=[(0, 600), (60, 575), (150, 560), (300, 480), (450, 360), (600, 300), (750, 330), (850, 400), (1000, 460), (1150, 520), (1250, 560), (1300, 640), (0, 640)],
         blocks=[dict(id='bancos', poly=[(470, 460), (600, 430), (610, 490), (480, 510)], sight=False),
                 dict(id='sarcófago', poly=[(395, 500), (500, 500), (500, 560), (395, 560)], sight=False),
                 dict(id='estatua', poly=[(450, 370), (500, 370), (500, 395), (450, 395)]),
                 dict(id='banco del pasillo', poly=[(710, 560), (790, 560), (790, 600), (710, 600)], sight=False),
                 dict(id='sarcófago delantero', poly=[(570, 625), (640, 625), (640, 660), (570, 660)], sight=False)],
         heroes=(330, 600), enemies=(800, 430),
         occluders=[dict(id='estatua', base=(476, 418), poly=[(462, 320), (470, 303), (482, 302), (488, 320), (488, 375), (500, 385), (502, 418), (450, 418), (450, 385), (460, 375)]),
                    dict(id='columna de la nave', base=(128, 575), poly=[(100, 300), (140, 300), (145, 560), (160, 575), (95, 575), (100, 560)])], lights=[(1110, 100, 220, .12, '200,160,255'), (300, 500, 90, .14, '255,190,110'), (130, 580, 80, .14, '255,190,110'), (620, 320, 80, .12, '255,190,110'), (1150, 500, 90, .14, '255,190,110'), (830, 310, 80, .12, '255,190,110'), (930, 220, 100, .1, '170,80,240')],
         decor=['mosaicos rúnicos', 'velas', 'cristales violeta'], fog=(0.07, '90,70,120'), motes=False),
    dict(id='ceniza_falla', zone=2, const='FALLA', name='La Falla Ardiente',
         doc='meseta de roca y losas rodeada de grietas de lava que no se pisan (normal)',
         grid=((567.5, 387), 109, 55.6),
         floor=[(330, 330), (450, 280), (700, 270), (950, 270), (1060, 320), (1100, 420), (1100, 560), (1000, 620), (800, 640), (500, 640),
                (380, 600), (320, 500)],
         blocks=[dict(id='ruinas centrales', poly=[(740, 520), (860, 450), (960, 460), (950, 520), (880, 575), (790, 575)]),
                 dict(id='pilar roto', poly=[(1025, 350), (1075, 350), (1075, 390), (1025, 390)])],
         heroes=(450, 560), enemies=(900, 330),
         occluders=[dict(id='columnas en ruinas', base=(940, 510), poly=[(858, 420), (870, 416), (880, 422), (880, 440), (895, 442), (915, 440), (930, 442), (940, 438), (950, 445), (952, 505), (930, 512), (880, 498), (858, 478)]),
                    dict(id='arco delantero', base=None, poly=[(547, 605), (570, 600), (600, 612), (645, 640), (645, 735), (547, 735)])], lights=[(400, 210, 140, .18, '255,110,40'), (920, 80, 150, .18, '255,110,40'), (90, 370, 140, .18, '255,110,40'), (1250, 400, 140, .18, '255,110,40'), (600, 740, 120, .14, '255,110,40'), (840, 230, 60, .12, '190,90,255'), (240, 120, 60, .12, '190,90,255')],
         decor=['losas quebradas', 'cristales violeta', 'ceniza'], fog=(0.05, '140,70,50'), motes=True),
    dict(id='ceniza_trono', zone=2, const='TRONO', name='El Trono Calcinado',
         doc='salón del trono (jefe y élite); el estrado y su escalinata quedan fuera del pavimento',
         grid=((578.8, 572.4), 94.5, 46.35),
         floor=[(250, 480), (420, 400), (560, 300), (780, 300), (800, 350), (950, 420), (1100, 470), (1180, 500), (1180, 560), (1050, 600),
                (950, 640), (150, 640), (140, 560)],
         blocks=[dict(id='escombros', poly=[(260, 420), (440, 420), (440, 470), (260, 470)]),
                 dict(id='columna caída', poly=[(850, 600), (1000, 555), (1065, 555), (1065, 600), (900, 640)]),
                 dict(id='brasero', poly=[(490, 310), (540, 310), (540, 345), (490, 345)]),
                 dict(id='verja rota', poly=[(130, 560), (240, 500), (255, 520), (150, 590)], sight=False)],
         heroes=(450, 600), enemies=(800, 400),
         occluders=[dict(id='pilar derecho', base=(1198, 595), poly=[(1168, 440), (1185, 430), (1215, 432), (1222, 450), (1222, 530), (1236, 540), (1236, 595), (1162, 595), (1160, 540), (1170, 530)]),
                    dict(id='columna rota delantera', base=None, poly=[(850, 585), (870, 572), (900, 578), (905, 700), (848, 700)]),
                    dict(id='pilar delantero', base=None, poly=[(1015, 525), (1035, 512), (1060, 515), (1072, 535), (1072, 610), (1085, 620), (1085, 680), (1005, 680), (1005, 620), (1015, 610)])], lights=[(660, 250, 110, .2, '255,140,60'), (515, 320, 100, .2, '255,140,60'), (80, 520, 100, .18, '255,140,60'), (1095, 560, 90, .18, '255,140,60'), (300, 120, 220, .06, '170,200,255'), (1060, 240, 90, .14, '190,90,255'), (1240, 380, 80, .12, '190,90,255')],
         decor=['alfombra quemada', 'estandartes', 'cristales violeta'], fog=(0.05, '120,80,70'), motes=True),
    # ------------------------------------------------------------------ Zona 4 — El Abismo
    dict(id='abismo_umbral', zone=3, const='UMBRAL', name='El Umbral del Abismo',
         doc='plataforma de obsidiana ante el portal; la escalinata del portal queda fuera (normal, élite)',
         grid=((590.3, 625.9), 102, 50),
         floor=[(130, 400), (300, 300), (480, 220), (640, 250), (760, 330), (850, 380), (1000, 380), (1150, 420), (1250, 480), (1250, 560),
                (1100, 620), (1000, 640), (200, 640), (100, 560), (60, 470)],
         blocks=[dict(id='muro derruido', poly=[(200, 470), (360, 400), (380, 430), (220, 500)]),
                 dict(id='pilares rotos', poly=[(520, 350), (650, 350), (650, 380), (520, 380)]),
                 dict(id='pedestal', poly=[(870, 530), (950, 530), (950, 560), (870, 560)]),
                 dict(id='cráter', poly=[(500, 520), (580, 520), (580, 560), (500, 560)])],
         heroes=(330, 600), enemies=(1000, 450),
         occluders=[dict(id='pedestal', base=(915, 578), poly=[(890, 470), (905, 452), (925, 450), (940, 460), (940, 500), (952, 510), (952, 570), (915, 580), (878, 570), (878, 505), (890, 500)]),
                    dict(id='pilares rotos', base=(590, 385), poly=[(522, 320), (540, 312), (560, 262), (575, 258), (590, 270), (610, 282), (615, 300), (630, 312), (645, 305), (658, 320), (660, 380), (522, 385)])], lights=[(960, 180, 240, .2, '110,150,255'), (1130, 80, 140, .12, '190,90,255'), (230, 310, 50, .12, '110,200,255'), (470, 690, 50, .12, '110,200,255')],
         decor=['raíces de sombra', 'runas sueltas', 'cascotes'], fog=(0.06, '70,90,160'), motes=False),
    dict(id='abismo_entranas', zone=3, const='ENTRANAS', name='Las Entrañas del Vacío',
         doc='losas agrietadas bajo la singularidad; las grietas al vacío no se pisan (normal)',
         grid=((789.9, 585.7), 115, 58.6),
         floor=[(60, 330), (200, 240), (500, 210), (1000, 210), (1250, 260), (1376, 300), (1376, 400), (1250, 420), (1250, 640), (150, 640),
                (150, 560), (60, 500)],
         holes=[[(70, 520), (180, 520), (180, 640), (70, 640)]],
         blocks=[dict(id='excrecencia del vacío', poly=[(270, 420), (470, 420), (470, 495), (270, 495)]),
                 dict(id='fragmentos flotantes', poly=[(820, 440), (940, 440), (940, 480), (820, 480)]),
                 dict(id='brote de sombra', poly=[(1000, 300), (1160, 300), (1160, 340), (1000, 340)])],
         heroes=(450, 600), enemies=(900, 300),
         occluders=[dict(id='excrecencia del vacío', base=(365, 498), poly=[(275, 365), (300, 380), (320, 330), (330, 290), (355, 272), (395, 275), (410, 300), (395, 340), (400, 360), (430, 370), (455, 380), (470, 420), (455, 470), (400, 498), (320, 498), (270, 470), (262, 420)]),
                    dict(id='fragmentos flotantes', base=(880, 482), poly=[(810, 380), (840, 345), (880, 340), (925, 355), (950, 400), (950, 470), (880, 482), (810, 470)])], lights=[(690, 80, 240, .12, '200,90,255'), (890, 400, 110, .14, '150,140,255'), (130, 570, 100, .12, '110,120,255'), (1300, 470, 100, .12, '110,120,255')],
         decor=['grietas violeta', 'fragmentos de obsidiana'], fog=(0.05, '110,70,160'), motes=False),
    dict(id='abismo_santuario', zone=3, const='DISTORSION', name='El Santuario de la Distorsión',
         doc='explanada rúnica ante la pirámide escalonada, que queda fuera del pavimento (normal, élite)',
         grid=((858.5, 513), 97.5, 48.75),
         floor=[(40, 520), (250, 420), (450, 330), (500, 400), (700, 420), (830, 360), (950, 330), (1150, 420), (1376, 520), (1376, 640),
                (40, 640)],
         blocks=[dict(id='obelisco', poly=[(290, 440), (390, 440), (390, 490), (290, 490)]),
                 dict(id='obelisco caído', poly=[(220, 470), (300, 470), (300, 500), (220, 500)]),
                 dict(id='cristales', poly=[(1060, 500), (1160, 500), (1160, 550), (1060, 550)], sight=False)],
         heroes=(450, 600), enemies=(1000, 420),
         occluders=[dict(id='obelisco', base=(350, 478), poly=[(322, 240), (345, 195), (368, 235), (380, 420), (398, 440), (398, 478), (300, 478), (305, 440), (325, 420)]),
                    dict(id='obelisco caído', base=(265, 500), poly=[(228, 400), (250, 392), (285, 440), (300, 495), (262, 500), (232, 450)])], lights=[(640, 120, 220, .14, '190,90,255'), (720, 300, 120, .12, '150,120,255'), (420, 600, 120, .1, '110,150,255'), (1110, 520, 80, .12, '190,90,255')],
         decor=['inscripciones rúnicas', 'cristales de obsidiana'], fog=(0.05, '90,70,170'), motes=False),
    dict(id='abismo_prision', zone=3, const='PRISION', name='La Prisión de los Olvidados',
         doc='plataforma con pilares rúnicos y cadenas; el borde derrumbado no se pisa (normal, élite)',
         grid=((602.5, 623.5), 127, 62.8),
         floor=[(30, 400), (230, 300), (470, 220), (600, 230), (800, 300), (1000, 380), (1150, 450), (1300, 500), (1300, 540), (1000, 560),
                (850, 600), (750, 640), (0, 640), (0, 450)],
         blocks=[dict(id='pilar rúnico', poly=[(200, 440), (350, 440), (350, 490), (200, 490)]),
                 dict(id='pilar rúnico del fondo', poly=[(470, 360), (620, 360), (620, 410), (470, 410)]),
                 dict(id='ancla encadenada', poly=[(840, 520), (900, 520), (900, 560), (840, 560)], sight=False)],
         heroes=(400, 600), enemies=(900, 400),
         occluders=[dict(id='pilar rúnico', base=(280, 488), poly=[(222, 95), (250, 78), (300, 78), (338, 95), (338, 400), (348, 420), (348, 488), (212, 488), (212, 420), (222, 400)]),
                    dict(id='pilar rúnico del fondo', base=(555, 300), poly=[(505, 0), (615, 0), (615, 230), (625, 240), (625, 300), (480, 300), (480, 240), (505, 230)])], lights=[(930, 120, 200, .16, '255,60,90'), (280, 250, 120, .14, '200,90,255'), (560, 140, 120, .14, '200,90,255'), (1050, 700, 180, .12, '255,60,80')],
         decor=['cadenas', 'losas rotas'], fog=(0.05, '120,60,110'), motes=False),
    dict(id='abismo_corazon', zone=3, const='CORAZON_ABISMO', fig=1.12, name='El Corazón del Abismo',
         doc='gran explanada rúnica bajo el remolino (jefe y élite); los círculos son decorativos',
         grid=((687.5, 536.9), 87, 37.8),
         floor=[(180, 400), (250, 310), (400, 220), (700, 200), (1000, 220), (1150, 300), (1250, 420), (1300, 480), (1300, 640), (0, 640),
                (0, 520), (100, 470)],
         blocks=[],
         heroes=(690, 610), enemies=(690, 330),
         occluders=[dict(id='cristales delanteros', base=None, poly=[(1235, 620), (1260, 610), (1280, 640), (1300, 600), (1330, 615), (1376, 600), (1376, 768), (1230, 768)])], lights=[(690, 90, 260, .16, '200,120,255'), (700, 320, 160, .1, '170,140,255'), (60, 330, 100, .14, '200,90,255'), (1320, 360, 100, .14, '200,90,255'), (1300, 690, 100, .12, '200,90,255')],
         decor=['círculos rúnicos', 'grietas de energía', 'cristales'], fog=(0.05, '110,70,170'), motes=False),
]


def lattice(g):
    (ox, oy), w, h = g
    return ox, oy, w / 2, h / 2


def center(g, i, j):
    ox, oy, a, b = lattice(g)
    return ox + (i + .5) * a + (j + .5) * -a, oy + (i + .5) * b + (j + .5) * b


def cell_of(g, x, y):
    ox, oy, a, b = lattice(g)
    dx, dy = x - ox, y - oy
    # x = a (i - j), y = b (i + j)
    s, d = dy / b, dx / a
    return math.floor((s + d) / 2), math.floor((s - d) / 2)


def inside(poly, x, y):
    hit = False
    for k in range(len(poly)):
        (xi, yi), (xj, yj) = poly[k], poly[k - 1]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            hit = not hit
    return hit


def resolve(st):
    g, H = st['grid'], st.get('size', (1376, 768))[1]
    cut = round(H * HUD_768 / 768)
    walk = []
    for i in range(-40, 41):
        for j in range(-40, 41):
            cx, cy = center(g, i, j)
            if cy <= cut and inside(st['floor'], cx, cy) and not any(inside(h, cx, cy) for h in st.get('holes', [])) \
                    and f'{i},{j}' not in st.get('exclude', []):
                walk.append((i, j))
    walkset = set(walk)
    blocks = []
    for b in st['blocks']:
        cells = [f'{i},{j}' for i, j in walk if inside(b['poly'], *center(g, i, j))]
        if not cells:
            WARN.add(f"{st['id']}: el obstáculo «{b['id']}» no cubre ninguna casilla pisable")
            continue
        blocks.append({**b, 'cells': cells})
    blocked = {c for b in blocks for c in b['cells']}
    free = [(i, j) for i, j in walk if f'{i},{j}' not in blocked]
    # Un único pavimento conexo (4 vecinos, como el movimiento del motor): los fragmentos sueltos que deja el contorno
    # (una casilla entre una charca y el borde, por ejemplo) se excluyen; nadie podría llegar a ellos.
    comps, seen, fset = [], set(), set(free)
    for c in free:
        if c in seen:
            continue
        comp, todo = [], [c]
        seen.add(c)
        while todo:
            i, j = todo.pop()
            comp.append((i, j))
            for n in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                if n in fset and n not in seen:
                    seen.add(n)
                    todo.append(n)
        comps.append(comp)
    if len(comps) > 1:
        main = max(comps, key=len)
        loose = [c for comp in comps if comp is not main for c in comp]
        st.setdefault('exclude', [])
        st['exclude'] = sorted(set(st['exclude']) | {f'{i},{j}' for i, j in loose})
        return resolve(st)

    def nearest(pt, n, avoid=()):
        tx, ty = pt
        cand = sorted((p for p in free if f'{p[0]},{p[1]}' not in avoid), key=lambda p: (math.dist(center(g, *p), (tx, ty)), p))
        return [f'{i},{j}' for i, j in cand[:n]]

    heroes = nearest(st['heroes'], 6)
    kinds = ZONE_KINDS[st['zone']]
    enemies = [{'kind': k, 'at': c} for k, c in zip(kinds, nearest(st['enemies'], 3, heroes))]
    occ = []
    for o in st['occluders']:
        anchor = None
        if o.get('base') is not None:
            i, j = cell_of(g, *o['base'])
            if (i, j) not in walkset:
                # la base cae fuera del pavimento: la casilla pisable más cercana a la base
                i, j = min(walk, key=lambda p: math.dist(center(g, *p), o['base']))
            anchor = f'{i},{j}'
        occ.append({'id': o['id'], 'anchor': anchor, 'poly': o['poly']})
    return {'walk': walk, 'blocks': blocks, 'heroes': heroes, 'enemies': enemies, 'occluders': occ, 'free': len(free)}


def ts_pts(pts):
    return '[' + ', '.join(f'[{x:g}, {y:g}]' for x, y in pts) + ']'


def generate() -> str:
    out = ['/**',
           ' * ART.MAP.07 — Escenarios ilustrados de las Zonas 2, 3 y 4 (cinco por zona; el quinto de cada zona es el del jefe).',
           ' *',
           ' * ARCHIVO GENERADO por `tools/arte/calibrar-escenarios-art-map-07.py` (fuente única de la calibración): no se edita a',
           ' * mano. Misma descripción que las salas de las Catacumbas (`stages.ts`): rejilla calibrada sobre las juntas del',
           ' * pavimento, contorno pisable y agujeros (agua, lava, grietas), obstáculos, inicios, oclusores recortados de la propia',
           ' * ilustración y luces, en píxeles de la imagen original. La figura se escala con la casilla (`figFor`), como en la',
           ' * Zona 1. No hay mecánicas ambientales: el agua, la lava y el vacío sólo son casillas que no se pisan.',
           ' */',
           "import { figFor, maxCenterYFor, UI_SAFE, type StageDef } from './stageKit';",
           '']
    names = []
    zone_titles = {1: 'Zona 2 — El Bosque Corrompido', 2: 'Zona 3 — Las Ruinas de Ceniza', 3: 'Zona 4 — El Abismo'}
    last_zone = None
    for st in S:
        if st['zone'] != last_zone:
            out += ['// ' + '-' * 117, f"// {zone_titles[st['zone']]}", '// ' + '-' * 117, '']
            last_zone = st['zone']
        r = resolve(st)
        (ox, oy), w, h = st['grid']
        size = st.get('size', (1376, 768))
        c = st['const']
        names.append(c)
        out.append(f"const {c}_GRID: StageDef['grid'] = {{ origin: [{ox:g}, {oy:g}], u: [{w / 2:g}, {h / 2:g}], v: [{-w / 2:g}, {h / 2:g}] }};")
        out.append(f"/** {st['name']}: {st['doc']}. {len(r['walk'])} casillas pisables, {r['free']} libres. */")
        out.append(f'const {c}: StageDef = {{')
        out.append(f"  id: '{st['id']}', zone: {st['zone']}, name: '{st['name']}', image: 'stages/{st['id']}/{st['id']}.jpg',")
        fig = f"{st['fig']}" if st.get('fig') else f'figFor({c}_GRID.u)'
        out.append(f"  size: [{size[0]}, {size[1]}], reference: [1920, 1080], figureScale: {fig}, grid: {c}_GRID,")
        out.append(f"  floor: {ts_pts(st['floor'])},")
        if st.get('holes'):
            out.append('  holes: [' + ', '.join(ts_pts(h) for h in st['holes']) + '],')
        out.append(f"  maxCenterY: maxCenterYFor({size[1]}),")
        out.append(f"  exclude: {json.dumps(st.get('exclude', []))},".replace('"', "'"))
        out.append('  uiSafe: { ...UI_SAFE },')
        out.append('  blocks: [')
        for b in r['blocks']:
            cells = ', '.join(f"'{k}'" for k in b['cells'])
            out.append(f"    {{ id: '{b['id']}', cells: [{cells}], movement: true, sight: {'true' if b.get('sight', True) else 'false'} }},")
        out.append('  ],')
        out.append(f"  decor: [{', '.join(repr(d) for d in st['decor'])}],")
        out.append(f"  heroes: [{', '.join(repr(k) for k in r['heroes'])}],")
        out.append('  enemies: [' + ', '.join(f"{{ kind: '{e['kind']}', at: '{e['at']}' }}" for e in r['enemies']) + '],')
        out.append('  occluders: [')
        for o in r['occluders']:
            anchor = 'null' if o['anchor'] is None else f"'{o['anchor']}'"
            out.append(f"    {{ id: '{o['id']}', anchor: {anchor}, poly: {ts_pts(o['poly'])} }},")
        out.append('  ],')
        out.append('  lights: [')
        for x, y, rr, a, rgb in st['lights']:
            out.append(f"    {{ at: [{x}, {y}], r: {rr}, a: {a}, rgb: '{rgb}' }},")
        out.append('  ],')
        fog, rgb = st['fog']
        out.append(f"  ambience: {{ motes: {'true' if st['motes'] else 'false'}, fog: {fog}, fogRgb: '{rgb}' }},")
        out.append('};')
        out.append('')
    out.append('/** Los quince escenarios, en orden de zona; el quinto de cada zona es el del jefe. */')
    out.append('export const ZONE_STAGES: readonly StageDef[] = [')
    for k in range(0, len(names), 5):
        out.append('  ' + ', '.join(names[k:k + 5]) + ',')
    out.append('];')
    return '\n'.join(out).replace("'", "'") + '\n'


def review(dirpath: Path) -> None:
    from PIL import Image, ImageDraw
    dirpath.mkdir(parents=True, exist_ok=True)
    for st in S:
        r = resolve(st)
        g = st['grid']
        im = Image.open(REPO / f"public/stages/{st['id']}/{st['id']}.jpg").convert('RGBA')
        ov = Image.new('RGBA', im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        ox, oy, a, b = lattice(g)
        P = lambda i, j: (ox + (i - j) * a, oy + (i + j) * b)
        blocked = {c for bl in r['blocks'] for c in bl['cells']}
        for i, j in r['walk']:
            k = f'{i},{j}'
            d.polygon([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], outline=(80, 255, 120, 220),
                      fill=(255, 60, 60, 120) if k in blocked else (60, 255, 120, 26))
        d.line(st['floor'] + [st['floor'][0]], fill=(255, 230, 0, 220), width=2)
        for h in st.get('holes', []):
            d.line(h + [h[0]], fill=(0, 160, 255, 230), width=2)
        for bl in st['blocks']:
            d.line(bl['poly'] + [bl['poly'][0]], fill=(255, 80, 80, 255), width=1)
        for o in r['occluders']:
            d.line([tuple(p) for p in o['poly']] + [tuple(o['poly'][0])], fill=(255, 0, 255, 255), width=2)
            if o['anchor']:
                i, j = map(int, o['anchor'].split(','))
                d.polygon([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], outline=(255, 0, 255, 255))
        for n, k in enumerate(r['heroes']):
            cx, cy = center(g, *map(int, k.split(',')))
            d.ellipse((cx - 9, cy - 9, cx + 9, cy + 9), fill=(40, 120, 255, 230))
            d.text((cx - 3, cy - 6), str(n + 1), fill=(255, 255, 255, 255))
        for e in r['enemies']:
            cx, cy = center(g, *map(int, e['at'].split(',')))
            d.ellipse((cx - 9, cy - 9, cx + 9, cy + 9), fill=(255, 40, 40, 230))
        for x, y, rr, al, rgb in st['lights']:
            d.ellipse((x - rr * .3, y - rr * .3, x + rr * .3, y + rr * .3), outline=tuple(map(int, rgb.split(','))) + (200,))
        out = Image.alpha_composite(im, ov).convert('RGB')
        ImageDraw.Draw(out).text((8, 8), f"{st['id']}  pisables {len(r['walk'])}  libres {r['free']}  capacidad {int(r['free'] * .2)}", fill=(255, 255, 0))
        out.save(dirpath / f"{st['id']}.jpg", quality=88)


if __name__ == '__main__':
    (REPO / 'src/game/stageZones.ts').write_text(generate(), encoding='utf-8')
    if '--revision' in sys.argv:
        review(Path(sys.argv[sys.argv.index('--revision') + 1]))
    for st in S:
        r = resolve(st)
        print(f"{st['id']:18} pisables {len(r['walk']):3}  libres {r['free']:3}  capacidad {int(r['free'] * .2):2}  héroes {' '.join(r['heroes'])}")
    for w in sorted(WARN):
        print('AVISO', w)
    if WARN and '--revision' not in sys.argv:
        raise SystemExit('calibración incompleta')
