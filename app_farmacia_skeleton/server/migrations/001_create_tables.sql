CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE pharmacies (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  address text,
  numero_cliente text NOT NULL,
  admin_user_id uuid,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE phones (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  pharmacy_id uuid REFERENCES pharmacies(id) ON DELETE CASCADE,
  phone_number text NOT NULL,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  pharmacy_id uuid NULL REFERENCES pharmacies(id),
  phone text,
  email text,
  role text NOT NULL,
  device_token text NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  pharmacy_id uuid REFERENCES pharmacies(id) ON DELETE CASCADE,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'received',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE order_files (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id uuid REFERENCES orders(id) ON DELETE CASCADE,
  s3_key text NOT NULL,
  filename text NOT NULL,
  pages_count int DEFAULT 1,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NULL,
  action text NOT NULL,
  target_table text,
  target_id uuid,
  created_at timestamptz DEFAULT now()
);
