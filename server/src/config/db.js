const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'trustwork',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Ensure TIMESTAMP columns return JS Date objects
  timezone: '+00:00',
});

/**
 * Smoke-test the connection pool.
 * Call once at server startup — throws if MySQL is unreachable.
 */
async function testConnection() {
  const [rows] = await pool.query('SELECT 1');
  if (rows) {
    console.log('[DB] Connection pool verified — MySQL is reachable');
  }
}

module.exports = pool;
module.exports.testConnection = testConnection;
