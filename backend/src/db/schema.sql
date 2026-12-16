-- AmanahPay PostgreSQL Database Schema (10 Core Tables)
-- Prinsip Digital Amanah: Data sensitif (NIK, nama lengkap, alamat, telepon, kondisi ekonomi)
-- dienkripsi di layer aplikasi menggunakan AES-256-GCM sebelum disimpan.

CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(30) NOT NULL UNIQUE,
  description TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_alias VARCHAR(60) NOT NULL,
  can_view_sensitive BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_anonymized BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS muzakki_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  full_name_enc TEXT NOT NULL,
  nik_enc TEXT,
  phone_enc TEXT,
  address_enc TEXT,
  masked_name VARCHAR(80) NOT NULL,
  anonymous_alias VARCHAR(60) NOT NULL,
  occupation VARCHAR(120),
  verification_status VARCHAR(20) NOT NULL DEFAULT 'verified',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS mustahik_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  full_name_enc TEXT NOT NULL,
  nik_enc TEXT,
  phone_enc TEXT,
  address_enc TEXT,
  economic_condition_enc TEXT NOT NULL,
  masked_name VARCHAR(80) NOT NULL,
  anonymous_alias VARCHAR(60) NOT NULL,
  asnaf_category VARCHAR(40) NOT NULL DEFAULT 'fakir_miskin',
  verification_status VARCHAR(20) NOT NULL DEFAULT 'pending',
  verified_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  verified_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS zakat_categories (
  id SERIAL PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  ziswaf_type VARCHAR(20) NOT NULL CHECK (ziswaf_type IN ('zakat', 'infak', 'sedekah', 'wakaf')),
  description TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  receipt_number VARCHAR(60) NOT NULL UNIQUE,
  muzakki_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  category_id INTEGER NOT NULL REFERENCES zakat_categories(id) ON DELETE RESTRICT,
  ziswaf_type VARCHAR(20) NOT NULL CHECK (ziswaf_type IN ('zakat', 'infak', 'sedekah', 'wakaf')),
  amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
  payment_method VARCHAR(50) NOT NULL,
  payment_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'verified', 'rejected')),
  is_anonymous_public BOOLEAN NOT NULL DEFAULT TRUE,
  notes_enc TEXT,
  verified_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  verified_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS assistance_applications (
  id SERIAL PRIMARY KEY,
  application_code VARCHAR(60) NOT NULL UNIQUE,
  mustahik_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  category_id INTEGER NOT NULL REFERENCES zakat_categories(id) ON DELETE RESTRICT,
  requested_amount NUMERIC(15, 2) NOT NULL CHECK (requested_amount > 0),
  urgency_level VARCHAR(20) NOT NULL DEFAULT 'normal' CHECK (urgency_level IN ('normal', 'tinggi', 'darurat')),
  purpose_summary VARCHAR(255) NOT NULL,
  assistance_program VARCHAR(150),
  asnaf_category VARCHAR(40),
  economic_snapshot_enc TEXT NOT NULL,
  supporting_doc_path VARCHAR(255),
  supporting_doc_original_name VARCHAR(255),
  status VARCHAR(20) NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'approved', 'rejected', 'disbursed')),
  review_notes TEXT,
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS distributions (
  id SERIAL PRIMARY KEY,
  distribution_code VARCHAR(60) NOT NULL UNIQUE,
  application_id INTEGER REFERENCES assistance_applications(id) ON DELETE SET NULL,
  mustahik_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  category_id INTEGER NOT NULL REFERENCES zakat_categories(id) ON DELETE RESTRICT,
  amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
  disbursement_method VARCHAR(60) NOT NULL,
  disbursement_status VARCHAR(20) NOT NULL DEFAULT 'completed' CHECK (disbursement_status IN ('scheduled', 'completed', 'cancelled')),
  disbursed_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  disbursed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS privacy_requests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_type VARCHAR(20) NOT NULL CHECK (request_type IN ('export', 'deletion')),
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'rejected')),
  reason TEXT,
  processed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  processed_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  actor_role VARCHAR(30) NOT NULL,
  action VARCHAR(80) NOT NULL,
  resource_type VARCHAR(60) NOT NULL,
  resource_id VARCHAR(60),
  is_sensitive_access BOOLEAN NOT NULL DEFAULT FALSE,
  details TEXT,
  ip_address VARCHAR(64),
  user_agent VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_role_id ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_transactions_muzakki ON transactions(muzakki_user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(payment_status);
CREATE INDEX IF NOT EXISTS idx_assistance_mustahik ON assistance_applications(mustahik_user_id);
CREATE INDEX IF NOT EXISTS idx_assistance_status ON assistance_applications(status);
CREATE INDEX IF NOT EXISTS idx_distributions_mustahik ON distributions(mustahik_user_id);
CREATE INDEX IF NOT EXISTS idx_privacy_requests_user ON privacy_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_sensitive ON audit_logs(is_sensitive_access);
