import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { pool } from '../src/db/index';
import { loginAs, resetDatabase } from './helpers';

beforeEach(resetDatabase);
afterAll(() => pool.end());

const login = (email: string, password: string) =>
  request(app).post('/api/auth/login').send({ email, password });

describe('authentication', () => {
  it('returns the current provider without the password hash', async () => {
    const agent = await loginAs('a');
    const res = await agent.get('/api/auth/me').expect(200);
    expect(res.body.email).toBe('a@example.com');
    expect(res.body).not.toHaveProperty('passwordHash');
  });

  it('gives the same response for a wrong password and an unknown email', async () => {
    const wrong = await login('a@example.com', 'nope').expect(401);
    const unknown = await login('nobody@example.com', 'nope').expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('ends the session on logout', async () => {
    const agent = await loginAs('a');
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  // Keep last: it uses up this file's rate limit.
  it('rate limits repeated failures', async () => {
    let status = 0;
    for (let i = 0; i < 11; i++) {
      status = (await login('a@example.com', 'nope')).status;
    }
    expect(status).toBe(429);
  });
});
