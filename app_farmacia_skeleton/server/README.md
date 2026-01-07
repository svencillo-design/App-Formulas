Server scaffold for App Farmacia

.env.example contains required environment variables.

Twilio:
- To enable SMS sending set TWILIO_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM_NUMBER in env.
- If not set, OTP flow runs in mock mode (OTP printed to server logs).

DB migrations:
- server/migrations/001_create_tables.sql
- server/migrations/002_sessions_and_pharmacies.sql
- server/migrations/003_refresh_tokens_and_admin.sql

Auth endpoints:
- POST /api/v1/auth/send-otp   { phone }
- POST /api/v1/auth/verify-otp { phone, otp, device_info } -> returns accessToken, refreshToken
- POST /api/v1/auth/refresh    { refreshToken } -> returns accessToken
- POST /api/v1/auth/logout     { refreshToken } -> revokes refresh token

Dev environment (docker-compose.dev.yml) includes:
- Postgres, Redis, LocalStack (S3) and server.

Kubernetes:
- k8s/deployment.yaml and k8s/service.yaml are templates. Replace REPLACE_IMAGE with your image.
- Use k8s/secret-example.yaml to create secrets via kubectl.

CI/CD:
- .github/workflows/cd-deploy.yml builds and pushes Docker image and can deploy to EKS or GKE based on secrets.DEPLOY_TARGET.

See DEV_SETUP.md for steps to initialize LocalStack S3 bucket and run migrations.
