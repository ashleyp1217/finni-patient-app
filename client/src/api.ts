import type { CreatePatientInput, ListPatientsQuery, Provider } from '@patient-app/shared';

export type Patient = CreatePatientInput & { id: string };
export type PatientList = { items: Patient[]; total: number };

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error?.message ?? 'Cannot reach the server');
  return data as T;
}

export const api = {
  me: () =>
    request<Provider>('/auth/me').catch((err) => {
      if (err instanceof ApiError && err.status === 401) return null;
      throw err;
    }),
  login: (email: string, password: string) =>
    request<Provider>('/auth/login', 'POST', { email, password }),
  logout: () => request<void>('/auth/logout', 'POST'),
  listPatients: (query: Partial<ListPatientsQuery>) => {
    const entries = Object.entries(query).filter(([, v]) => v !== undefined && v !== '');
    const params = new URLSearchParams();
    for (const [key, value] of entries) {
      if (Array.isArray(value)) value.forEach((item) => params.append(key, String(item)));
      else params.set(key, String(value));
    }
    return request<PatientList>(`/patients?${params}`);
  },
  getPatient: (id: string) => request<Patient>(`/patients/${id}`),
  savePatient: (input: CreatePatientInput, id?: string) =>
    request<Patient>(id ? `/patients/${id}` : '/patients', id ? 'PATCH' : 'POST', input),
};
