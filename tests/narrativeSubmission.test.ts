import {describe,it,expect} from 'vitest';
import {NarrativeSubmission} from '../src/ui/narrativeSubmission';

describe('ART.EVT.01.2 · envío inmediato de la decisión',()=>{
  it('bloquea un doble clic, Enter repetido y cualquier otra opción antes de enviar de nuevo',()=>{
    const s=new NarrativeSubmission();
    expect(s.begin('room','beber')).toBe(true);
    expect(s.submitting).toBe(true);
    expect(s.begin('room','beber')).toBe(false);
    expect(s.begin('room','minerales')).toBe(false);
    s.reconcile('room',false,['beber','minerales']);
    expect(s.submitting).toBe(true);
    s.reconcile('room',true,[]);
    expect(s.submitting).toBe(false);
    expect(s.retryOption).toBeUndefined();
  });
  it('si no llega respuesta sólo permite reenviar la misma elección, no otra con resultado incierto',()=>{
    const s=new NarrativeSubmission();
    s.begin('room','minerales');
    s.timeout('otra','minerales');expect(s.submitting).toBe(true);
    s.timeout('room','minerales');expect(s.retryOption).toBe('minerales');
    expect(s.canChoose('room','beber')).toBe(false);
    expect(s.begin('room','minerales')).toBe(true);
    expect(s.begin('room','minerales')).toBe(false);
    s.reconcile('room',true,[]);
    expect(s.retryOption).toBeUndefined();expect(s.submitting).toBe(false);
  });
  it('un nuevo encuentro o una opción que deja de estar disponible libera la espera sin inventar un recibo',()=>{
    const s=new NarrativeSubmission();
    s.begin('room','beber');s.reconcile('room',false,['abandonar']);
    expect(s.begin('room','abandonar')).toBe(true);
    s.reconcile('otro',false,['beber']);expect(s.begin('otro','beber')).toBe(true);
    s.reset();expect(s.submitting).toBe(false);
  });
});
