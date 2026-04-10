require('dotenv').config({ path: '../.env' });
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'finance_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'yourpassword',
});

const schema = `
-- Roles enum
CREATE TYPE user_role AS ENUM ('viewer', 'analyst', 'admin');

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) UNIQUE NOT NULL,
  password    VARCHAR(255) NOT NULL,
  role        user_role NOT NULL DEFAULT 'viewer',
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Financial records table
CREATE TABLE IF NOT EXISTS financial_records (
  id          SERIAL PRIMARY KEY,
  amount      NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
  type        VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
  category    VARCHAR(100) NOT NULL,
  record_date DATE NOT NULL,
  notes       TEXT,
  created_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  is_deleted  BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for common filter queries
CREATE INDEX IF NOT EXISTS idx_records_type        ON financial_records(type);
CREATE INDEX IF NOT EXISTS idx_records_category    ON financial_records(category);
CREATE INDEX IF NOT EXISTS idx_records_date        ON financial_records(record_date);
CREATE INDEX IF NOT EXISTS idx_records_is_deleted  ON financial_records(is_deleted);
`;

const seed = `
-- Insert a default admin user  (password: Admin@1234)
INSERT INTO users (name, email, password, role) VALUES
  ('Super Admin', 'admin@finance.com',
   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin')
ON CONFLICT (email) DO NOTHING;
`;

async function setup() {
  const client = await pool.connect();
  try {
    console.log('Running schema...');
    await client.query(schema);
    console.log('Running seed...');
    await client.query(seed);
    console.log('Database setup complete.');
  } catch (err) {
    console.error('Setup error:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
}

setup();
