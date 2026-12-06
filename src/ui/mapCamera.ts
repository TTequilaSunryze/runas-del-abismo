/** Cámara local del escenario; no forma parte del estado de la expedición. */
export interface MapPoint { x: number; y: number }
export interface MapBounds { left: number; top: number; right: number; bottom: number }
export interface MapCameraState { center: MapPoint; zoom: number }

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export class MapCamera {
  private center: MapPoint;
  private zoom = 1;
  /** El jugador ya desplazó o amplió la cámara: no se le vuelve a encuadrar automáticamente. */
  private touched = false;
  private minZoom = .1;
  private readonly maxZoom = 2;
  private frame = { x: 0, y: 0, width: 1, height: 1 };
  private pointer: { id: number; x: number; y: number; start: MapPoint; dragged: boolean } | undefined;
  private suppressClick = false;
  private suppressTimer: number | undefined;
  private readonly abort = new AbortController();
  private readonly resize: ResizeObserver;
  private readonly disconnect: MutationObserver;

  constructor(private readonly viewport: HTMLElement, private readonly world: HTMLElement,
    private readonly bounds: MapBounds, private readonly target: MapPoint,
    private readonly update: (state: MapCameraState, minZoom: number) => void,
    previous?: MapCameraState, recenter = false, private readonly detailSpan = 513 * 1.65) {
    this.center = { ...target };
    this.measure();
    this.zoom = previous ? clamp(previous.zoom, this.minZoom, this.maxZoom) : this.detailZoom();
    this.center = previous ? { ...previous.center } : { ...target };
    this.draw(false);
    if (recenter && previous) requestAnimationFrame(() => { if (viewport.isConnected) this.recenter(false); });
    const opts = { signal: this.abort.signal };
    viewport.addEventListener('pointerdown', this.down, opts);
    viewport.addEventListener('pointermove', this.move, opts);
    viewport.addEventListener('pointerup', this.up, opts);
    viewport.addEventListener('pointercancel', this.up, opts);
    viewport.addEventListener('wheel', this.wheel, { ...opts, passive: false });
    viewport.addEventListener('click', this.click, { ...opts, capture: true });
    viewport.addEventListener('keydown', this.key, opts);
    this.touched = !!previous && !recenter;
    this.resize = new ResizeObserver(() => this.relayout());
    this.resize.observe(viewport);
    // La interfaz fija (cartela, avisos, votos, controles) también cambia el espacio libre.
    viewport.parentElement?.querySelectorAll('.map-fixed-top,.map-fixed-bottom').forEach((el) => this.resize.observe(el));
    window.addEventListener('rda-hud-layout', () => this.relayout(), opts);
    this.disconnect = new MutationObserver(() => { if (!viewport.isConnected) this.dispose(); });
    this.disconnect.observe(document.getElementById('app') ?? document.body, { childList: true, subtree: true });
  }

  private measure() {
    const w = Math.max(1, this.viewport.clientWidth), h = Math.max(1, this.viewport.clientHeight);
    // El lienzo ocupa toda la pantalla; la cámara centra dentro del espacio libre
    // de la barra superior, carril lateral y controles fijos del mapa.
    const vr=this.viewport.getBoundingClientRect();
    const title=this.viewport.parentElement?.querySelector('.map-fixed-title')?.getBoundingClientRect();
    const controls=this.viewport.parentElement?.querySelector('.map-fixed-bottom')?.getBoundingClientRect();
    const left=20,right=78;
    // ART.GLOBAL.02: la fila de reliquias flota sobre el escenario y también se reserva.
    const relics=document.querySelector('#app > .relic-row')?.getBoundingClientRect();
    const topBase=Math.max(Math.min(105,h*.17),relics?relics.bottom-vr.top+8:0);
    const bottom=Math.max(86,controls?Math.min(h*.45,vr.bottom-controls.top+12):0);
    // ART.GLOBAL.02.1: la cartela sólo ocupa la esquina superior izquierda. Se comparan dos espacios
    // libres (debajo de la cartela o a su derecha) y se usa el que permite más detalle.
    const below={x:left,y:Math.max(topBase,title?Math.min(h*.42,title.bottom-vr.top+12):0)};
    const beside={x:Math.max(left,title?Math.min(w*.4,title.right-vr.left+16):0),y:topBase};
    const frameOf=(o:{x:number;y:number})=>({x:o.x,y:o.y,width:Math.max(1,w-o.x-right),height:Math.max(1,h-o.y-bottom)});
    const score=(f:{width:number;height:number})=>Math.min(f.width/1720,f.height/this.detailSpan);
    const a=frameOf(below),b=frameOf(beside);
    this.frame = score(b)>score(a)?b:a;
    this.minZoom = Math.min(1, this.frame.width / (this.bounds.right-this.bounds.left+120), this.frame.height / (this.bounds.bottom-this.bounds.top+120));
  }

  /** Recalcula el espacio libre; si el jugador aún no ha movido la cámara, vuelve a encuadrar las salas accesibles. */
  private relayout() {
    if (!this.viewport.isConnected) return;
    const overview = Math.abs(this.zoom - this.minZoom) < .001;
    this.measure();
    if (!this.touched && !overview) { this.center = { ...this.target }; this.zoom = this.detailZoom(); }
    else if (overview) this.zoom = this.minZoom;
    this.draw(false);
  }
  private detailZoom() { return clamp(Math.min(.72, this.frame.width / 1720, this.frame.height / this.detailSpan), this.minZoom, this.maxZoom); }
  private midpoint(): MapPoint { return {x:(this.bounds.left+this.bounds.right)/2, y:(this.bounds.top+this.bounds.bottom)/2}; }
  private screenCenter(): MapPoint { return {x:this.frame.x+this.frame.width/2,y:this.frame.y+this.frame.height/2}; }
  private limit() {
    this.zoom = clamp(this.zoom, this.minZoom, this.maxZoom);
    const mid = this.midpoint();
    this.center.x = this.frame.width / this.zoom >= this.bounds.right-this.bounds.left ? mid.x : clamp(this.center.x,this.bounds.left,this.bounds.right);
    this.center.y = this.frame.height / this.zoom >= this.bounds.bottom-this.bounds.top ? mid.y : clamp(this.center.y,this.bounds.top,this.bounds.bottom);
  }
  private draw(smooth: boolean) {
    this.limit(); const c = this.screenCenter();
    this.world.style.transition = smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'transform 280ms ease-out' : 'none';
    this.world.style.transform = `translate(${c.x-this.center.x*this.zoom}px,${c.y-this.center.y*this.zoom}px) scale(${this.zoom})`;
    this.viewport.dataset.zoom = String(this.zoom);
    this.viewport.style.setProperty('--map-caption-scale',String(Math.max(1,.58/this.zoom)));
    this.update({ center: {...this.center}, zoom: this.zoom }, this.minZoom);
  }

  recenter(resetZoom = true) { this.center={...this.target}; this.zoom=resetZoom||this.zoom<=this.minZoom+.001?this.detailZoom():Math.min(this.zoom,this.detailZoom());this.draw(true); }
  overview() { this.touched=true;this.center=this.midpoint();this.zoom=this.minZoom;this.draw(true); }
  zoomBy(factor: number, at = this.screenCenter()) {
    this.touched=true;const next=clamp(this.zoom*factor,this.minZoom,this.maxZoom);const c=this.screenCenter();
    const anchor={x:this.center.x+(at.x-c.x)/this.zoom,y:this.center.y+(at.y-c.y)/this.zoom};
    this.center={x:anchor.x-(at.x-c.x)/next,y:anchor.y-(at.y-c.y)/next};this.zoom=next;this.draw(false);
  }

  private down = (e: PointerEvent) => {
    if(e.button!==0||this.pointer)return;
    this.pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...this.center},dragged:false};
  };
  private move = (e: PointerEvent) => {
    const p=this.pointer;if(!p||p.id!==e.pointerId)return;
    if(e.buttons===0&&e.pointerType==='mouse'){this.up(e);return;}
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(!p.dragged&&Math.hypot(dx,dy)<6)return;
    if(!p.dragged){p.dragged=true;this.touched=true;this.viewport.setPointerCapture(e.pointerId);this.viewport.classList.add('is-dragging');}
    this.center={x:p.start.x-dx/this.zoom,y:p.start.y-dy/this.zoom};this.draw(false);e.preventDefault();
  };
  private up = (e:PointerEvent) => {
    if(this.pointer?.id!==e.pointerId)return;
    if(this.pointer.dragged){this.suppressClick=true;window.clearTimeout(this.suppressTimer);this.suppressTimer=window.setTimeout(()=>{this.suppressClick=false;},250);}
    if(this.viewport.hasPointerCapture(e.pointerId))this.viewport.releasePointerCapture(e.pointerId);
    this.pointer=undefined;this.viewport.classList.remove('is-dragging');
  };
  private click = (e:MouseEvent) => { if(this.suppressClick&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();this.suppressClick=false;} };
  private wheel = (e:WheelEvent) => {
    e.preventDefault();const r=this.viewport.getBoundingClientRect();const delta=e.deltaMode===1?e.deltaY*16:e.deltaMode===2?e.deltaY*100:e.deltaY;
    this.zoomBy(Math.exp(clamp(-delta*.0018,-.4,.4)),{x:e.clientX-r.left,y:e.clientY-r.top});
  };
  private key = (e:KeyboardEvent) => {
    if(e.target!==this.viewport)return;
    const delta:Record<string,MapPoint>={ArrowLeft:{x:-90,y:0},ArrowRight:{x:90,y:0},ArrowUp:{x:0,y:-90},ArrowDown:{x:0,y:90}};
    if(delta[e.key]){const p=delta[e.key]!;this.touched=true;this.center={x:this.center.x+p.x/this.zoom,y:this.center.y+p.y/this.zoom};this.draw(false);e.preventDefault();}
    else if(e.key==='+'||e.key==='='){this.zoomBy(1.2);e.preventDefault();}
    else if(e.key==='-'){this.zoomBy(1/1.2);e.preventDefault();}
    else if(e.key==='Home'){this.recenter();e.preventDefault();}
  };
  dispose() { this.abort.abort();this.resize.disconnect();this.disconnect.disconnect();window.clearTimeout(this.suppressTimer); }
}
