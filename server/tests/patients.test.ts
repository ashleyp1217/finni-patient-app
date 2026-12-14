import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { pool } from '../src/db/index';
import { loginAs, patientInput, resetDatabase } from './helpers';

beforeEach(resetDatabase);
afterAll(() => pool.end());

async function setup() {
  const a = await loginAs('a');
  const b = await loginAs('b');
  const res = await a.post('/api/patients').send(patientInput).expect(201);
  return { a, b, id: res.body.id as string };
}

describe('access control', () => {
  it('requires login', async () => {
    const id = '00000000-0000-4000-8000-000000000000';
    await request(app).get('/api/patients').expect(401);
    await request(app).post('/api/patients').send(patientInput).expect(401);
    await request(app).get(`/api/patients/${id}`).expect(401);
    await request(app).patch(`/api/patients/${id}`).send({ city: 'X' }).expect(401);
  });

  it("hides Provider A's patient from Provider B", async () => {
    const { a, b, id } = await setup();
    await b.get(`/api/patients/${id}`).expect(404);
    await b.patch(`/api/patients/${id}`).send({ status: 'churned' }).expect(404);
    const list = await b.get('/api/patients').expect(200);
    expect(list.body.total).toBe(0);

    const unchanged = await a.get(`/api/patients/${id}`).expect(200);
    expect(unchanged.body.status).toBe('inquiry');
  });

  it('rejects a providerId in the request body', async () => {
    const { b, id } = await setup();
    await b
      .post('/api/patients')
      .send({ ...patientInput, providerId: id })
      .expect(400);
  });
});

describe('patients', () => {
  it('rejects a future date of birth', async () => {
    const a = await loginAs('a');
    const res = await a
      .post('/api/patients')
      .send({ ...patientInput, dateOfBirth: '2999-01-01' })
      .expect(400);
    expect(res.body.error.fields).toHaveProperty('dateOfBirth');
  });

  it('keeps other fields on a partial update', async () => {
    const { a, id } = await setup();
    const res = await a.patch(`/api/patients/${id}`).send({ status: 'active' }).expect(200);
    expect(res.body).toMatchObject({ status: 'active', middleName: 'Quinn' });
  });

  it('searches by name and treats wildcards literally', async () => {
    const { a } = await setup();
    const found = await a.get('/api/patients').query({ search: 'may test' }).expect(200);
    expect(found.body.total).toBe(1);
    const wildcard = await a.get('/api/patients').query({ search: '%' }).expect(200);
    expect(wildcard.body.total).toBe(0);
  });
});
