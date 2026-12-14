export * from './auth';

export type HealthResponse = {
  status: 'ok' | 'error';
  database: 'up' | 'down';
};

export const PATIENT_STATUSES = ['inquiry', 'onboarding', 'active', 'churned'] as const;
export type PatientStatus = (typeof PATIENT_STATUSES)[number];
