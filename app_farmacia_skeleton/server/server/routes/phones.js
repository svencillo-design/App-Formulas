const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const { authMiddleware } = require('../lib/auth');

// List phones for a pharmacy
router.get('/pharmacy/:pharmacyId', authMiddleware, async (req,res)=>{
  const { pharmacyId } = req.params;
  const list = await pool.query('SELECT id, phone_number, active, created_at FROM phones WHERE pharmacy_id=$1', [pharmacyId]);
  res.json({ phones: list.rows });
});

// Add phone
router.post('/pharmacy/:pharmacyId', authMiddleware, async (req,res)=>{
  if(req.user.role !== 'admin') return res.status(403).json({ error:'forbidden' });
  const { phone_number } = req.body;
  if(!phone_number) return res.status(400).json({ error:'phone_number required' });
  const ins = await pool.query('INSERT INTO phones (pharmacy_id, phone_number) VALUES ($1,$2) RETURNING *', [req.params.pharmacyId, phone_number]);
  res.status(201).json({ phone: ins.rows[0] });
});

// Activate/deactivate
router.patch('/:id', authMiddleware, async (req,res)=>{
  if(req.user.role !== 'admin') return res.status(403).json({ error:'forbidden' });
  const { active } = req.body;
  const upd = await pool.query('UPDATE phones SET active=$1 WHERE id=$2 RETURNING *', [active, req.params.id]);
  if(upd.rowCount === 0) return res.status(404).json({ error:'not_found' });
  res.json({ phone: upd.rows[0] });
});

module.exports = router;
