export * from './auth';
export * from './patient';
export * from './status';

export type HealthResponse = {
  status: 'ok' | 'error';
  database: 'up' | 'down';
};
