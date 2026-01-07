const express = require('express');
const router = express.Router();
const { S3Client, GetObjectCommand, GetObjectCommandOutput } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const { authMiddleware } = require('../lib/auth');

const s3 = new S3Client({ region: process.env.AWS_REGION });

router.get('/orders/:orderId/files/:fileId/presign', authMiddleware, async (req,res)=>{
  const { orderId, fileId } = req.params;
  // check ownership / pharmacy permissions
  const f = await pool.query('SELECT of.s3_key, o.pharmacy_id FROM order_files of JOIN orders o ON o.id=of.order_id WHERE of.id=$1 AND of.order_id=$2', [fileId, orderId]);
  if(f.rowCount === 0) return res.status(404).json({ error:'not_found' });
  const { s3_key, pharmacy_id } = f.rows[0];
  // authorize: client can access own order OR admin of pharmacy
  if(req.user.role === 'client'){
    // check order user is same
    const ord = await pool.query('SELECT user_id FROM orders WHERE id=$1', [orderId]);
    if(ord.rowCount === 0) return res.status(404).json({ error:'order_not_found' });
    if(ord.rows[0].user_id !== req.user.id) return res.status(403).json({ error:'forbidden' });
  } else if(req.user.role === 'admin'){
    if(req.user.pharmacy_id && req.user.pharmacy_id !== pharmacy_id) return res.status(403).json({ error:'forbidden' });
  }
  const cmd = new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: s3_key });
  const url = await getSignedUrl(s3, cmd, { expiresIn: 60 }); // 60s
  res.json({ url });
});

module.exports = router;
