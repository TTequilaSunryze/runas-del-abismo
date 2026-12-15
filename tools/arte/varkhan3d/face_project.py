"""Pinta la cara de Varkhan con el retrato de primer plano de la hoja (ajuste por correlacion en fit.npy).
El lado derecho del personaje usa el retrato directo; el izquierdo, el retrato espejado (la hoja no lo muestra)."""
import os
import sys,math,numpy as np,trimesh,cv2
from scipy import ndimage
from headcam import cam,depth
src,dst=sys.argv[1],sys.argv[2]
m=trimesh.load(src,force='mesh'); v=m.vertices.copy(); n=m.vertex_normals; col=m.visual.vertex_colors[:,:3].astype(float)
sheet=cv2.cvtColor(cv2.imread(os.environ.get('VARKHAN_SHEET', 'Hoja_de_referencia_3D_de_Varkhan.png')),cv2.COLOR_BGR2RGB)
close=sheet[14:310,1474:1762].astype(float); H,W=close.shape[:2]
ang,sc,X0,Y0=np.load('fit.npy'); c=np.array([0,1.74,0]); S=600
a=math.radians(ang); R=np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]])
def sample(vv,nn):
    x,y,z=cam(vv,ang,c,sc,S); D=depth(vv,m.faces,x,y,z,S)
    ix=np.clip(x.astype(int),0,S-1); iy=np.clip(y.astype(int),0,S-1)
    vis=z<=D[iy,ix]+0.006
    px=x-X0; py=y-Y0
    inside=(px>2)&(px<W-3)&(py>2)&(py<H-3)
    # caida suave hacia el borde izquierdo del recorte (la cara esta cortada) y hacia abajo (cuello)
    edge=np.clip((px-2)/6,0,1)*np.clip((H-30-py)/40,0,1)
    face=np.clip((nn@R.T)[:,2],0,1)
    cc=np.stack([ndimage.map_coordinates(close[...,k],[py,px],order=1,mode='nearest') for k in range(3)],1)
    return cc, face**1.2*vis*inside*edge
head=np.clip((v[:,1]-1.60)/0.05,0,1)        # solo cabeza (por encima del cuello)
hv=v[v[:,1]>1.66]; xc=0.5*(hv[:,0].min()+hv[:,0].max()); zc=0.5*(hv[:,2].min()+hv[:,2].max()); print('centro cabeza x',round(xc,4))
c1,w1=sample(v,n)
vm=v.copy(); vm[:,0]=2*xc-v[:,0]; nm=n*[-1,1,1]
c2,w2=sample(vm,nm)
side=np.clip((v[:,0]-xc)/0.03+0.5,0,1)           # 1 en el lado que muestra el retrato (x<0)
front=np.clip((v[:,2]-zc-0.005)/0.03,0,1)   # solo la mitad delantera de la cabeza (sin trenza)
w1=w1*head*side*front; front2=np.clip((v[:,2]-zc-0.03)/0.03,0,1)
w2=w2*head*(1-side)*front2*0.9
w0=0.12
new=(col*w0+c1*w1[:,None]*3+c2*w2[:,None]*3)/(w0+3*w1+3*w2)[:,None]
blend=np.clip((w1+w2)*4,0,1)[:,None]
out=col*(1-blend)+new*blend
# huecos (punta de la nariz fuera del recorte): difusion desde los vecinos pintados
from scipy.sparse import coo_matrix
e=m.edges_unique; A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(v),)*2).tocsr()
deg=np.asarray(A.sum(1)).ravel()
hole=(head>0.5)&(v[:,2]-zc>0.06)&(blend[:,0]<0.5)
x_,y_,z_=cam(v,ang,c,sc,S); px_=np.clip(x_-X0,3,W-4); py_=np.clip(y_-Y0,0,H-1)
ext=np.stack([ndimage.map_coordinates(close[...,k],[py_,px_],order=1,mode='nearest') for k in range(3)],1)
out[hole]=ext[hole]
for _ in range(6):
    avg=(A@out)/np.maximum(deg,1)[:,None]; out[hole]=avg[hole]
print('vertices retocados',int(((w1+w2)>0.05).sum()))
m.visual=trimesh.visual.ColorVisuals(m,vertex_colors=np.c_[np.clip(out,0,255),np.full(len(v),255)].astype(np.uint8))
m.export(dst)
