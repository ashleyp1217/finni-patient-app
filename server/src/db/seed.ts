import argon2 from 'argon2';
import { inArray } from 'drizzle-orm';
import { PATIENT_STATUSES } from '@patient-app/shared';
import { db, pool } from './index';
import { patients, providers } from './schema';

const DEMO_PASSWORD = 'demo-password-123';
const demoProviders = [
  { email: 'provider.a@example.com', name: 'Dr. Avery Demo' },
  { email: 'provider.b@example.com', name: 'Dr. Blake Demo' },
];
const firstNames = ['Maya', 'Leo', 'Priya', 'Omar', 'Elena', 'Jonah'];
const lastNames = ['Testa', 'Sample', 'Fakely', 'Mockford', 'Placeholder'];

const pad = (n: number) => String(n).padStart(2, '0');

function fakePatient(providerId: string, i: number) {
  return {
    providerId,
    firstName: firstNames[i % firstNames.length]!,
    middleName: i % 3 === 0 ? 'Quinn' : null,
    lastName: lastNames[i % lastNames.length]!,
    dateOfBirth: `${1950 + ((i * 7) % 55)}-${pad((i % 12) + 1)}-${pad((i % 28) + 1)}`,
    status: PATIENT_STATUSES[i % PATIENT_STATUSES.length],
    addressLine1: `${100 + i} Example Street`,
    city: 'Springfield',
    state: 'CA',
    postalCode: '90000',
  };
}

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed a production database');
  }
  const passwordHash = await argon2.hash(DEMO_PASSWORD);

  await db.transaction(async (tx) => {
    // Re-running replaces only the demo accounts; their patients cascade.
    await tx.delete(providers).where(
      inArray(providers.email, demoProviders.map((p) => p.email)),
    );
    const created = await tx
      .insert(providers)
      .values(demoProviders.map((p) => ({ ...p, passwordHash })))
      .returning({ id: providers.id });

    for (const { id } of created) {
      await tx.insert(patients).values(Array.from({ length: 30 }, (_, i) => fakePatient(id, i)));
    }
  });
  console.log('Seeded 2 providers with 30 patients each.');
}

try {
  await seed();
} finally {
  await pool.end();
}
