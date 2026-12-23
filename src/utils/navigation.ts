import type { ActiveView } from '../types/resort';

export function readRoute(hash: string): { view: ActiveView; resortId: string | null } {
  const match = /^#\/stay\/([a-zA-Z0-9_-]{1,128})$/.exec(hash);
  if (match) return { view: 'detail', resortId: match[1] };
  const view = hash.startsWith('#/') ? hash.slice(2) : '';
  if (view === 'saved' || view === 'owner' || view === 'districts') return { view, resortId: null };
  return { view: 'explore', resortId: null };
}
