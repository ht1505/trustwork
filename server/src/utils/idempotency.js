// Before writing any financial transaction, always check this.
// The idempotency_key UNIQUE constraint in the DB is the final safety net.
// This check is a fast path to avoid hitting the DB constraint on every retry.

async function isAlreadyProcessed(pool, key) {
  const [rows] = await pool.query(
    'SELECT id FROM transactions WHERE idempotency_key = ?',
    [key]
  );
  return rows.length > 0;
}

async function recordTransaction(conn, { milestoneId, type, amount, key, status }) {
  await conn.query(
    `INSERT INTO transactions (milestone_id, type, amount, idempotency_key, status)
     VALUES (?, ?, ?, ?, ?)`,
    [milestoneId, type, amount, key, status]
  );
}

module.exports = { isAlreadyProcessed, recordTransaction };
