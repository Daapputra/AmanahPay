const env = require('./config/env');
const { initDatabase } = require('./config/db');
const { seedDatabase } = require('./db/seed');
const app = require('./app');

async function startServer() {
  try {
    const { pool, mode } = await initDatabase();
    await seedDatabase(pool);

    if (env.USING_EPHEMERAL_SECRETS) {
      console.warn(
        '[PERINGATAN KEAMANAN] JWT_SECRET / ENCRYPTION_KEY belum diatur di .env; menggunakan kunci ephemeral sementara untuk sesi ini.'
      );
    }

    app.listen(env.PORT, () => {
      console.log(`AmanahPay Backend berjalan di http://localhost:${env.PORT} (DB Mode: ${mode})`);
    });
  } catch (err) {
    console.error('Gagal memulai server AmanahPay:', err.message);
    process.exit(1);
  }
}

startServer();
