/** Un aviso por incidencia. Un latido fallido no vuelve a interrumpir al jugador. */
export type SaveIssue = 'local' | 'backup' | 'corrupt' | 'profile' | 'cloud' | 'room' | 'solo' | 'snapshot';
const notices = new Map<SaveIssue, string>();
let changed: () => void = () => {};

export function onSaveStatus(fn: () => void): void { changed = fn; fn(); }
export function saveIssues() { return [...notices.entries()]; }
export function warnSave(id: SaveIssue, text: string): void {
  if (notices.get(id) === text) return;
  notices.set(id, text);
  changed();
}
export function saved(id: SaveIssue): void { if (notices.delete(id)) changed(); }
