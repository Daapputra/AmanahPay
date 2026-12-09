const { initDatabase, closeDatabase } = require('../config/db');
const { seedDatabase } = require('./seed');

(async () => {
  try {
    const { pool, mode } = await initDatabase();
    const res = await seedDatabase(pool);
    console.log(`Database mode: ${mode}. Seed status:`, res);
    await closeDatabase();
  } catch (err) {
    console.error('Gagal menjalankan seed database:', err);
    process.exit(1);
  }
})();
