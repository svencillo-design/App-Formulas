const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const { authMiddleware } = require('../lib/auth');

// create pharmacy (admin internal endpoint)
router.post('/', authMiddleware, async (req,res)=>{
  if(req.user.role !== 'admin') return res.status(403).json({ error:'forbidden' });
  const { name, address, numero_cliente } = req.body;
  if(!name || !numero_cliente) return res.status(400).json({ error:'name and numero_cliente required' });
  const ins = await pool.query('INSERT INTO pharmacies (name,address,numero_cliente,admin_user_id) VALUES ($1,$2,$3,$4) RETURNING *', [name,address,numero_cliente, req.user.id]);
  res.status(201).json({ pharmacy: ins.rows[0] });
});

router.get('/:id', authMiddleware, async (req,res)=>{
  const id = req.params.id;
  const p = await pool.query('SELECT id,name,address,numero_cliente,created_at FROM pharmacies WHERE id=$1', [id]);
  if(p.rowCount === 0) return res.status(404).json({ error:'not_found' });
  res.json({ pharmacy: p.rows[0] });
});

router.patch('/:id', authMiddleware, async (req,res)=>{
  if(req.user.role !== 'admin') return res.status(403).json({ error:'forbidden' });
  const id = req.params.id;
  const { numero_cliente, name, address } = req.body;
  const upd = await pool.query('UPDATE pharmacies SET numero_cliente=COALESCE($1, numero_cliente), name=COALESCE($2,name), address=COALESCE($3,address) WHERE id=$4 RETURNING *', [numero_cliente, name, address, id]);
  if(upd.rowCount === 0) return res.status(404).json({ error:'not_found' });
  res.json({ pharmacy: upd.rows[0] });
});

module.exports = router;
