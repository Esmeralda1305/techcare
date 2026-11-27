import type { Cause, CauseScore, DeviceGroup, DeviceType, Problem, Question } from './types.ts';

export const groupOf = (device: DeviceType): DeviceGroup => (device === 'computadora' ? 'pc' : 'movil');

export function questionsFor(problem: Problem, device: DeviceType): Question[] {
  return problem.questions.filter((q) => !q.only || q.only === groupOf(device));
}

export function stepsFor(cause: Cause, device: DeviceType): string[] {
  return groupOf(device) === 'pc' && cause.stepsPc ? cause.stepsPc : cause.steps;
}

/**
 * Motor de diagnóstico básico (funciona 100 % sin internet):
 * suma los puntos de cada respuesta y ordena las causas de mayor a menor.
 * "match" es la coincidencia relativa a la causa con más puntos (0-100).
 */
export function diagnose(problem: Problem, device: DeviceType, answers: Record<string, string>) {
  const group = groupOf(device);
  const causes = problem.causes.filter((c) => !c.only || c.only === group);
  const score = new Map(causes.map((c) => [c.id, 0]));
  const alerts: string[] = [];

  for (const q of questionsFor(problem, device)) {
    const option = q.options.find((o) => o.id === answers[q.id]);
    if (!option) throw new Error(`Falta responder: ${q.text}`);
    for (const [causeId, points] of Object.entries(option.weights)) {
      if (score.has(causeId)) score.set(causeId, score.get(causeId)! + points);
    }
    if (option.alert && !alerts.includes(option.alert)) alerts.push(option.alert);
  }

  const ranked = [...score].filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const max = ranked[0]?.[1] ?? 0;
  const result: CauseScore[] = ranked.map(([id, s]) => ({ id, score: s, match: Math.round((s / max) * 100) }));
  return { causes: result, alerts };
}
