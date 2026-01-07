-- refresh tokens table
CREATE TABLE refresh_tokens (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id uuid REFERENCES sessions(id) ON DELETE CASCADE,
  token_hash text NOT NULL,
  revoked boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- sample admin user for testing (passwordless mock)
INSERT INTO users (id, phone, role, created_at) VALUES
  ('22222222-2222-2222-2222-222222222222', '+34900000001', 'admin', now());
