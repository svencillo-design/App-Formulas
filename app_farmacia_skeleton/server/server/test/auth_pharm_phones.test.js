const request = require('supertest');
const app = require('../index');

describe('Auth, Pharmacies and Phones', () => {
  it('send OTP and verify mock', async () => {
    const phone = '+34123456789';
    await request(app).post('/api/v1/auth/send-otp').send({ phone }).expect(200);
    // We can't read the in-memory OTP here, but endpoint returns ok.
    // This test ensures route exists and returns 200.
  });

  it('creates pharmacy with admin forbidden for anonymous', async () => {
    await request(app).post('/api/v1/pharmacies').send({ name: 'Test', numero_cliente: '0001' }).expect(401);
  });

  it('adding phone without auth is 401', async () => {
    await request(app).post('/api/v1/phones/pharmacy/11111111-1111-1111-1111-111111111111').send({ phone_number: '+349000' }).expect(401);
  });
});
