import {it,expect,vi} from 'vitest';
import {createEventScene} from '../src/render/eventScene';
import {EVENT_SCENES} from '../src/render/eventScenes';

it('el escenario aprobado libera la animación y ambos listeners al salir',async()=>{
  const config=EVENT_SCENES['EVC.001']!,frames=new Map<number,FrameRequestCallback>();
  const images=new Map([[config.background,[config.width,config.height]]]);
  for(const e of config.effects)if(e.kind==='sprite')images.set(e.file,[e.frameWidth*e.frames,e.frameHeight]);
  const doc={hidden:false,addEventListener:vi.fn(),removeEventListener:vi.fn()};
  const media={matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()};
  let next=0;
  vi.stubGlobal('Image',class {
    src='';get width(){return images.get(this.src)![0];}get height(){return images.get(this.src)![1];}
    decode(){return Promise.resolve();}
  });
  vi.stubGlobal('document',doc);vi.stubGlobal('matchMedia',()=>media);
  vi.stubGlobal('requestAnimationFrame',(fn:FrameRequestCallback)=>{frames.set(++next,fn);return next;});
  vi.stubGlobal('cancelAnimationFrame',(id:number)=>frames.delete(id));
  const context={imageSmoothingEnabled:true,globalAlpha:1,drawImage:vi.fn(),fillRect:vi.fn(),fillStyle:''};
  const canvas={width:0,height:0,getContext:()=>context} as unknown as HTMLCanvasElement;
  try{
    const scene=await createEventScene(canvas,config);
    expect([canvas.width,canvas.height,context.imageSmoothingEnabled]).toEqual([640,360,false]);
    expect(context.drawImage).toHaveBeenCalled();expect(frames.size).toBe(1);
    const [frameId,frame]=[...frames][0]!;frames.delete(frameId);frame(16);
    expect(frames.size).toBe(1);
    scene.dispose();expect(frames.size).toBe(0);
    expect(doc.removeEventListener).toHaveBeenCalledWith('visibilitychange',expect.any(Function));
    expect(media.removeEventListener).toHaveBeenCalledWith('change',expect.any(Function));
  }finally{vi.unstubAllGlobals();}
});
