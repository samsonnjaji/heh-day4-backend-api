const request = require('supertest');
const app = require('../src/app');
const { resetStore } = require('../src/data/store');

beforeEach(() => {
  process.env.JWT_SECRET = 'test_access_secret';
  process.env.JWT_REFRESH_SECRET = 'test_refresh_secret';
  resetStore();
});

describe('Day 4 API tests', () => {
  test('successful registration returns 201 with correct fields', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Samson Njaji',
        email: 'samson@example.com',
        phone: '0712345678',
        password: 'Password1',
        role: 'freelancer'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('samson@example.com');
    expect(res.body.data.user.role).toBe('freelancer');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('login with wrong password returns 401', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Employer User',
        email: 'employer@example.com',
        phone: '254712345678',
        password: 'Password1',
        role: 'employer'
      });

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'employer@example.com',
        password: 'WrongPassword1'
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('freelancer cannot POST a job and receives 403', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Freelancer User',
        email: 'freelancer@example.com',
        phone: '0711111111',
        password: 'Password1',
        role: 'freelancer'
      });

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'freelancer@example.com', password: 'Password1' });

    const res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${login.body.data.accessToken}`)
      .send({
        title: 'Build landing page',
        description: 'Build a responsive landing page for a small business website.',
        category: 'Web Development',
        location: 'Nairobi',
        budget: 25000
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });
});
