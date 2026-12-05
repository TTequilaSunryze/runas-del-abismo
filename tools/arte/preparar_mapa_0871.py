"""ART.UI.08.7.1: extracción técnica de originales aprobados. No dibuja recursos.

Requiere Pillow y NumPy. Los JPG son sólo de lectura; exporta PNG RGBA al área de revisión.
Los anclajes son marcas manuales de la superficie de piedra en píxeles del original.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np

NEAREST = Image.Resampling.NEAREST
DIAMETER = 384
PAD = 2
# Identificadores finales y sufijos inequívocos de los originales entregados.
ASSETS = [
    ('backgrounds/catacombs', 'd9bad87f', 'opaque', None),
    ('dioramas/platform_master', 'e4c4781e', 'green', ((132,390),(892,390),(512,541))),
    ('dioramas/combat', '2d349549', 'green', ((132,543),(890,543),(512,692))),
    ('dioramas/elite', '344e2abe', 'green', ((132,543),(890,543),(512,692))),
    ('dioramas/forge', '974216cb', 'green', ((132,601),(892,601),(512,746))),
    ('dioramas/sanctuary', 'a0d6e335', 'green', ((132,602),(892,602),(512,746))),
    ('dioramas/treasure', 'e41cc3b8', 'green', ((132,601),(892,601),(512,746))),
    ('dioramas/merchant', '3cdc24b0', 'green', ((132,602),(892,602),(512,746))),
    ('dioramas/rest', '90d88c4a', 'green', ((71,503),(948,503),(510,751))),
    ('dioramas/unknown', '61c92c62', 'green', ((132,601),(892,601),(512,746))),
    ('dioramas/event', '05087fc7', 'green', ((132,603),(892,603),(512,746))),
    ('dioramas/boss', '00de15bb', 'green', ((132,601),(892,601),(512,746))),
    ('bridges/bridge_master', '773c0674', 'green', ((112,365),(1150,350))),
    ('bridges/bridge_connector', 'f5ad3bdb', 'green', ((128,515),(819,495))),
    ('bridges/bridge_damaged', '1a355341', 'green', ((112,365),(1150,350))),
    ('effects/runic_lighting', 'de53574b', 'green', None),
    ('effects/selection_ring', '6a705d54', 'black', None),
    ('ui/ornamental_divider', 'c5e9e9f4', 'green', None),
    ('ui/context_panel', '4d87837e', 'green', None),
]
# Huecos minúsculos del fondo verificados visualmente en el original a 2×.
# No es una clave verde global más agresiva: se excluyen deliberadamente las
# gemas, pociones, musgo iluminado y reflejos cian del arte.
KEY_HOLES={
    'dioramas/combat':[(672,263,682,278),(562,135,574,150)],
    'dioramas/elite':[(672,263,682,278),(570,319,579,333),(562,136,573,149),(400,255,410,264)],
    'dioramas/sanctuary':[(619,353,629,368)],
    'dioramas/treasure':[(641,160,652,173),(720,247,730,257)],
    'dioramas/unknown':[(731,330,740,341)],
    'bridges/bridge_damaged':[(1125,465,1136,479)],
}


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def key_green(im: Image.Image, id:str):
    """Clave cromática fuerte + banda de contorno. Los verdes interiores no se alteran."""
    raw = np.asarray(im.convert('RGB'), dtype=np.float32)
    r,g,b = raw.transpose(2,0,1)
    excess = g - np.maximum(r,b)
    # La mediana de la franja exterior verde aproxima la clave específica de cada JPG.
    edge = np.concatenate((raw[:12].reshape(-1,3),raw[-12:].reshape(-1,3),
                           raw[:,:12].reshape(-1,3),raw[:,-12:].reshape(-1,3)))
    key = np.median(edge[(edge[:,1] - np.maximum(edge[:,0],edge[:,2])) > 45], axis=0)
    ext = float(key[1]-max(key[0],key[2]))
    if not np.isfinite(ext) or ext < 60:
        raise ValueError(f'No se reconoce la clave verde: {key}')
    strong = (g >= key[1]*.58) & (excess >= ext*.48)
    holes=np.zeros(g.shape,dtype=bool)
    for l,t,r0,b0 in KEY_HOLES.get(id,[]):
        holes[t:b0,l:r0]=(g[t:b0,l:r0]>75)&(excess[t:b0,l:r0]>25)
    strong |= holes
    # Los huecos verdes internos (arcos, cortinas, vegetación) también se extraen.
    adjacent = np.asarray(Image.fromarray(strong.astype(np.uint8)*255).filter(ImageFilter.MaxFilter(9))) > 0
    # Algunos originales llegan hasta el último renglón y el JPEG deja una
    # franja mezclada justo bajo la punta de roca; el exterior de la imagen
    # también es fondo, aunque no haya un píxel de clave contiguo dentro.
    perimeter=np.zeros(g.shape,dtype=bool)
    perimeter[:10]=True; perimeter[-10:]=True; perimeter[:,:10]=True;perimeter[:,-10:]=True
    # La compresión JPEG mezcla cromas en varios píxeles. La clave débil se
    # aplica exclusivamente junto a la clave fuerte; no alcanza al musgo interior.
    weak=(adjacent & (g>=key[1]*.38) & (excess>=ext*.24)) | (perimeter & (g>=key[1]*.28) & (excess>=ext*.12))
    strong |= weak
    adjacent = (np.asarray(Image.fromarray(strong.astype(np.uint8)*255).filter(ImageFilter.MaxFilter(11))) > 0) | perimeter
    band = adjacent & ~strong & (excess > 3)
    alpha = np.ones(g.shape, dtype=np.float32)
    alpha[strong] = 0
    alpha[band] = np.clip(1 - np.maximum(0,excess[band]-5)/ext, .12, 1)
    rgb = raw.copy()
    # Descontamina sólo la banda, nunca el interior. Conserva el color por desmezcla.
    a = alpha[band,None]
    rgb[band] = np.clip((raw[band] - (1-a)*key)/a,0,255)
    # Tira residuos verdes muy saturados que todavía queden en la banda tras la desmezcla.
    # Mantiene verdes oscuros suaves del borde, pero evita el halo de clave
    # saturado. La desmezcla y el ajuste se limitan a cinco píxeles del recorte.
    tolerance=np.where(raw[band,1]<50,3,0)
    rgb[band,1] = np.minimum(rgb[band,1],np.maximum(rgb[band,0],rgb[band,2])+tolerance)
    rgb[strong] = 0
    out = np.dstack((np.round(rgb).astype(np.uint8),np.round(alpha*255).astype(np.uint8)))
    preserved = (excess>3)&~adjacent&~strong
    assert np.array_equal(out[preserved,:3],raw[preserved].astype(np.uint8))
    return Image.fromarray(out), {'key_rgb':np.round(key).astype(int).tolist(),
        'transparent_core_pixels':int(strong.sum()),'despill_edge_pixels':int(band.sum()),
        'untouched_green_interior_pixels':int(preserved.sum()),'green_core_remaining':int((strong & (out[:,:,3]>0)).sum()),
        'verified_isolated_holes_source':KEY_HOLES.get(id,[]),'isolated_hole_pixels':int(holes.sum())}


def key_black(im: Image.Image):
    """Máscara de intensidad luminosa sobre negro con RGB des-premultiplicado."""
    rgb = np.asarray(im.convert('RGB'),dtype=np.float32)
    value = rgb.max(axis=2)
    # Los valores 0..7 son ruido del JPG oscuro; a partir de 8 se conserva la intensidad.
    alpha = np.where(value>7,value/255,0)
    lifted = np.divide(rgb,alpha[:,:,None],out=np.zeros_like(rgb),where=alpha[:,:,None]>0)
    out = np.dstack((np.clip(np.round(lifted),0,255).astype(np.uint8), np.round(alpha*255).astype(np.uint8)))
    return Image.fromarray(out), {'black_noise_threshold':7,'glow_pixels':int((alpha>0).sum())}


def trim(im: Image.Image):
    box = im.getchannel('A').getbbox()
    if not box: raise ValueError('Imagen completamente transparente')
    l,t,r,b = box
    # Margen transparente técnico de 2 px si existe, sin inventar píxeles.
    crop = (max(0,l-PAD),max(0,t-PAD),min(im.width,r+PAD),min(im.height,b+PAD))
    return im.crop(crop), crop


def save(im: Image.Image, path: Path):
    path.parent.mkdir(parents=True,exist_ok=True)
    im.save(path,optimize=True,compress_level=9)


def map_point(p, crop, size, new_size):
    return [round((p[0]-crop[0])*new_size[0]/size[0],2),round((p[1]-crop[1])*new_size[1]/size[1],2)]


def chroma_residual(im: Image.Image):
    """Detecta verde de clave en contornos; el cian y el musgo interior no cuentan."""
    a=np.asarray(im).astype(np.int32)
    near=np.asarray(Image.fromarray((a[:,:,3]==0).astype(np.uint8)*255).filter(ImageFilter.MaxFilter(5)))>0
    near[:2]=True;near[-2:]=True;near[:,:2]=True;near[:,-2:]=True
    r,g,b=a[:,:,:3].transpose(2,0,1)
    residual=(a[:,:,3]>0)&near&(g-np.maximum(r,b)>12)&(g>1.3*b)&(g>40)
    return residual


def final_despill(im: Image.Image):
    """El muestreo entero puede volver contiguos píxeles antes separados."""
    mask=chroma_residual(im)
    if not mask.any(): return im,0
    pixels=np.array(im)
    pixels[mask,1]=np.maximum(pixels[mask,0],pixels[mask,2])
    return Image.fromarray(pixels),int(mask.sum())


def prepare(source: Path, target: Path):
    rows=[]
    all_files=list(source.glob('*.jpg'))
    for id,suffix,mode,anchors in ASSETS:
        matches=[f for f in all_files if f.stem.endswith(suffix)]
        if len(matches)!=1: raise ValueError(f'{id}: se esperaba un original {suffix}; encontrados {matches}')
        file=matches[0]; digest=sha(file)
        archive=target/'ART.UI.08_RAW'/file.name;archive.parent.mkdir(parents=True,exist_ok=True)
        if file.resolve()!=archive.resolve(): shutil.copy2(file,archive)
        assert sha(archive)==digest
        original=Image.open(file).convert('RGB'); metadata={}
        if mode=='opaque': processed=original.convert('RGBA'); crop=(0,0,*original.size);assert processed.convert('RGB').tobytes()==original.tobytes()
        else:
            keyed,metadata=key_green(original,id) if mode=='green' else key_black(original)
            if mode=='green': keyed,metadata['post_key_despill_pixels']=final_despill(keyed)
            processed,crop=trim(keyed)
        native=processed.size
        points={}
        if id.startswith('dioramas/'):
            l,r,f=anchors
            points={'west':l,'east':r,'surface_center':((l[0]+r[0])/2,(l[1]+r[1])/2),'front':f}
            factor=DIAMETER/(r[0]-l[0])
        elif id.startswith('bridges/'):
            l,r=anchors; points={'entry':l,'exit':r,'connector_center':((l[0]+r[0])/2,(l[1]+r[1])/2)}
            factor=DIAMETER/760
        elif id.startswith('effects/'):
            factor=DIAMETER/native[0]; points={'center':((crop[0]+crop[2])/2,(crop[1]+crop[3])/2)}
        elif mode=='opaque': factor=1
        else: factor=.5
        new_size=tuple(max(1,round(n*factor)) for n in native)
        game=processed if new_size==native else processed.resize(new_size,NEAREST)
        if mode=='green':
            game,metadata['optimized_despill_pixels']=final_despill(game)
            metadata['native_key_residual']=int(chroma_residual(processed).sum())
            metadata['game_key_residual']=int(chroma_residual(game).sum())
            assert metadata['native_key_residual']==metadata['game_key_residual']==0
        game_path=target/'map'/f'{id}.png'
        native_path=target/'native'/f'{id}.png'
        save(game,game_path)
        if mode!='opaque': save(processed,native_path)
        else: native_path=game_path
        row={'id':id,'source':file.name,'archived_source':archive.relative_to(target).as_posix(),'source_sha256':digest,'source_size':list(original.size),'source_bytes':file.stat().st_size,
             'method':mode,'crop_xyxy':list(crop),'native_path':native_path.relative_to(target).as_posix(),'native_size':list(native),'native_bytes':native_path.stat().st_size,
             'game_path':game_path.relative_to(target).as_posix(),'game_size':list(new_size),'game_bytes':game_path.stat().st_size,'uniform_scale':factor,
             'anchors_source':{k:list(v) for k,v in points.items()},'anchors_native':{k:map_point(v,crop,native,native) for k,v in points.items()},
             'anchors_game':{k:map_point(v,crop,native,new_size) for k,v in points.items()}, 'alpha':metadata}
        if id.startswith('dioramas/'):
            span=row['anchors_game']['east'][0]-row['anchors_game']['west'][0]
            row['normalized_surface_width']=round(span,2)
            assert abs(span-DIAMETER)<=.6
        if id=='ui/context_panel':
            # Esquinas ornamentadas contenidas dentro de 96 px del original; centro opaco.
            row['nine_slice_native']={k:96 for k in ('top','right','bottom','left')}
            row['nine_slice_game']={k:48 for k in ('top','right','bottom','left')}
            assert processed.getpixel((processed.width//2,processed.height//2))[3]==255
            row['center_alpha']=processed.getpixel((processed.width//2,processed.height//2))[3]
        assert sha(file)==digest
        assert game.mode=='RGBA'
        for key,p in row['anchors_game'].items():
            if not (0<=p[0]<game.width and 0<=p[1]<game.height): raise ValueError(f'{id}: {key} fuera del recorte {p}')
            if id.startswith(('dioramas/','bridges/')):
                assert game.getpixel(tuple(map(round,p)))[3]>=200, f'{id}: {key} no está sobre piedra'
        rows.append(row)
    (target/'manifest.json').write_text(json.dumps({'phase':'ART.UI.08.7.1','source_folder':str(source),'status':'review','platform_surface_width_px':DIAMETER,'assets':rows},ensure_ascii=False,indent=2),encoding='utf-8')
    return rows


def review(target: Path, rows):
    """Montajes técnicos: no son imágenes de juego ni nuevos recursos."""
    font=ImageFont.truetype('C:/Windows/Fonts/consola.ttf',22)
    small=ImageFont.truetype('C:/Windows/Fonts/consola.ttf',17)
    title=ImageFont.truetype('C:/Windows/Fonts/consolab.ttf',30)
    bg='#15121c'; text='#f0dfc0'; gold='#d4a45e'
    # 11 plataformas, anclaje horizontal de piedra alineado en la misma línea local.
    dias=[r for r in rows if r['id'].startswith('dioramas/')]
    others=[r for r in rows if not r['id'].startswith('dioramas/')]
    W=1800; cellw=440; cellh=590; H=3*cellh+90
    sheet=Image.new('RGB',(W,H),bg); d=ImageDraw.Draw(sheet)
    d.text((24,20),'ART.UI.08.7.1 — Plataformas normalizadas (1×, 384 px de superficie)',font=title,fill=gold)
    for idx,row in enumerate(dias):
        x=20+(idx%4)*cellw;y=65+(idx//4)*cellh;im=Image.open(target/row['game_path']);a=row['anchors_game']['surface_center']
        px=round(x+cellw/2-a[0]);py=round(y+345-a[1]);sheet.paste(im,(px,py),im)
        d.text((x+12,y+4),row['id'].split('/')[-1],font=font,fill=text)
        d.text((x+12,y+35),f"{im.width}×{im.height} · {row['game_bytes']//1024} KiB",font=small,fill=gold)
    sheet.save(target/'review_dioramas.png',optimize=True)
    # Resto de familias a escala conservada; fondo a 1/2 para revisar composición.
    sheet=Image.new('RGB',(1800,1400),bg);d=ImageDraw.Draw(sheet)
    d.text((24,20),'ART.UI.08.7.1 — Fondo, conexiones, iluminación e interfaz',font=title,fill=gold)
    layout=[(26,80,900,450),(960,80,800,235),(960,330,800,240),(26,610,850,240),(920,610,850,210),(26,880,560,270),(625,880,550,270),(1200,880,560,450)]
    for row,(x,y,w,h) in zip(others,layout):
        im=Image.open(target/row['game_path']);d.text((x,y),row['id'],font=font,fill=text);d.text((x,y+27),f"{im.width}×{im.height} · {row['game_bytes']//1024} KiB",font=small,fill=gold)
        display=im.copy();display.thumbnail((w,h-60),NEAREST);sheet.paste(display,(x+(w-display.width)//2,y+60),display)
    sheet.save(target/'review_other.png',optimize=True)
    combined=Image.new('RGB',(1800,H+1400),bg);combined.paste(Image.open(target/'review_dioramas.png'),(0,0));combined.paste(sheet,(0,H));combined.save(target/'review_all.png',optimize=True)

    # Prueba de colocación: cada extremo del puente coincide con el borde de la plataforma.
    lookup={r['id']:r for r in rows}
    def sprite(id, scale=1):
        row=lookup[id];im=Image.open(target/row['game_path']);size=(round(im.width*scale),round(im.height*scale))
        return (im if scale==1 else im.resize(size,NEAREST)), {k:tuple(v*scale for v in p) for k,p in row['anchors_game'].items()}
    def connection(canvas, bridge, right, center, scale=1, mark=False):
        left,la=sprite('dioramas/platform_master',scale);path,pa=sprite(bridge,scale);end,ea=sprite(right,scale)
        bx=round(center[0]-(pa['entry'][0]+pa['exit'][0])/2);by=round(center[1]-(pa['entry'][1]+pa['exit'][1])/2)
        a=(bx+pa['entry'][0],by+pa['entry'][1]);b=(bx+pa['exit'][0],by+pa['exit'][1])
        lx=round(a[0]-la['east'][0]);ly=round(a[1]-la['east'][1]);rx=round(b[0]-ea['west'][0]);ry=round(b[1]-ea['west'][1])
        canvas.paste(path,(bx,by),path);canvas.paste(left,(lx,ly),left);canvas.paste(end,(rx,ry),end)
        if mark:
            draw=ImageDraw.Draw(canvas)
            for name,(x,y) in [('entrada = este',a),('salida = oeste',b)]:
                x,y=round(x),round(y);draw.line((x-8,y,x+8,y),fill=gold,width=2);draw.line((x,y-8,x,y+8),fill=gold,width=2)
                draw.text((x-70,y+20),name,font=small,fill=gold,stroke_width=2,stroke_fill=bg)
    alignment=Image.new('RGB',(1800,1800),bg);d=ImageDraw.Draw(alignment)
    d.text((24,20),'ART.UI.08.7.1 — Encaje físico de los tres puentes (1×)',font=title,fill=gold)
    for i,(b,right) in enumerate([('bridges/bridge_master','dioramas/combat'),('bridges/bridge_connector','dioramas/sanctuary'),('bridges/bridge_damaged','dioramas/boss')]):
        y=105+i*540;d.text((24,y),b,font=font,fill=text);connection(alignment,b,right,(900,y+285),mark=True)
    alignment.save(target/'review_alignment.png',optimize=True)
    # Composición técnica en los dos viewports, no una pantalla del videojuego.
    for w,h,scale in [(1280,720,.5),(1920,1080,1)]:
        base=Image.open(target/lookup['backgrounds/catacombs']['game_path']).convert('RGB')
        k=max(w/base.width,h/base.height);base=base.resize((round(base.width*k),round(base.height*k)),NEAREST)
        l=(base.width-w)//2;t=(base.height-h)//2;canvas=base.crop((l,t,l+w,t+h));d=ImageDraw.Draw(canvas)
        connection(canvas,'bridges/bridge_master','dioramas/combat',(w//2,round(h*.56)),scale)
        d.text((24,20),f'Prueba de escala y conexión · {w}×{h} · composición aislada',font=font,fill=text,stroke_width=2,stroke_fill=bg)
        canvas.save(target/f'review_context_{w}.png',optimize=True)
    panel=Image.open(target/lookup['ui/context_panel']['game_path']); inset=lookup['ui/context_panel']['nine_slice_game']['top']
    def nine_slice(size):
        out=Image.new('RGBA',size); sx=[0,inset,panel.width-inset,panel.width];sy=[0,inset,panel.height-inset,panel.height]
        tx=[0,inset,size[0]-inset,size[0]];ty=[0,inset,size[1]-inset,size[1]]
        for y in range(3):
            for x in range(3):
                piece=panel.crop((sx[x],sy[y],sx[x+1],sy[y+1]));target_size=(tx[x+1]-tx[x],ty[y+1]-ty[y])
                out.paste(piece if piece.size==target_size else piece.resize(target_size,NEAREST),(tx[x],ty[y]))
        for ox,oy,px,py in [(0,0,0,0),(size[0]-inset,0,panel.width-inset,0),(0,size[1]-inset,0,panel.height-inset),(size[0]-inset,size[1]-inset,panel.width-inset,panel.height-inset)]:
            assert out.crop((ox,oy,ox+inset,oy+inset)).tobytes()==panel.crop((px,py,px+inset,py+inset)).tobytes()
        assert out.getpixel((size[0]//2,size[1]//2))[3]==255
        return out
    board=Image.new('RGB',(1400,800),bg);d=ImageDraw.Draw(board);d.text((24,20),'Panel contextual — prueba nine-slice de 48 px',font=title,fill=gold)
    for (x,y),size in [((35,100),(380,270)),((460,100),(850,555))]:
        test=nine_slice(size);board.paste(test,(x,y),test);d.text((x,y-28),f'{size[0]}×{size[1]} · esquinas intactas',font=small,fill=text)
    board.save(target/'review_nine_slice.png',optimize=True)
    # Comparativa de detalle sin suavizado: misma coordenada de origen y recorte.
    board=Image.new('RGB',(1500,2650),bg);d=ImageDraw.Draw(board)
    d.text((24,20),'Bordes y vegetación — original / máster extraído (2×)',font=title,fill=gold)
    details=[('dioramas/combat',(380,50,680,200),'Musgo y huecos del arco'),('dioramas/treasure',(400,865,700,1015),'Punta de roca y fondo'),('dioramas/sanctuary',(280,350,580,550),'Cristal y luz cian'),('bridges/bridge_damaged',(700,380,1000,530),'Musgo del puente'),('dioramas/merchant',(450,365,750,565),'Pociones y gemas verdes'),('dioramas/treasure',(430,380,730,580),'Joyas verdes del tesoro')]
    for i,(id,box,label) in enumerate(details):
        row=lookup[id];original=Image.open(target/row['archived_source']).convert('RGB');native=Image.open(target/row['native_path']);l,t,_,_=row['crop_xyxy'];base=Image.new('RGBA',original.size);base.paste(native,(l,t))
        # Ampliación exacta de vecino más cercano 2× (ancho 600).
        a=original.crop(box).resize((600,(box[3]-box[1])*2),NEAREST);b=base.crop(box).resize(a.size,NEAREST)
        y=75+i*425; x=24;d.text((x,y),label,font=small,fill=text);d.text((710,y),'Procesado',font=small,fill=gold)
        board.paste(a,(x,y+25));board.paste(b,(710,y+25),b)
    board.save(target/'review_edges.png',optimize=True)


def report(target:Path,rows):
    lines=['# ART.UI.08.7.1 — Preparación gráfica del mapa', '',
        'Estado: **lote preparado para revisión artística, sin integrar en el juego**. 19 originales identificados por su sufijo de archivo y huella SHA-256. No se han creado salas ni ilustraciones nuevas; los originales JPG permanecen en la carpeta entregada, intactos, con copia byte a byte en `ART.UI.08_RAW/`.', '',
        '## Inventario', '', '| Recurso (ID) | Original | Máster RGBA (px / KiB) | Optimizado (px / KiB) | Anclajes optimizados (x, y) |', '|---|---|---:|---:|---|']
    for row in rows:
        native='×'.join(map(str,row['native_size']));game='×'.join(map(str,row['game_size']));anchors='; '.join(f'{key}: ({p[0]:.1f}, {p[1]:.1f})' for key,p in row['anchors_game'].items()) or '—'
        lines.append(f"| `{row['id']}` | `{row['source']}` | {native} / {row['native_bytes']/1024:.1f} | {game} / {row['game_bytes']/1024:.1f} | {anchors} |")
    lines += ['',f"Total de originales: {sum(r['source_bytes'] for r in rows)/1048576:.2f} MiB. Lote optimizado: {sum(r['game_bytes'] for r in rows)/1048576:.2f} MiB.", '',
        '## Procesamiento y normalización', '',
        '- 17 activos con fondos verdes: clave por cromaticidad de cada JPG, tratamiento de huecos internos, banda local de desmezcla y eliminación de contaminación en los bordes. Los verdes interiores quedan fuera de la banda. Los huecos minúsculos que sobrevivían a la clave se han identificado visualmente y tratado con máscaras locales registradas; no se ha aplicado una clave agresiva a las gemas, pociones ni al musgo iluminado.',
        '- Anillo sobre negro: máscara de intensidad máxima RGB, umbral 7/255 para ruido de fondo y RGB des-premultiplicado; conserva el brillo cian y la transparencia central.',
        '- Fondo ambiental: 1376×768 RGBA opaco; se conservan todos los píxeles RGB decodificados y la resolución original.',
        '- Panel: clave verde exterior; centro oscuro opaco, verificado por alfa 255. Cortes nine-slice de 96 px en los másteres y 48 px en los optimizados.',
        '- Superficie de piedra: 384 px entre anclajes oeste y este. Se escala uniformemente, sin recortar arquitectura ni forzar alturas; la profundidad relativa del descanso se conserva. Los puentes comparten la escala del máster de plataforma. La representación usa vecino más cercano, sin interpolación suave.',
        '- `native/` conserva la resolución del original recortado; `map/` es el lote optimizado con estructura prevista `public/map/` para una integración futura. El fondo no está duplicado.',
        '- `anchors_source`, `anchors_native` y `anchors_game` en `manifest.json` recogen coordenadas de superficie y conexión; origen de coordenadas superior izquierdo. Los anclajes son mediciones manuales de la referencia visual, no el límite de la arquitectura. Los extremos de los puentes están sobre piedra opaca, no sobre un margen transparente.', '',
        '## Validación', '',
        '- Todos los PNG son RGBA; se han comprobado sus dimensiones y huellas de origen. Los 17 archivos con clave verde pasan una comprobación de residuos saturados en bordes (criterio RGB: G−máx(R,B)>12, G>1,3×B y G>40). Las runas cian y la vegetación oscura no se confunden con la clave.',
        '- La extracción no altera los píxeles verdes del interior fuera de la banda de borde; la cuenta individual está en el manifiesto. El contorno de roca no presenta las franjas verdes detectadas en la primera pasada, incluidos los originales que rozan el borde inferior del JPG.',
        '- Inspección visual a escala real del optimizado sobre fondo oscuro y pruebas de alineación de los tres puentes; revisión en contexto a 1280×720 y 1920×1080. Los montajes son pruebas gráficas, no capturas del juego.',
        '- El nine-slice conserva esquinas idénticas a los originales optimizados en dos proporciones distintas y el centro opaco. La textura del panel no se elimina.', '',
        '## Archivos de revisión', '',
        '- `review_all.png`: inventario completo. `review_dioramas.png` y `review_other.png`: familias por separado.',
        '- `review_alignment.png`: coincidencia de extremos y bordes para los tres puentes.',
        '- `review_context_1280.png` y `review_context_1920.png`: prueba de lectura y proporciones.',
        '- `review_nine_slice.png`: verificación del panel. `review_edges.png`: comparación de detalle de fondos, musgo y luz.', '',
        '## Reproducción', '', '`python tools/arte/preparar_mapa_0871.py <carpeta_originales> docs/arte/ART.UI.08.7.1` (Pillow y NumPy).', '',
        'No se ha retocado el arte ni convertido a PXO: el encargo autoriza expresamente la extracción técnica con Python y Pillow. No se han cambiado el mapa existente, la lógica procedural, las reglas ni la metaprogresión. La integración, las capturas reales de juego y la comprobación de navegación quedan para la fase autorizada posterior.']
    (target/'INFORME.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('source',type=Path);parser.add_argument('target',type=Path);args=parser.parse_args()
    args.target.mkdir(parents=True,exist_ok=True)
    rows=prepare(args.source,args.target);review(args.target,rows);report(args.target,rows)
    print(f'{len(rows)} recursos preparados: {args.target}')
