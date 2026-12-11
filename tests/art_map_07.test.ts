// ART.MAP.07 — mapas de ruta de las cuatro zonas: cada zona carga su fondo y su colección de dioramas, con la
// correspondencia correcta entre los tipos de sala del juego y los recursos aprobados.
// @ts-expect-error: módulo de Node en los tests
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NODE_NAME, type NodeKind } from '../src/game/run';
import { STAGES } from '../src/game/stages';
import { dioramaId, MAP_ASSETS, ZONE_MAP_ART } from '../src/ui/mapZones';

const ROLES = ['platform_master', 'combat', 'elite', 'boss', 'merchant', 'sanctuary', 'forge', 'rest', 'unknown', 'event'];
const KINDS = Object.keys(NODE_NAME) as NodeKind[];

describe('ART.MAP.07 · mapas de ruta por zona', () => {
  it('las cuatro zonas tienen fondo y los diez dioramas, con la losa normalizada a 384 px y anclajes dentro del recurso', () => {
    expect(ZONE_MAP_ART.map((z) => z.key)).toEqual(['catacumbas', 'bosque', 'ceniza', 'abismo']);
    for (const zone of ZONE_MAP_ART) {
      expect(existsSync(`public/map/${zone.background}`), zone.background).toBe(true);
      for (const role of ROLES) {
        const id = `${zone.dioramas}/${role}`, a = MAP_ASSETS[id];
        expect(a, id).toBeDefined();
        expect(existsSync(`public/map/${id}.png`), id).toBe(true);
        const [w, h] = a!.size as [number, number], west = a!.anchors.west!, east = a!.anchors.east!, centre = a!.anchors.surface_center!;
        expect(Math.abs(east[0]! - west[0]! - 384), id).toBeLessThan(1.5);
        for (const p of [west, east, centre]) expect(p[0]! >= 0 && p[0]! <= w && p[1]! >= 0 && p[1]! <= h, id).toBe(true);
      }
    }
  });

  it('cada tipo de sala usa el diorama de su zona; el encuentro desconocido y el acontecimiento revelado son distintos', () => {
    for (const [z, zone] of ZONE_MAP_ART.entries()) {
      const p = zone.dioramas;
      expect(dioramaId(zone, 'combat', false)).toBe(`${p}/combat`);
      expect(dioramaId(zone, 'elite', false)).toBe(`${p}/elite`);
      expect(dioramaId(zone, 'boss', false)).toBe(`${p}/boss`);
      expect(dioramaId(zone, 'shop', false)).toBe(`${p}/merchant`);
      expect(dioramaId(zone, 'shrine', false)).toBe(`${p}/sanctuary`);
      expect(dioramaId(zone, 'forge', false)).toBe(`${p}/forge`);
      expect(dioramaId(zone, 'rest', false)).toBe(`${p}/rest`);
      expect(dioramaId(zone, 'event', true)).toBe(`${p}/unknown`);
      expect(dioramaId(zone, 'event', false)).toBe(`${p}/event`);
      expect(dioramaId(zone, 'event', true)).not.toBe(dioramaId(zone, 'event', false));
      // tesoro: diorama propio sólo en las Catacumbas; en las demás zonas, la plataforma neutra de la zona
      expect(dioramaId(zone, 'treasure', false)).toBe(z === 0 ? 'dioramas/treasure' : `${p}/platform_master`);
      // salas especiales y secretas (jaula, altar, senda de sangre, pasaje secreto): plataforma neutra de la zona
      for (const k of KINDS) expect(dioramaId(zone, k, false).startsWith(`${p}/`), `${zone.key} ${k}`).toBe(true);
      for (const k of ['cage', 'altar', 'sangre', 'vault'] as const) expect(dioramaId(zone, k, false)).toBe(`${p}/platform_master`);
    }
  });

  it('los veinte escenarios tienen su imagen y cinco por zona', () => {
    const byZone = [0, 1, 2, 3].map((z) => Object.values(STAGES).filter((d) => d.zone === z));
    expect(byZone.map((l) => l.length)).toEqual([5, 5, 5, 5]);
    for (const d of Object.values(STAGES)) expect(existsSync(`public/${d.image}`), d.image).toBe(true);
  });
});
