import argon2 from 'argon2';
import request from 'supertest';
import { app } from '../src/app';
import { db } from '../src/db/index';
import { providers, session } from '../src/db/schema';

export const PASSWORD = 'test-password-123';

export const patientInput = {
  firstName: 'Maya',
  middleName: 'Quinn',
  lastName: 'Testa',
  dateOfBirth: '1990-04-12',
  status: 'inquiry',
  addressLine1: '1 Example Street',
  city: 'Springfield',
  state: 'CA',
  postalCode: '90000',
};

export async function resetDatabase() {
  await db.delete(session);
  await db.delete(providers); // patients cascade
  const passwordHash = await argon2.hash(PASSWORD);
  await db.insert(providers).values([
    { email: 'a@example.com', name: 'Provider A', passwordHash },
    { email: 'b@example.com', name: 'Provider B', passwordHash },
  ]);
}

/** Returns a client that keeps its session cookie. */
export async function loginAs(who: 'a' | 'b') {
  const agent = request.agent(app);
  await agent
    .post('/api/auth/login')
    .send({ email: `${who}@example.com`, password: PASSWORD })
    .expect(200);
  return agent;
}
