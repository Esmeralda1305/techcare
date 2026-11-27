import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROBLEMS, problemById } from '../../src/data/problems.ts';
import { CATALOG } from '../../src/data/devices.ts';
import { diagnose, questionsFor, stepsFor } from '../../src/lib/engine.ts';
import type { DeviceType } from '../../src/lib/types.ts';

const devices = Object.keys(CATALOG) as DeviceType[];

test('existen los 6 problemas solicitados', () => {
  assert.deepEqual(PROBLEMS.map((p) => p.id), ['bateria', 'pantalla', 'lentitud', 'internet', 'sonido', 'encendido']);
});

test('los datos son coherentes (identificadores y pesos válidos)', () => {
  for (const p of PROBLEMS) {
    const ids = p.causes.map((c) => c.id);
    assert.equal(new Set(ids).size, ids.length, p.id);
    for (const q of p.questions) for (const o of q.options) {
      for (const key of Object.keys(o.weights)) assert.ok(ids.includes(key), `${p.id}/${q.id}/${o.id}: causa desconocida ${key}`);
    }
    for (const c of p.causes) assert.ok(c.steps.length >= 3, `${p.id}/${c.id} necesita pasos`);
  }
});

test('TODAS las combinaciones de respuestas producen al menos una causa', () => {
  let total = 0;
  for (const p of PROBLEMS) for (const device of devices) {
    let combos: Record<string, string>[] = [{}];
    for (const q of questionsFor(p, device)) combos = combos.flatMap((c) => q.options.map((o) => ({ ...c, [q.id]: o.id })));
    for (const answers of combos) {
      const r = diagnose(p, device, answers);
      assert.ok(r.causes.length >= 1 && r.causes.length <= 3, `${p.id} ${device} ${JSON.stringify(answers)}`);
      assert.equal(r.causes[0]!.match, 100);
      total++;
    }
  }
  assert.ok(total > 500);
});

test('cada causa puede aparecer como la más probable o entre las tres primeras', () => {
  for (const p of PROBLEMS) {
    const seen = new Set<string>();
    for (const device of devices) {
      let combos: Record<string, string>[] = [{}];
      for (const q of questionsFor(p, device)) combos = combos.flatMap((c) => q.options.map((o) => ({ ...c, [q.id]: o.id })));
      combos.forEach((a) => diagnose(p, device, a).causes.forEach((c) => seen.add(c.id)));
    }
    assert.deepEqual([...seen].sort(), p.causes.map((c) => c.id).sort(), p.id);
  }
});

test('batería inflada genera alerta de seguridad', () => {
  const r = diagnose(problemById('bateria')!, 'celular', { sintoma: 'apaga', antiguedad: 'viejo', fisico: 'inflada' });
  assert.equal(r.causes[0]!.id, 'desgaste');
  assert.match(r.alerts[0]!, /inflada/);
});

test('preguntas y pasos cambian según el dispositivo', () => {
  const p = problemById('pantalla')!;
  assert.ok(questionsFor(p, 'computadora').some((q) => q.id === 'externo'));
  assert.ok(!questionsFor(p, 'celular').some((q) => q.id === 'externo'));
  const cause = problemById('bateria')!.causes[0]!;
  assert.notDeepEqual(stepsFor(cause, 'computadora'), stepsFor(cause, 'tablet'));
});

test('un cuestionario incompleto se rechaza', () => {
  assert.throws(() => diagnose(problemById('sonido')!, 'celular', {}), /Falta responder/);
});
