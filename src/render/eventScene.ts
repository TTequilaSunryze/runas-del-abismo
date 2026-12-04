/** Escenarios de acontecimientos: capas ambientales 2D independientes del estado de partida. */
export interface Placement {
  id: string; x: number; y: number; scale: number; speed: number;
  opacity: number; intensity: number; order: number; initialFrame: number; enabled: boolean;
}
export interface SpriteEffect extends Placement {
  kind: 'sprite'; file: string; frameWidth: number; frameHeight: number; frames: number; fps: number;
  /** Subregión opcional en cada celda: reutiliza una llama, chorro o mineral individual. */
  clip?: readonly [x: number, y: number, width: number, height: number];
}
export interface ProceduralEffect extends Placement {
  kind: 'dust' | 'mist'; width: number; height: number; count: number; seed: number;
}
export type SceneEffect = SpriteEffect | ProceduralEffect;
export interface EventSceneConfig {
  id: string; width: number; height: number; background: string; effects: readonly SceneEffect[];
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const modulo = (n: number, m: number) => ((n % m) + m) % m;
const random = (seed: number) => { const n=Math.sin(seed*127.1+311.7)*43758.5453; return n-Math.floor(n); };
function loadImage(url: string): Promise<HTMLImageElement> {
  const image=new Image(); image.src=url; return image.decode().then(()=>image);
}

/** Índice circular, incluso para una velocidad inversa y fase inicial arbitraria. */
export function spriteFrame(effect: SpriteEffect, seconds: number): number {
  return modulo(Math.floor(seconds*effect.fps*effect.speed)+effect.initialFrame,effect.frames);
}

export async function createEventScene(canvas: HTMLCanvasElement, config: EventSceneConfig) {
  const {width,height}=config; canvas.width=width; canvas.height=height;
  const ctx=canvas.getContext('2d',{alpha:false})!; ctx.imageSmoothingEnabled=false;
  const background=await loadImage(config.background);
  if(background.width!==width||background.height!==height) throw Error(`Fondo inválido: ${config.id}`);
  // Un fondo estático no necesita temporizadores, observadores ni láminas residentes.
  if(!config.effects.some(e=>e.enabled)){
    let image:HTMLImageElement|undefined=background;
    const draw=(_seconds:number)=>{if(image)ctx.drawImage(image,0,0);};
    draw(0);
    return {draw,dispose(){image=undefined;ctx.clearRect(0,0,width,height);}};
  }
  const ordered=[...config.effects].sort((a,b)=>a.order-b.order);
  const sheets=new Map<string,HTMLImageElement>();
  await Promise.all(ordered.filter((e):e is SpriteEffect=>e.kind==='sprite').map(async e=>{
    if (!Number.isInteger(e.frames)||e.frames<1||e.fps<=0||e.scale<=0) throw Error(`Efecto inválido: ${e.id}`);
    const sheet=await loadImage(e.file); if(sheet.width!==e.frameWidth*e.frames||sheet.height!==e.frameHeight) throw Error(`Lámina inválida: ${e.id}`);
    if(e.clip){const [x,y,w,h]=e.clip;if(x<0||y<0||w<1||h<1||x+w>e.frameWidth||y+h>e.frameHeight)throw Error(`Recorte inválido: ${e.id}`);}
    sheets.set(e.file,sheet);
  }));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let time=0, last=0, request=0, disposed=false, running=false;
  function particles(e: ProceduralEffect, seconds: number): void {
    const mist=e.kind==='mist',w=e.width*e.scale,h=e.height*e.scale;
    for(let i=0;i<e.count;i++) {
      const r=random(e.seed+i*19), phase=modulo(seconds*e.speed*(mist?.025:.055)+r+e.initialFrame*.01,1);
      const envelope=Math.sin(phase*Math.PI)**2;
      const px=Math.round(e.x+modulo(random(e.seed+i*31)*w+(mist?phase*w*.30:Math.sin(phase*Math.PI*2)*8),w));
      const py=Math.round(e.y+(mist?random(e.seed+i*41)*h:(1-phase)*h));
      ctx.globalAlpha=clamp(e.opacity*e.intensity*envelope*(mist?.08:.48));
      if(mist){
        const span=Math.max(1,Math.round((8+random(e.seed+i*13)*20)*e.scale));
        ctx.fillStyle='#748b8b'; ctx.fillRect(px,py,Math.min(span,e.x+w-px),Math.max(1,Math.round(e.scale)));
        ctx.fillStyle='#38545b';ctx.fillRect(px+2,py+1,Math.min(Math.max(0,span-4),Math.max(0,e.x+w-px-2)),1);
      }else{
        ctx.fillStyle=i%4===0?'#d4a45e':'#8ba9a5';ctx.fillRect(px,py,Math.max(1,Math.round(e.scale)),Math.max(1,Math.round(e.scale)));
      }
    }
  }
  function draw(seconds: number): void {
    ctx.globalAlpha=1;ctx.drawImage(background,0,0);
    for(const e of ordered) {
      if(!e.enabled) continue;
      if(e.kind==='sprite') {
        ctx.globalAlpha=clamp(e.opacity*e.intensity);
        const n=spriteFrame(e,seconds), [u,v,w,h]=e.clip??[0,0,e.frameWidth,e.frameHeight];
        ctx.drawImage(sheets.get(e.file)!,n*e.frameWidth+u,v,w,h,Math.round(e.x),Math.round(e.y),Math.round(w*e.scale),Math.round(h*e.scale));
      }else particles(e,seconds);
    }
    ctx.globalAlpha=1;
  }
  function tick(now: number): void {
    if(!running||disposed)return;
    if(last) time+=Math.min(.1,(now-last)/1000);last=now;draw(time);request=requestAnimationFrame(tick);
  }
  function sync(): void {
    cancelAnimationFrame(request);running=!disposed&&!document.hidden&&!reduced.matches;last=0;
    if(running)request=requestAnimationFrame(tick);else if(!disposed)draw(time);
  }
  draw(0);document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);sync();
  return {draw,dispose(){disposed=true;sync();document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',sync);}};
}
