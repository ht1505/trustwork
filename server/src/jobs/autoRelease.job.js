// Runs on two schedules:
//   Every hour  — find SUBMITTED milestones past their auto_release_at. Release them.
//   Every hour  — find OPEN disputes past their auto_resolve_at. Release payment to freelancer.
// Both loops use idempotency keys so a server crash and restart is safe.

const cron = require('node-cron');
const { isAlreadyProcessed, recordTransaction } = require('../utils/idempotency');

function startAutoReleaseJob(pool) {
  // Milestone auto-release: fires every hour at :00
  cron.schedule('0 * * * *', async () => {
    console.log('[AutoRelease] Checking for stale submitted milestones...');
    try {
      const [stale] = await pool.query(
        `SELECT id, amount, project_id FROM milestones
         WHERE status = 'SUBMITTED' AND auto_release_at <= NOW()`
      );

      for (const m of stale) {
        const key = `auto-release-${m.id}`;
        if (await isAlreadyProcessed(pool, key)) continue;

        const conn = await pool.getConnection();
        try {
          await conn.beginTransaction();
          await conn.query(
            `UPDATE milestones SET status = 'RELEASED', approved_at = NOW()
             WHERE id = ? AND status = 'SUBMITTED'`,
            [m.id]
          );
          await recordTransaction(conn, {
            milestoneId: m.id, type: 'AUTO_RELEASE',
            amount: m.amount, key, status: 'SUCCESS',
          });
          await conn.query(
            `INSERT INTO ledger_entries (project_id, milestone_id, action, meta)
             VALUES (?, ?, 'MILESTONE_AUTO_RELEASED',
             JSON_OBJECT('reason', '7-day client inactivity'))`,
            [m.project_id, m.id]
          );
          await conn.commit();
          console.log(`[AutoRelease] Released milestone ${m.id}`);
        } catch (err) {
          await conn.rollback();
          console.error(`[AutoRelease] Failed for milestone ${m.id}:`, err.message);
        } finally {
          conn.release();
        }
      }
    } catch (err) {
      console.error('[AutoRelease] Job error:', err.message);
    }
  });

  // Dispute auto-resolve: fires every hour at :30
  cron.schedule('30 * * * *', async () => {
    console.log('[AutoResolve] Checking for stale disputes...');
    try {
      const [stale] = await pool.query(
        `SELECT d.id, d.milestone_id, m.amount, m.project_id
         FROM disputes d
         JOIN milestones m ON m.id = d.milestone_id
         WHERE d.status = 'OPEN' AND d.auto_resolve_at <= NOW()`
      );

      for (const d of stale) {
        const key = `dispute-auto-resolve-${d.id}`;
        if (await isAlreadyProcessed(pool, key)) continue;

        const conn = await pool.getConnection();
        try {
          await conn.beginTransaction();
          await conn.query(
            `UPDATE disputes SET status='RESOLVED', resolution='RELEASED', resolved_at=NOW()
             WHERE id = ? AND status = 'OPEN'`,
            [d.id]
          );
          await conn.query(
            `UPDATE milestones SET status='RELEASED', approved_at=NOW()
             WHERE id = ? AND status = 'DISPUTED'`,
            [d.milestone_id]
          );
          await recordTransaction(conn, {
            milestoneId: d.milestone_id, type: 'DISPUTE_RELEASE',
            amount: d.amount, key, status: 'SUCCESS',
          });
          await conn.query(
            `INSERT INTO ledger_entries (project_id, milestone_id, action, meta)
             VALUES (?, ?, 'DISPUTE_AUTO_RESOLVED',
             JSON_OBJECT('reason', '3-day client non-response, payment released to freelancer'))`,
            [d.project_id, d.milestone_id]
          );
          await conn.commit();
          console.log(`[AutoResolve] Resolved dispute ${d.id}`);
        } catch (err) {
          await conn.rollback();
          console.error(`[AutoResolve] Failed for dispute ${d.id}:`, err.message);
        } finally {
          conn.release();
        }
      }
    } catch (err) {
      console.error('[AutoResolve] Job error:', err.message);
    }
  });
}

module.exports = { startAutoReleaseJob };
