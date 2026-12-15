import os
import sys,subprocess,numpy as np,trimesh,cv2,math
def render(path,out,angles=(0,180,90,-90),S=520,light=True):
    m=trimesh.load(path,force='mesh'); v=m.vertices-m.bounds.mean(0); sc=0.92*S/2/np.abs(v).max()
    col=m.visual.vertex_colors[:,:3].astype(np.float32) if m.visual.kind=='vertex' else np.full((len(v),3),200,np.float32)
    tiles=[]
    for ang in angles:
        a=math.radians(ang); R=np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]])
        p=v@R.T; x=S/2+p[:,0]*sc; y=S/2-p[:,1]*sc; z=-p[:,2]
        buf=np.c_[x,y,z,col].astype(np.float32)
        with open('/tmp/m.bin','wb') as f:
            f.write(np.array([len(v),len(m.faces)],np.int32).tobytes()); f.write(buf.tobytes()); f.write(m.faces.astype(np.int32).tobytes())
        subprocess.run([os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rast'),'/tmp/m.bin','/tmp/o.ppm',str(S),str(S)],check=True)
        tiles.append(cv2.imread('/tmp/o.ppm'))
    cv2.imwrite(out,np.hstack(tiles))
if __name__=='__main__': render(sys.argv[1],sys.argv[2])
