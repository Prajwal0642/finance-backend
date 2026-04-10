/**
 * Integration tests using supertest + a real test DB.
 * Set TEST_DB_* env vars or use the same DB with test data isolation.
 *
 * Run:  npm test
 */
const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/db');

let adminToken;
let analystToken;
let viewerToken;
let createdRecordId;
let createdUserId;

// ── Helpers ───────────────────────────────────────────────────────────────────
const post = (url, body, token) => {
  const req = request(app).post(url).send(body);
  if (token) req.set('Authorization', `Bearer ${token}`);
  return req;
};

const get = (url, token, query = {}) => {
  const req = request(app).get(url).query(query);
  if (token) req.set('Authorization', `Bearer ${token}`);
  return req;
};

const patch = (url, body, token) => {
  const req = request(app).patch(url).send(body);
  if (token) req.set('Authorization', `Bearer ${token}`);
  return req;
};

const del = (url, token) => {
  const req = request(app).delete(url);
  if (token) req.set('Authorization', `Bearer ${token}`);
  return req;
};

// ── Setup / Teardown ──────────────────────────────────────────────────────────
beforeAll(async () => {
  // Register test users
  await post('/api/auth/register', {
    name: 'Test Admin', email: 'testadmin@test.com', password: 'pass123', role: 'admin',
  });
  await post('/api/auth/register', {
    name: 'Test Analyst', email: 'testanalyst@test.com', password: 'pass123', role: 'analyst',
  });
  await post('/api/auth/register', {
    name: 'Test Viewer', email: 'testviewer@test.com', password: 'pass123', role: 'viewer',
  });

  // Login to get tokens
  const adminRes   = await post('/api/auth/login', { email: 'testadmin@test.com',   password: 'pass123' });
  const analystRes = await post('/api/auth/login', { email: 'testanalyst@test.com', password: 'pass123' });
  const viewerRes  = await post('/api/auth/login', { email: 'testviewer@test.com',  password: 'pass123' });

  adminToken   = adminRes.body.token;
  analystToken = analystRes.body.token;
  viewerToken  = viewerRes.body.token;
});

afterAll(async () => {
  // Clean up test data
  await db.query("DELETE FROM financial_records WHERE category = 'Test'");
  await db.query("DELETE FROM users WHERE email LIKE '%@test.com'");
  await db.end();
});

// ── Auth ──────────────────────────────────────────────────────────────────────
describe('Auth', () => {
  test('POST /api/auth/register — duplicate email returns 409', async () => {
    const res = await post('/api/auth/register', {
      name: 'Dup', email: 'testadmin@test.com', password: 'pass123',
    });
    expect(res.status).toBe(409);
  });

  test('POST /api/auth/login — wrong password returns 401', async () => {
    const res = await post('/api/auth/login', { email: 'testadmin@test.com', password: 'wrong' });
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me — returns authenticated user', async () => {
    const res = await get('/api/auth/me', adminToken);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('testadmin@test.com');
  });

  test('GET /api/auth/me — no token returns 401', async () => {
    const res = await get('/api/auth/me', null);
    expect(res.status).toBe(401);
  });
});

// ── Records ───────────────────────────────────────────────────────────────────
describe('Financial Records', () => {
  test('POST /api/records — analyst can create', async () => {
    const res = await post('/api/records', {
      amount: 500, type: 'income', category: 'Test', record_date: '2024-06-01',
    }, analystToken);
    expect(res.status).toBe(201);
    createdRecordId = res.body.record.id;
  });

  test('POST /api/records — viewer cannot create (403)', async () => {
    const res = await post('/api/records', {
      amount: 100, type: 'expense', category: 'Test', record_date: '2024-06-01',
    }, viewerToken);
    expect(res.status).toBe(403);
  });

  test('GET /api/records — viewer can list records', async () => {
    const res = await get('/api/records', viewerToken);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.records)).toBe(true);
  });

  test('GET /api/records — filter by type', async () => {
    const res = await get('/api/records', analystToken, { type: 'income' });
    expect(res.status).toBe(200);
    res.body.records.forEach((r) => expect(r.type).toBe('income'));
  });

  test('PATCH /api/records/:id — analyst can update', async () => {
    const res = await patch(`/api/records/${createdRecordId}`, { amount: 750 }, analystToken);
    expect(res.status).toBe(200);
    expect(parseFloat(res.body.record.amount)).toBe(750);
  });

  test('DELETE /api/records/:id — viewer cannot delete (403)', async () => {
    const res = await del(`/api/records/${createdRecordId}`, viewerToken);
    expect(res.status).toBe(403);
  });

  test('DELETE /api/records/:id — admin can soft delete', async () => {
    const res = await del(`/api/records/${createdRecordId}`, adminToken);
    expect(res.status).toBe(200);
  });

  test('GET /api/records/:id — deleted record returns 404', async () => {
    const res = await get(`/api/records/${createdRecordId}`, adminToken);
    expect(res.status).toBe(404);
  });
});

// ── Users ─────────────────────────────────────────────────────────────────────
describe('User Management', () => {
  test('GET /api/users — admin can list users', async () => {
    const res = await get('/api/users', adminToken);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.users)).toBe(true);
  });

  test('GET /api/users — analyst cannot access (403)', async () => {
    const res = await get('/api/users', analystToken);
    expect(res.status).toBe(403);
  });

  test('POST /api/users — admin can create user', async () => {
    const res = await post('/api/users', {
      name: 'New User', email: 'newuser@test.com', password: 'pass123', role: 'viewer',
    }, adminToken);
    expect(res.status).toBe(201);
    createdUserId = res.body.user.id;
  });

  test('PATCH /api/users/:id — admin can deactivate user', async () => {
    const res = await patch(`/api/users/${createdUserId}`, { is_active: false }, adminToken);
    expect(res.status).toBe(200);
    expect(res.body.user.is_active).toBe(false);
  });
});

// ── Dashboard ─────────────────────────────────────────────────────────────────
describe('Dashboard', () => {
  test('GET /api/dashboard/summary — analyst can access', async () => {
    const res = await get('/api/dashboard/summary', analystToken);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('total_income');
    expect(res.body).toHaveProperty('net_balance');
  });

  test('GET /api/dashboard/summary — viewer cannot access (403)', async () => {
    const res = await get('/api/dashboard/summary', viewerToken);
    expect(res.status).toBe(403);
  });

  test('GET /api/dashboard/categories — returns category totals', async () => {
    const res = await get('/api/dashboard/categories', adminToken);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.category_totals)).toBe(true);
  });

  test('GET /api/dashboard/trends/monthly — returns monthly trends', async () => {
    const res = await get('/api/dashboard/trends/monthly', analystToken, { year: 2024 });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.monthly_trends)).toBe(true);
  });

  test('GET /api/dashboard/recent — returns recent activity', async () => {
    const res = await get('/api/dashboard/recent', analystToken, { limit: 5 });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.recent_activity)).toBe(true);
  });
});

// ── Validation ────────────────────────────────────────────────────────────────
describe('Validation', () => {
  test('POST /api/records — missing required fields returns 422', async () => {
    const res = await post('/api/records', { amount: -50 }, analystToken);
    expect(res.status).toBe(422);
    expect(res.body).toHaveProperty('details');
  });

  test('POST /api/auth/login — invalid email returns 422', async () => {
    const res = await post('/api/auth/login', { email: 'not-an-email', password: 'pass' });
    expect(res.status).toBe(422);
  });
});
