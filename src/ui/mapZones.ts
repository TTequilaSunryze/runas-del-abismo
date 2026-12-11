/**
 * ART.MAP.07 — Arte del mapa de ruta de cada zona (índice de ZONES). La Zona 1 conserva sus recursos de ART.UI.08.7.1
 * (`map/backgrounds`, `map/dioramas`); las Zonas 2, 3 y 4 cargan los suyos de `map/zones/<zona>/`. Todas comparten la
 * arquitectura del mapa de la Zona 1: composición, cámara, navegación luminosa y sello rúnico.
 */
import layoutZone1 from './mapAssetLayout.json';
import layoutZones from './mapZoneLayout.json';

export interface ArtLayout { size: number[]; anchors: Record<string, number[]> }
/** Tamaños y anclajes medidos de todos los recursos del mapa (Zona 1 y Zonas 2–4). */
export const MAP_ASSETS: Readonly<Record<string, ArtLayout>> = { ...layoutZone1, ...layoutZones };

export interface ZoneMapArt {
  /** clave de tema (`data-zone` del escenario: atmósfera y luz de navegación por CSS) */
  key: 'catacumbas' | 'bosque' | 'ceniza' | 'abismo';
  /** fondo panorámico, ruta bajo `public/map/` con su extensión */
  background: string;
  /** carpeta de los dioramas bajo `public/map/` (cada recurso: `<carpeta>/<tipo>.png`) */
  dioramas: string;
}

export const ZONE_MAP_ART: readonly ZoneMapArt[] = [
  { key: 'catacumbas', background: 'backgrounds/catacombs.png', dioramas: 'dioramas' },
  { key: 'bosque', background: 'zones/bosque/background.jpg', dioramas: 'zones/bosque' },
  { key: 'ceniza', background: 'zones/ceniza/background.jpg', dioramas: 'zones/ceniza' },
  { key: 'abismo', background: 'zones/abismo/background.jpg', dioramas: 'zones/abismo' },
];

/** Arte del mapa de una zona (undefined si la zona no tiene escenario propio: se usa el mapa de respaldo). */
export const zoneMapArt = (zone: number): ZoneMapArt | undefined => ZONE_MAP_ART[zone];

/** Tipo de sala → recurso aprobado. Los tipos sin diorama propio usan la plataforma neutra de su zona. */
const ROLE: Readonly<Partial<Record<string, string>>> = {
  combat: 'combat', elite: 'elite', forge: 'forge', shrine: 'sanctuary', treasure: 'treasure', shop: 'merchant', rest: 'rest', event: 'event', boss: 'boss',
};

/** Recurso del diorama de un tipo de sala en una zona (`unknown` = encuentro aún sin revelar). */
export function dioramaId(art: ZoneMapArt, kind: string, unknown: boolean): string {
  const id = `${art.dioramas}/${unknown ? 'unknown' : ROLE[kind] ?? 'platform_master'}`;
  return MAP_ASSETS[id] ? id : `${art.dioramas}/platform_master`;
}

/** Todos los recursos de una zona (para la carga anticipada de la zona siguiente). */
export function zoneMapUrls(art: ZoneMapArt, base: string): string[] {
  const prefix = `${art.dioramas}/`;
  return [`${base}map/${art.background}`, ...Object.keys(MAP_ASSETS).filter((id) => id.startsWith(prefix) && !id.endsWith('/background')).map((id) => `${base}map/${id}.png`)];
}
