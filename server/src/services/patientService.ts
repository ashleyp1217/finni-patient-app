import { and, asc, count, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import type { CreatePatientInput, ListPatientsQuery, UpdatePatientInput } from '@patient-app/shared';
import { db } from '../db/index';
import { patients } from '../db/schema';

// Every function takes providerId first and filters or sets it.
const owned = (providerId: string, id: string) =>
  and(eq(patients.providerId, providerId), eq(patients.id, id));

export async function listPatients(providerId: string, query: ListPatientsQuery) {
  const { search, status, statuses, sort, order, page, pageSize } = query;

  // Each word must match one of the names. %, _ and \ are treated literally.
  const terms = (search ?? '').split(/\s+/).filter(Boolean);
  const matches = terms.map((term) => {
    const pattern = `%${term.replace(/[\\%_]/g, '\\$&')}%`;
    return or(
      ilike(patients.firstName, pattern),
      ilike(patients.middleName, pattern),
      ilike(patients.lastName, pattern),
    );
  });
  const selectedStatuses = statuses?.length ? statuses : status ? [status] : undefined;
  const where = and(
    eq(patients.providerId, providerId),
    selectedStatuses ? inArray(patients.status, selectedStatuses) : undefined,
    ...matches,
  );
  const direction = order === 'asc' ? asc : desc;

  const [items, totals] = await Promise.all([
    db
      .select()
      .from(patients)
      .where(where)
      .orderBy(direction(patients[sort]), asc(patients.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ total: count() }).from(patients).where(where),
  ]);
  return { items, total: totals[0]?.total ?? 0, page, pageSize };
}

export async function getPatient(providerId: string, id: string) {
  const [patient] = await db.select().from(patients).where(owned(providerId, id));
  return patient;
}

export async function createPatient(providerId: string, input: CreatePatientInput) {
  const [patient] = await db
    .insert(patients)
    .values({ ...input, providerId })
    .returning();
  return patient;
}

export async function updatePatient(providerId: string, id: string, input: UpdatePatientInput) {
  const [patient] = await db.update(patients).set(input).where(owned(providerId, id)).returning();
  return patient;
}
