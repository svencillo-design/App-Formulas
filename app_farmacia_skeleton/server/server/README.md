Server scaffold for App Farmacia

.env.example contains required environment variables.

New routes:
- POST /api/v1/auth/send-otp   { phone }
- POST /api/v1/auth/verify-otp { phone, otp, device_info }
- POST /api/v1/pharmacies      (admin only)
- GET /api/v1/pharmacies/:id
- POST /api/v1/phones/pharmacy/:pharmacyId (admin only)
- GET /api/v1/phones/pharmacy/:pharmacyId
- GET /api/v1/orders/:orderId/files/:fileId/presign  (auth)

Run tests:
  cd server
  npm install
  npm test
