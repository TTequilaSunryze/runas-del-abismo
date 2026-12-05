"""Extracción de seis originales aprobados; únicamente recorte, alfa y escala NN."""
from pathlib import Path
import argparse, json, shutil
from PIL import Image, ImageDraw
import numpy as np
from preparar_mapa_0871 import key_green, trim, map_point, final_despill, chroma_residual, sha, save, NEAREST

# Anclajes medidos sobre la superficie superior del original, no la roca inferior.
# Se conserva la diferencia de tamaño intencional de la segunda losa.
SOURCES = [
 ('01','5c041fbd', (286,885), (1743,748), 96),
 ('02','unnamed', (233,444), (775,375), 76),
 ('03','e99f6d2a', (286,885), (1743,748), 92),
 ('04','5384ebc1', (286,885), (1743,748), 96),
 ('05','ee2317ea', (286,885), (1743,748), 96),
 ('06','688da017', (286,885), (1743,748), 96),
]

def prepare(source, archive, runtime, manifest_path):
    raw=archive/'originales';raw.mkdir(parents=True,exist_ok=True)
    runtime.mkdir(parents=True,exist_ok=True)
    variants=[]
    sheet=Image.new('RGBA',(1000,710),'#24212d');draw=ImageDraw.Draw(sheet)
    for k,(id,suffix,west,east,span) in enumerate(SOURCES):
        matches=[f for f in source.glob('*.jpg') if suffix in f.stem]
        assert len(matches)==1,(id,matches)
        file=matches[0];original=Image.open(file).convert('RGB');digest=sha(file)
        archived=raw/file.name
        if not archived.exists():shutil.copy2(file,archived)
        assert sha(archived)==digest
        transparent,stats=key_green(original,f'floating_stone_{id}')
        cropped,box=trim(transparent)
        # 2× de la luz de piedra (no del alto total) para conservar nitidez al zoom máximo.
        factor=2*span/(east[0]-west[0]);size=tuple(max(1,round(n*factor)) for n in cropped.size)
        out=cropped.resize(size,NEAREST);out,despill=final_despill(out)
        assert not chroma_residual(out).any()
        name=f'floating_stone_{id}.png';save(out,runtime/name)
        if id=='06':
            # Máscara de los píxeles verdiazules de la runa grabada, no un dibujo nuevo.
            p=np.asarray(out,dtype=np.int16);r,g,b,a=p.transpose(2,0,1)
            region=np.zeros(a.shape,bool);region[:39,55:131]=True
            mask=region&(a>200)&(g-r>7)&(g-b>-5)&(g>52)
            glow=np.zeros((*a.shape,4),np.uint8);glow[mask,:3]=[113,222,210]
            glow[mask,3]=np.clip((g[mask]-r[mask])*5+45,55,195).astype(np.uint8)
            save(Image.fromarray(glow),runtime/'floating_stone_06_light.png')
        center=((west[0]+east[0])/2,(west[1]+east[1])/2)
        anchors={label:map_point(p,box,cropped.size,size) for label,p in [('west',west),('east',east),('surface_center',center)]}
        record={'id':id,'file':name,'source':file.name,'source_sha256':digest,'sha256':sha(runtime/name),'size':list(size),'span':span,'anchors':anchors,'crop':list(box),'statistics':stats,'final_despill':despill}
        if id=='06':record['light_mask']={'file':'floating_stone_06_light.png','sha256':sha(runtime/'floating_stone_06_light.png'),'derived_from':name}
        variants.append(record)
        x=25+(k%3)*330;y=32+(k//3)*310
        draw.text((x,y),f'{id} — {size[0]} x {size[1]} | span {span}',fill='#f0dfc0')
        sheet.alpha_composite(out,(x+50,y+30))
        enlarged=out.resize((out.width*2,out.height*2),NEAREST)
        # Muestra 1× y detalle sin interpolación; el detalle puede ocupar hasta 310 px.
        if enlarged.width>300: enlarged=out.resize((round(out.width*300/out.width),round(out.height*300/out.width)),NEAREST)
        sheet.alpha_composite(enlarged,(x,y+135))
    sheet.save(archive/'revision.png')
    manifest_path.write_text(json.dumps([{k:v[k] for k in ('id','file','size','span','anchors')} for v in variants],ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    (archive/'manifest.json').write_text(json.dumps(variants,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('source',type=Path);parser.add_argument('archive',type=Path);parser.add_argument('runtime',type=Path);parser.add_argument('manifest',type=Path)
    args=parser.parse_args();prepare(args.source,args.archive,args.runtime,args.manifest)
