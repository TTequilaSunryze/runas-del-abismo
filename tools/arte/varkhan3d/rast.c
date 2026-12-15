#ifndef AMB
#define AMB 0.35f
#endif
#ifndef LX
#define LX -0.35f
#define LY 0.45f
#define LZ 0.82f
#endif
// Rasterizador ortografico simple: lee verts(float x,y,z,r,g,b) y tris(int), escribe RGB.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
int main(int argc,char**argv){
  int W=atoi(argv[3]),H=atoi(argv[4]);
  FILE*f=fopen(argv[1],"rb"); int nv,nt; fread(&nv,4,1,f); fread(&nt,4,1,f);
  float*v=malloc(nv*6*4); fread(v,4,nv*6,f); int*t=malloc(nt*3*4); fread(t,4,nt*3,f); fclose(f);
  float*zb=malloc(W*H*4); unsigned char*img=calloc(W*H*3,1);
  for(int i=0;i<W*H;i++){zb[i]=1e9; img[i*3]=28;img[i*3+1]=24;img[i*3+2]=26;}
  for(int k=0;k<nt;k++){
    float*a=v+t[k*3]*6,*b=v+t[k*3+1]*6,*c=v+t[k*3+2]*6;
    float ex1=b[0]-a[0],ey1=b[1]-a[1],ez1=b[2]-a[2],ex2=c[0]-a[0],ey2=c[1]-a[1],ez2=c[2]-a[2];
    float nx=ey1*ez2-ez1*ey2,ny=ez1*ex2-ex1*ez2,nz=ex1*ey2-ey1*ex2; float nl=sqrtf(nx*nx+ny*ny+nz*nz)+1e-12;
    nx/=nl;ny/=nl;nz/=nl; if(nz<0){nx=-nx;ny=-ny;nz=-nz;}
    float sh=AMB+(1.0f-AMB)*fmaxf(0,nx*LX+ny*LY+nz*LZ);
    float minx=fminf(a[0],fminf(b[0],c[0])),maxx=fmaxf(a[0],fmaxf(b[0],c[0]));
    float miny=fminf(a[1],fminf(b[1],c[1])),maxy=fmaxf(a[1],fmaxf(b[1],c[1]));
    float den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]); if(fabsf(den)<1e-12)continue;
    for(int y=(int)fmaxf(0,floorf(miny));y<=(int)fminf(H-1,ceilf(maxy));y++)
    for(int x=(int)fmaxf(0,floorf(minx));x<=(int)fminf(W-1,ceilf(maxx));x++){
      float px=x+0.5f,py=y+0.5f;
      float l1=((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))/den;
      float l2=((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))/den; float l3=1-l1-l2;
      if(l1<0||l2<0||l3<0)continue;
      float z=l1*a[2]+l2*b[2]+l3*c[2]; int i=y*W+x; if(z>=zb[i])continue; zb[i]=z;
      for(int ch=0;ch<3;ch++){float col=(l1*a[3+ch]+l2*b[3+ch]+l3*c[3+ch])*sh; img[i*3+ch]=(unsigned char)fminf(255,col);}
    }
  }
  if(argc>5){FILE*d=fopen(argv[5],"wb");fwrite(zb,4,W*H,d);fclose(d);}
  FILE*o=fopen(argv[2],"wb"); fprintf(o,"P6 %d %d 255\n",W,H); fwrite(img,1,W*H*3,o); fclose(o); return 0;}
