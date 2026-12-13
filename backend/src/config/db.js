const { Pool } = require('pg');
const { newDb } = require('pg-mem');
const fs = require('fs');
const path = require('path');
const env = require('./env');

let poolInstance = null;
let activeMode = env.DB_CLIENT;

function createMemoryPool() {
  const mem = newDb({ autoCreateForeignKeyIndices: true });
  // Support basic PostgreSQL functions used by queries if needed
  mem.public.registerFunction({
    name: 'version',
    returns: mem.public.getType('text'),
    implementation: () => 'PostgreSQL 16 (pg-mem compatible)',
  });
  const pgAdapter = mem.adapters.createPg();
  return new pgAdapter.Pool();
}

async function initDatabase({ forceMemory = false } = {}) {
  if (poolInstance) return { pool: poolInstance, mode: activeMode };

  const useMemory = forceMemory || env.DB_CLIENT === 'memory';
  if (useMemory) {
    activeMode = 'memory';
    poolInstance = createMemoryPool();
  } else {
    activeMode = 'postgres';
    poolInstance = new Pool({
      connectionString: env.DATABASE_URL,
      ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : false,
      options: '-c timezone=Asia/Jakarta',
    });
    // Verify connection; if local dev server cannot reach PostgreSQL, fail fast or throw clearly
    await poolInstance.query('SELECT 1');
  }

  const schemaSql = fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8');
  await poolInstance.query(schemaSql);

  // Migrasi aman untuk database PostgreSQL yang sudah berjalan sebelumnya
  await poolInstance.query(
    'ALTER TABLE assistance_applications ADD COLUMN IF NOT EXISTS assistance_program VARCHAR(150)'
  );
  await poolInstance.query(
    'ALTER TABLE assistance_applications ADD COLUMN IF NOT EXISTS asnaf_category VARCHAR(40)'
  );

  return { pool: poolInstance, mode: activeMode };
}

function getPool() {
  if (!poolInstance) {
    throw new Error('Database pool belum diinisialisasi. Panggil initDatabase() terlebih dahulu.');
  }
  return poolInstance;
}

function getDbMode() {
  return activeMode;
}

async function closeDatabase() {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
  }
}

module.exports = {
  initDatabase,
  getPool,
  getDbMode,
  closeDatabase,
};
