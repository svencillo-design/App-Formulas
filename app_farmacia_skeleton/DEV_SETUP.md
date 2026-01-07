Development setup (docker-compose)
================================

1. Start services:
   docker-compose -f docker-compose.dev.yml up --build

2. Create S3 bucket in LocalStack (once):
   aws --endpoint-url=http://localhost:4566 s3 mb s3://localstack-bucket

3. Run DB migrations:
   psql postgresql://user:pass@localhost:5432/appdb -f server/migrations/001_create_tables.sql
   psql postgresql://user:pass@localhost:5432/appdb -f server/migrations/002_sessions_and_pharmacies.sql
   psql postgresql://user:pass@localhost:5432/appdb -f server/migrations/003_refresh_tokens_and_admin.sql

4. Start server (already started by compose). API available at http://localhost:3000
