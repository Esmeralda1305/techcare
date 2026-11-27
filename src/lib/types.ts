export type DeviceType = 'celular' | 'computadora' | 'tablet';
export type ProblemId = 'bateria' | 'pantalla' | 'lentitud' | 'internet' | 'sonido' | 'encendido';
/** "movil" agrupa celular y tablet; "pc" es computadora. */
export type DeviceGroup = 'movil' | 'pc';

export interface Option {
  id: string;
  label: string;
  /** Puntos que esta respuesta suma a cada causa posible. */
  weights: Record<string, number>;
  /** Advertencia de seguridad que se muestra si se elige esta respuesta. */
  alert?: string;
}
export interface Question { id: string; text: string; only?: DeviceGroup; options: Option[] }
export interface Cause {
  id: string;
  title: string;
  description: string;
  only?: DeviceGroup;
  steps: string[];
  /** Pasos alternativos para computadora. */
  stepsPc?: string[];
}
export interface Problem {
  id: ProblemId;
  title: string;
  summary: string;
  wikiTitle: string;
  questions: Question[];
  causes: Cause[];
}

export interface CauseScore { id: string; score: number; match: number }

export type SyncStatus = 'pending' | 'synced' | 'error';

export interface Diagnosis {
  id: string;
  deviceType: DeviceType;
  brand: string;
  model: string;
  problemId: ProblemId;
  answers: Record<string, string>;
  causes: CauseScore[];
  alerts: string[];
  resolved: boolean | null;
  createdAt: string;
  updatedAt: string;
  /** Borrado lógico: se conserva hasta confirmar la eliminación en el servidor. */
  deleted: boolean;
  syncStatus: SyncStatus;
  syncError?: string;
}
