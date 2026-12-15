import os
import math,subprocess,numpy as np,trimesh,cv2
def cam(v,ang,c,sc,S):
    a=math.radians(ang); R=np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]])
    p=(v-c)@R.T; return S/2+p[:,0]*sc, S/2-p[:,1]*sc, -p[:,2]
def rast(v,f,col,x,y,z,S,out):
    buf=np.c_[x,y,z,col].astype(np.float32)
    open('/tmp/m.bin','wb').write(np.array([len(v),len(f)],np.int32).tobytes()+buf.tobytes()+f.astype(np.int32).tobytes())
    subprocess.run([os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rast'),'/tmp/m.bin',out,str(S),str(S)],check=True); return cv2.imread(out)
def depth(v,f,x,y,z,S):
    buf=np.c_[x,y,z,np.zeros((len(v),3))].astype(np.float32)
    open('/tmp/m.bin','wb').write(np.array([len(v),len(f)],np.int32).tobytes()+buf.tobytes()+f.astype(np.int32).tobytes())
    subprocess.run([os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rast'),'/tmp/m.bin','/tmp/d.ppm',str(S),str(S),'/tmp/d.bin'],check=True)
    return np.fromfile('/tmp/d.bin',np.float32).reshape(S,S)
