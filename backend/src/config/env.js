const crypto = require('crypto');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isTest = process.env.NODE_ENV === 'test';

// Di mode dev/test jika belum ada .env, buat kunci ephemeral per proses agar tidak hardcode secret statis di repo.
const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');
const ephemeralEncKey = crypto.randomBytes(32).toString('hex');

const env = {
  PORT: Number(process.env.PORT || 5000),
  NODE_ENV: process.env.NODE_ENV || 'development',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
  DB_CLIENT: process.env.DB_CLIENT || (isTest ? 'memory' : 'postgres'),
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://amanahzis_user:amanahzis_dev_password@localhost:5432/amanahzis',
  JWT_SECRET: process.env.JWT_SECRET || ephemeralJwtSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
  ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || ephemeralEncKey,
  USING_EPHEMERAL_SECRETS: !process.env.JWT_SECRET || !process.env.ENCRYPTION_KEY,
};

module.exports = env;
