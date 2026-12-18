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

async function createPatient(agent: Awaited<ReturnType<typeof loginAs>>, overrides: Partial<typeof patientInput> = {}) {
  const response = await agent.post('/api/patients').send({ ...patientInput, ...overrides }).expect(201);
  return response.body as typeof patientInput & { id: string };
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
  it('creates and lists a patient without an address', async () => {
    const a = await loginAs('a');
    const input = { firstName: 'Maya', lastName: 'Testa', dateOfBirth: '1990-04-12', status: 'active' };
    const created = await a.post('/api/patients').send(input).expect(201);
    expect(created.body).toMatchObject({ ...input, addressLine1: null, city: null, state: null, postalCode: null });
    const list = await a.get('/api/patients').expect(200);
    expect(list.body.total).toBe(1);
    expect(list.body.items[0].id).toBe(created.body.id);
    const detail = await a.get(`/api/patients/${created.body.id}`).expect(200);
    expect(detail.body).toMatchObject(input);
  });

  it('returns the requested page and total and enforces page-size limits', async () => {
    const { a } = await setup();
    for (let i = 1; i <= 12; i += 1) {
      await createPatient(a, { firstName: 'Roster', lastName: `Patient ${String(i).padStart(2, '0')}` });
    }

    const secondPage = await a.get('/api/patients')
      .query({ search: 'Roster', page: 2, pageSize: 5, sort: 'lastName', order: 'asc' })
      .expect(200);
    expect(secondPage.body).toMatchObject({ total: 12, page: 2, pageSize: 5 });
    expect(secondPage.body.items.map((p: { lastName: string }) => p.lastName)).toEqual([
      'Patient 06', 'Patient 07', 'Patient 08', 'Patient 09', 'Patient 10',
    ]);

    const minimum = await a.get('/api/patients').query({ search: 'Roster', pageSize: 1 }).expect(200);
    expect(minimum.body.items).toHaveLength(1);
    expect(minimum.body.total).toBe(12);
    const maximum = await a.get('/api/patients').query({ search: 'Roster', pageSize: 100 }).expect(200);
    expect(maximum.body.items).toHaveLength(12);
    await a.get('/api/patients').query({ pageSize: 0 }).expect(400);
    await a.get('/api/patients').query({ pageSize: 101 }).expect(400);
  });

  it('applies search and multiple statuses before pagination and counts the matches', async () => {
    const { a } = await setup();
    const group = [
      { lastName: 'Filtergroup 01', status: 'inquiry' },
      { lastName: 'Filtergroup 02', status: 'active' },
      { lastName: 'Filtergroup 03', status: 'onboarding' },
      { lastName: 'Filtergroup 04', status: 'churned' },
    ] as const;
    for (const patient of group) await createPatient(a, { firstName: 'Filtergroup', ...patient });

    const firstPage = await a.get('/api/patients').query({
      search: 'Filtergroup', statuses: ['active', 'inquiry'], page: 1, pageSize: 1,
    }).expect(200);
    expect(firstPage.body.total).toBe(2);
    expect(firstPage.body.items.map((p: { status: string }) => p.status)).toEqual(['inquiry']);

    const secondPage = await a.get('/api/patients').query({
      search: 'Filtergroup', statuses: ['active', 'inquiry'], page: 2, pageSize: 1,
    }).expect(200);
    expect(secondPage.body.total).toBe(2);
    expect(secondPage.body.items.map((p: { status: string }) => p.status)).toEqual(['active']);

    const singleStatus = await a.get('/api/patients').query({ search: 'Filtergroup', status: 'active' }).expect(200);
    expect(singleStatus.body.total).toBe(1);
    const allStatuses = await a.get('/api/patients').query({ search: 'Filtergroup' }).expect(200);
    expect(allStatuses.body.total).toBe(4);
    await a.get('/api/patients').query({ statuses: ['active', 'unknown'] }).expect(400);
  });

  it('sorts in both directions and keeps ties ordered by patient ID', async () => {
    const { a } = await setup();
    for (const lastName of ['Sorting Alpha', 'Sorting Beta', 'Sorting Twin', 'Sorting Twin']) {
      await createPatient(a, { firstName: 'Sorting', lastName });
    }

    const ascending = await a.get('/api/patients')
      .query({ search: 'Sorting', sort: 'lastName', order: 'asc', pageSize: 100 }).expect(200);
    const descending = await a.get('/api/patients')
      .query({ search: 'Sorting', sort: 'lastName', order: 'desc', pageSize: 100 }).expect(200);

    expect(ascending.body.items.map((p: { lastName: string }) => p.lastName)).toEqual([
      'Sorting Alpha', 'Sorting Beta', 'Sorting Twin', 'Sorting Twin',
    ]);
    expect(descending.body.items.map((p: { lastName: string }) => p.lastName)).toEqual([
      'Sorting Twin', 'Sorting Twin', 'Sorting Beta', 'Sorting Alpha',
    ]);
    const tieIdsAscending = ascending.body.items
      .filter((p: { lastName: string }) => p.lastName === 'Sorting Twin')
      .map((p: { id: string }) => p.id);
    const tieIdsDescending = descending.body.items
      .filter((p: { lastName: string }) => p.lastName === 'Sorting Twin')
      .map((p: { id: string }) => p.id);
    expect(tieIdsDescending).toEqual(tieIdsAscending);
  });

  it('applies multi-status filters within the signed-in provider scope', async () => {
    const { a, b } = await setup();
    const providerBPatient = await createPatient(b, { firstName: 'Other', status: 'active' });

    const providerBList = await b.get('/api/patients')
      .query({ statuses: ['active', 'inquiry'] }).expect(200);
    expect(providerBList.body.total).toBe(1);
    expect(providerBList.body.items.map((p: { id: string }) => p.id)).toEqual([providerBPatient.id]);

    const providerBSearch = await b.get('/api/patients')
      .query({ search: 'Maya', statuses: ['active', 'inquiry'] }).expect(200);
    expect(providerBSearch.body.total).toBe(0);
    const providerAList = await a.get('/api/patients')
      .query({ statuses: ['active', 'inquiry'] }).expect(200);
    expect(providerAList.body.total).toBe(1);
  });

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
