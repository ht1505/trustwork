require('dotenv').config();
const app = require('./src/app');
const pool = require('./src/config/db');
const { startAutoReleaseJob } = require('./src/jobs/autoRelease.job');

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await pool.query('SELECT 1'); // Test DB connection
    console.log('[DB] Connected to MySQL');
    startAutoReleaseJob(pool);
    console.log('[Jobs] Auto-release and dispute-resolve cron jobs started');
    app.listen(PORT, () => console.log(`[Server] Running on port ${PORT}`));
  } catch (err) {
    console.error('[Server] Failed to start:', err.message);
    process.exit(1);
  }
}

start();
