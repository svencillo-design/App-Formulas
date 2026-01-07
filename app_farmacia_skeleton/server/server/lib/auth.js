const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const JWT_SECRET = process.env.JWT_SECRET || 'devsecret';

function generateAccessToken(user){
  // payload: id, role, pharmacy_id (if any)
  const payload = { id: user.id, role: user.role, pharmacy_id: user.pharmacy_id || null };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' });
}

function generateRefreshToken(user){
  const payload = { id: user.id };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '30d' });
}

async function authMiddleware(req, res, next){
  const header = req.headers.authorization;
  if(!header) return res.status(401).json({ error:'no_auth' });
  const token = header.split(' ')[1];
  try{
    const payload = jwt.verify(token, JWT_SECRET);
    // attach user minimal info
    req.user = payload;
    next();
  }catch(e){
    return res.status(401).json({ error:'invalid_token' });
  }
}

module.exports = { generateAccessToken, generateRefreshToken, authMiddleware };
