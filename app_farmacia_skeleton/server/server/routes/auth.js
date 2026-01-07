const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const { generateAccessToken, generateRefreshToken } = require('../lib/auth');

// NOTE: This mock implements a simple OTP "send" and "verify" flow for demonstration.
// In production use a real OTP service and proper rate-limiting.

const otps = {}; // in-memory OTPs for mock

router.post('/send-otp', async (req,res)=>{
  const { phone } = req.body;
  if(!phone) return res.status(400).json({ error:'phone required' });
  const otp = String(Math.floor(100000 + Math.random()*900000));
  otps[phone] = otp;
  console.log('Mock OTP for', phone, otp);
  // In real app: send via SMS provider
  res.json({ ok:true, message: 'otp_sent_mock' });
});

router.post('/verify-otp', async (req,res)=>{
  const { phone, otp, device_info } = req.body;
  if(!phone || !otp) return res.status(400).json({ error:'phone and otp required' });
  const expected = otps[phone];
  if(!expected || expected !== String(otp)) return res.status(400).json({ error:'invalid_otp' });

  // find or create user
  const userRes = await pool.query('SELECT * FROM users WHERE phone=$1 LIMIT 1', [phone]);
  let user;
  if(userRes.rowCount === 0){
    const insert = await pool.query('INSERT INTO users (phone, role, created_at) VALUES ($1,$2,now()) RETURNING *', [phone, 'client']);
    user = insert.rows[0];
  } else {
    user = userRes.rows[0];
  }

  // create session
  const sessionRes = await pool.query('INSERT INTO sessions (user_id, device_info) VALUES ($1,$2) RETURNING id', [user.id, device_info || null]);
  const sessionId = sessionRes.rows[0].id;

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  res.json({ accessToken, refreshToken, user: { id: user.id, phone: user.phone, role: user.role } });
});

router.post('/refresh', async (req,res)=>{
  const { refreshToken } = req.body;
  if(!refreshToken) return res.status(400).json({ error:'refresh required' });
  try{
    const payload = require('jsonwebtoken').verify(refreshToken, process.env.JWT_SECRET || 'devsecret');
    const userRes = await pool.query('SELECT * FROM users WHERE id=$1', [payload.id]);
    if(userRes.rowCount === 0) return res.status(404).json({ error:'user_not_found' });
    const user = userRes.rows[0];
    const accessToken = generateAccessToken(user);
    res.json({ accessToken });
  }catch(e){
    res.status(401).json({ error:'invalid_refresh' });
  }
});

module.exports = router;
