const request = require('supertest');
const fs = require('fs');
const path = require('path');
const app = require('../index');

describe('Orders API', () => {
  it('returns 400 without pharmacy_id', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .attach('pdf', Buffer.from('test'), { filename: 't.pdf', contentType: 'application/pdf' });
    expect(res.statusCode).toBe(400);
  });
});
