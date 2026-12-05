"""Lista cavidades de color de fondo encerradas por contornos; no modifica recursos."""
from pathlib import Path
from collections import deque
import json,sys
import numpy as np
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parents[2];out=root/'docs/arte/ART.REL.02.2';rows=json.loads((out/'manifiesto.json').read_text(encoding='utf-8'))
for rid in sys.argv[1:]:
 r=next(r for r in rows if r['id']==rid);src=Image.open(out/'originales'/r['original']).convert('RGB').crop(r['quadrantBounds']);a=np.asarray(src,dtype=np.int16);bg=np.median(np.concatenate([a[:24].reshape(-1,3),a[-24:].reshape(-1,3),a[:,:24].reshape(-1,3),a[:,-24:].reshape(-1,3)]),axis=0);near=np.max(np.abs(a-bg),axis=2)<=(18 if rid.startswith('L') else 15)
 mask=Image.fromarray((near*255).astype('uint8'),'L').copy();w,h=mask.size
 for x,y in [(x,0) for x in range(w)]+[(x,h-1) for x in range(w)]+[(0,y) for y in range(h)]+[(w-1,y) for y in range(h)]:
  if mask.getpixel((x,y))==255:ImageDraw.floodfill(mask,(x,y),128)
 arr=np.asarray(mask)==255;seen=np.zeros(arr.shape,bool);components=[]
 for y,x in zip(*np.where(arr)):
  if seen[y,x]:continue
  q=deque([(y,x)]);seen[y,x]=True;points=[]
  while q:
   yy,xx=q.popleft();points.append((yy,xx))
   for ny,nx in [(yy-1,xx),(yy+1,xx),(yy,xx-1),(yy,xx+1)]:
    if 0<=ny<h and 0<=nx<w and arr[ny,nx] and not seen[ny,nx]:seen[ny,nx]=True;q.append((ny,nx))
  if len(points)>100:
   center=np.mean(points,axis=0);seed=min(points,key=lambda p:(p[0]-center[0])**2+(p[1]-center[1])**2);components.append((len(points),(int(seed[1]),int(seed[0]))))
 print(rid,sorted(components,reverse=True)[:15])
