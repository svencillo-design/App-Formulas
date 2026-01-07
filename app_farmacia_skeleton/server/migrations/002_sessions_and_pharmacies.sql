-- sessions and initial pharmacy data
CREATE TABLE sessions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  device_info text,
  revoked boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- sample pharmacy (for local testing insert)
INSERT INTO pharmacies (id, name, address, numero_cliente, created_at) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Farmacia Central', 'Calle Falsa 123', '12345', now());
