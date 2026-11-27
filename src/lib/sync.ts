import type { Diagnosis } from './types.ts';
import type { DiagnosisStore } from './store.ts';

export interface Remote {
  upsert(item: Diagnosis): Promise<void>;
  remove(id: string): Promise<void>;
  list(): Promise<Diagnosis[]>;
}

/** Error del servidor. "fatal" detiene la sincronización (sin red, sin sesión, servidor caído). */
export class RemoteError extends Error {
  constructor(message: string, readonly fatal: boolean) { super(message); this.name = 'RemoteError'; }
}

export interface SyncReport { uploaded: number; deleted: number; downloaded: number; failed: number; error?: string }

/**
 * Sincronización en dos fases:
 *  1. Sube los cambios pendientes (altas, cambios y borrados).
 *  2. Descarga el historial remoto. Un cambio local pendiente siempre tiene prioridad.
 */
export async function synchronize(store: DiagnosisStore, remote: Remote): Promise<SyncReport> {
  const report: SyncReport = { uploaded: 0, deleted: 0, downloaded: 0, failed: 0 };

  const pending = (await store.all()).filter((d) => d.syncStatus !== 'synced');
  for (const item of pending) {
    try {
      if (item.deleted) await remote.remove(item.id);
      else await remote.upsert(item);

      // Si el usuario modificó el registro mientras se enviaba, sigue pendiente.
      const current = await store.get(item.id);
      if (!current || current.updatedAt !== item.updatedAt || current.deleted !== item.deleted) continue;

      if (item.deleted) { await store.remove(item.id); report.deleted++; }
      else { await store.put({ ...current, syncStatus: 'synced', syncError: undefined }); report.uploaded++; }
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      if (!(e instanceof RemoteError) || e.fatal) return { ...report, error: message };
      const current = await store.get(item.id);
      if (current && current.updatedAt === item.updatedAt) {
        await store.put({ ...current, syncStatus: 'error', syncError: message });
      }
      report.failed++;
    }
  }

  try {
    for (const incoming of await remote.list()) {
      const local = await store.get(incoming.id);
      if (!local || (local.syncStatus === 'synced' && Date.parse(incoming.updatedAt) > Date.parse(local.updatedAt))) {
        await store.put(incoming);
        report.downloaded++;
      }
    }
  } catch (e) {
    report.error = e instanceof Error ? e.message : String(e);
  }
  return report;
}
