const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
const crypto = require('crypto');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const JWT_SECRET = process.env.JWT_SECRET || 'devsecret';

function generateAccessToken(user){
  const payload = { id: user.id, role: user.role, pharmacy_id: user.pharmacy_id || null };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' });
}

function generateRefreshToken(){
  return crypto.randomBytes(48).toString('hex');
}

async function storeRefreshToken(sessionId, token){
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  await pool.query('INSERT INTO refresh_tokens (session_id, token_hash) VALUES ($1,$2)', [sessionId, hash]);
}

async function revokeRefreshToken(token){
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  await pool.query('UPDATE refresh_tokens SET revoked=true WHERE token_hash=$1', [hash]);
}

async function verifyRefreshToken(token){
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  const res = await pool.query('SELECT rt.id, rt.revoked, s.user_id FROM refresh_tokens rt JOIN sessions s ON s.id=rt.session_id WHERE rt.token_hash=$1', [hash]);
  if(res.rowCount === 0) return null;
  if(res.rows[0].revoked) return null;
  return res.rows[0];
}

async function authMiddleware(req, res, next){
  const header = req.headers.authorization;
  if(!header) return res.status(401).json({ error:'no_auth' });
  const token = header.split(' ')[1];
  try{
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  }catch(e){
    return res.status(401).json({ error:'invalid_token' });
  }
}

module.exports = { generateAccessToken, generateRefreshToken, storeRefreshToken, revokeRefreshToken, verifyRefreshToken, authMiddleware };
