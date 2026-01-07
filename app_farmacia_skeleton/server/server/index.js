require('dotenv').config();
const express = require('express');
const multer = require('multer');
const fs = require('fs');
const { PDFDocument } = require('pdf-lib');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { Pool } = require('pg');
const Redis = require('ioredis');

const upload = multer({ dest: '/tmp/uploads' });
const app = express();
app.use(express.json());

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const redis = new Redis(process.env.REDIS_URL);
const s3 = new S3Client({ region: process.env.AWS_REGION });

// mount routes
const authRoutes = require('./routes/auth');
const pharmRoutes = require('./routes/pharmacies');
const phoneRoutes = require('./routes/phones');
const filesRoutes = require('./routes/files');

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/pharmacies', pharmRoutes);
app.use('/api/v1/phones', phoneRoutes);
app.use('/api/v1', filesRoutes);

app.get('/health', (req,res)=> res.json({ok:true}));

// Orders endpoints (kept simple)
app.post('/api/v1/orders', upload.any(), async (req,res)=>{
  try{
    const { user_id, pharmacy_id } = req.body;
    if(!pharmacy_id) return res.status(400).json({ error: 'pharmacy_id required' });

    // 1) Insert order
    const orderRes = await pool.query('INSERT INTO orders (pharmacy_id, user_id) VALUES ($1,$2) RETURNING id', [pharmacy_id, user_id || null]);
    const orderId = orderRes.rows[0].id;

    // 2) Combine images into PDF (if needed)
    let pdfPath = null;
    const images = (req.files || []).filter(f => f.mimetype && f.mimetype.startsWith('image/'));
    const pdfFile = (req.files || []).find(f => f.mimetype === 'application/pdf');

    if(pdfFile){
      pdfPath = pdfFile.path;
    } else if(images.length){
      const pdfDoc = await PDFDocument.create();
      for(const img of images){
        const imgBytes = fs.readFileSync(img.path);
        let embedded;
        if(img.mimetype === 'image/png'){
          embedded = await pdfDoc.embedPng(imgBytes);
        }else{
          embedded = await pdfDoc.embedJpg(imgBytes);
        }
        const page = pdfDoc.addPage([embedded.width, embedded.height]);
        page.drawImage(embedded, { x:0, y:0, width: embedded.width, height: embedded.height });
      }
      const pdfBytes = await pdfDoc.save();
      pdfPath = `/tmp/${orderId}.pdf`;
      fs.writeFileSync(pdfPath, pdfBytes);
    } else {
      return res.status(400).json({ error:'no file provided' });
    }

    // 3) Get numero_cliente for naming
    const pharm = await pool.query('SELECT numero_cliente FROM pharmacies WHERE id=$1', [pharmacy_id]);
    const numero_cliente = pharm.rows[0] ? pharm.rows[0].numero_cliente : 'unknown';
    const timestamp = new Date().toISOString().replace(/[:.]/g,'');
    const filename = `#${numero_cliente}_${orderId}_${timestamp}.pdf`;
    const s3Key = `orders/${pharmacy_id}/${filename}`;

    const pdfBuffer = fs.readFileSync(pdfPath);
    await s3.send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: s3Key, Body: pdfBuffer, ContentType: 'application/pdf' }));

    await pool.query('INSERT INTO order_files (order_id, s3_key, filename, pages_count) VALUES ($1,$2,$3,$4)', [orderId, s3Key, filename, 1]);

    // 4) Push to Redis sorted set with score = timestamp
    const score = Date.now();
    await redis.zadd(`phqueue_sorted:${pharmacy_id}`, score, orderId);
    const rank = await redis.zrank(`phqueue_sorted:${pharmacy_id}`, orderId);
    const position = rank !== null ? (rank + 1) : 1; // 1-based

    res.status(201).json({ orderId, position });
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'internal_error' });
  }finally{
    // cleanup uploaded temp files
    if(req.files){
      for(const f of req.files){
        try{ fs.unlinkSync(f.path); }catch(e){}
      }
    }
  }
});

app.patch('/api/v1/orders/:id/status', async (req,res)=>{
  const orderId = req.params.id;
  const { status } = req.body;
  if(!status) return res.status(400).json({ error: 'status required' });
  try{
    const upd = await pool.query('UPDATE orders SET status=$1, updated_at=now() WHERE id=$2 RETURNING pharmacy_id, user_id', [status, orderId]);
    if(upd.rowCount === 0) return res.status(404).json({ error:'order not found' });
    const { pharmacy_id, user_id } = upd.rows[0];
    if(status === 'ready'){
      await redis.zrem(`phqueue_sorted:${pharmacy_id}`, orderId);
      // send push to user (omitted in scaffold)
    }
    res.json({ ok:true });
  }catch(err){
    console.error(err);
    res.status(500).json({ error:'internal_error' });
  }
});

module.exports = app;

if(require.main === module){
  const port = process.env.PORT || 3000;
  app.listen(port, ()=> console.log('Server listening on', port));
}
