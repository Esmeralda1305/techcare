import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryStore } from '../../src/lib/store.ts';
import { RemoteError, synchronize, type Remote } from '../../src/lib/sync.ts';
import type { Diagnosis } from '../../src/lib/types.ts';

const item = (id: string, patch: Partial<Diagnosis> = {}): Diagnosis => ({
  id, deviceType: 'celular', brand: 'Samsung', model: 'A15', problemId: 'bateria', answers: {}, causes: [], alerts: [],
  resolved: null, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', deleted: false, syncStatus: 'pending', ...patch,
});

function fakeRemote(initial: Diagnosis[] = []) {
  const rows = new Map(initial.map((d) => [d.id, d]));
  const remote: Remote = {
    async upsert(d) { rows.set(d.id, { ...d, syncStatus: 'synced' }); },
    async remove(id) { rows.delete(id); },
    async list() { return [...rows.values()]; },
  };
  return { rows, remote };
}

test('sube los pendientes y los marca como sincronizados', async () => {
  const store = memoryStore([item('1'), item('2')]);
  const { rows, remote } = fakeRemote();
  const report = await synchronize(store, remote);
  assert.equal(report.uploaded, 2);
  assert.equal(rows.size, 2);
  assert.ok((await store.all()).every((d) => d.syncStatus === 'synced'));
});

test('sin red, nada se pierde y sigue pendiente', async () => {
  const store = memoryStore([item('1')]);
  const { remote } = fakeRemote();
  remote.upsert = async () => { throw new RemoteError('sin red', true); };
  const report = await synchronize(store, remote);
  assert.equal(report.error, 'sin red');
  assert.equal((await store.get('1'))!.syncStatus, 'pending');
});

test('un registro rechazado no bloquea a los demás', async () => {
  const store = memoryStore([item('malo'), item('bueno')]);
  const { rows, remote } = fakeRemote();
  const upsert = remote.upsert;
  remote.upsert = async (d) => { if (d.id === 'malo') throw new RemoteError('inválido', false); await upsert(d); };
  const report = await synchronize(store, remote);
  assert.equal(report.failed, 1);
  assert.ok(rows.has('bueno'));
  assert.equal((await store.get('malo'))!.syncStatus, 'error');
});

test('los borrados pendientes se aplican en remoto y no reaparecen', async () => {
  const store = memoryStore([item('1', { deleted: true })]);
  const { rows, remote } = fakeRemote([item('1', { syncStatus: 'synced' })]);
  const report = await synchronize(store, remote);
  assert.equal(report.deleted, 1);
  assert.equal(rows.size, 0);
  assert.equal((await store.all()).length, 0);
});

test('descarga registros remotos que no existen localmente', async () => {
  const store = memoryStore();
  const { remote } = fakeRemote([item('r', { syncStatus: 'synced' })]);
  assert.equal((await synchronize(store, remote)).downloaded, 1);
});

test('un cambio hecho durante el envío permanece pendiente', async () => {
  const store = memoryStore([item('1')]);
  const { remote } = fakeRemote();
  remote.upsert = async (d) => { await store.put({ ...d, resolved: true, updatedAt: '2026-02-01T00:00:00.000Z' }); };
  remote.list = async () => [];
  await synchronize(store, remote);
  const d = (await store.get('1'))!;
  assert.equal(d.syncStatus, 'pending');
  assert.equal(d.resolved, true);
});

test('un cambio local pendiente tiene prioridad sobre el remoto', async () => {
  const store = memoryStore([item('1', { model: 'local' })]);
  const { remote } = fakeRemote();
  remote.upsert = async () => { throw new RemoteError('inválido', false); };
  remote.list = async () => [item('1', { model: 'remoto', updatedAt: '2027-01-01T00:00:00.000Z', syncStatus: 'synced' })];
  await synchronize(store, remote);
  assert.equal((await store.get('1'))!.model, 'local');
});
