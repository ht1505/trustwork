const pool = require('../../config/db');
const { assertTransition } = require('../../utils/stateMachine');
const { isAlreadyProcessed, recordTransaction } = require('../../utils/idempotency');

/**
 * Submit a milestone deliverable.
 * Enforces milestone gating: previous milestone must be RELEASED before this one can be submitted.
 */
async function submitMilestone(milestoneId, freelancerId, { deliverableUrl, note }) {
  // Load milestone and project
  const [milestoneRows] = await pool.query(
    'SELECT * FROM milestones WHERE id = ?',
    [milestoneId]
  );

  if (milestoneRows.length === 0) {
    const err = new Error('Milestone not found');
    err.statusCode = 404;
    throw err;
  }

  const milestone = milestoneRows[0];

  // Load project to verify ownership
  const [projectRows] = await pool.query(
    'SELECT * FROM projects WHERE id = ?',
    [milestone.project_id]
  );
  const project = projectRows[0];

  if (project.freelancer_id !== freelancerId) {
    const err = new Error('You are not the freelancer on this project');
    err.statusCode = 403;
    throw err;
  }

  // Milestone gating: check that the previous milestone is RELEASED
  if (milestone.sequence_order > 1) {
    const [prevRows] = await pool.query(
      `SELECT status FROM milestones
       WHERE project_id = ? AND sequence_order = ?`,
      [milestone.project_id, milestone.sequence_order - 1]
    );

    if (prevRows.length > 0 && prevRows[0].status !== 'RELEASED') {
      const err = new Error('Complete previous milestone first');
      err.statusCode = 400;
      throw err;
    }
  }

  // State machine check
  assertTransition(milestone.status, 'SUBMITTED');

  // Update milestone
  await pool.query(
    `UPDATE milestones
     SET status = 'SUBMITTED',
         deliverable_url = ?,
         submission_note = ?,
         submitted_at = NOW(),
         auto_release_at = DATE_ADD(NOW(), INTERVAL 7 DAY)
     WHERE id = ?`,
    [deliverableUrl || null, note || null, milestoneId]
  );

  // Ledger entry
  await pool.query(
    `INSERT INTO ledger_entries (project_id, milestone_id, actor_id, action, meta)
     VALUES (?, ?, ?, 'MILESTONE_SUBMITTED', JSON_OBJECT('deliverable_url', ?, 'title', ?))`,
    [project.id, milestoneId, freelancerId, deliverableUrl || '', milestone.title]
  );

  // Return updated milestone
  const [updated] = await pool.query('SELECT * FROM milestones WHERE id = ?', [milestoneId]);
  return updated[0];
}

/**
 * Approve a milestone and release payment.
 * SUBMITTED -> RELEASED (APPROVED is implied in the transition).
 * Uses idempotency to prevent double-release.
 */
async function approveMilestone(milestoneId, clientId) {
  const [milestoneRows] = await pool.query(
    'SELECT * FROM milestones WHERE id = ?',
    [milestoneId]
  );

  if (milestoneRows.length === 0) {
    const err = new Error('Milestone not found');
    err.statusCode = 404;
    throw err;
  }

  const milestone = milestoneRows[0];

  const [projectRows] = await pool.query(
    'SELECT * FROM projects WHERE id = ?',
    [milestone.project_id]
  );
  const project = projectRows[0];

  if (project.client_id !== clientId) {
    const err = new Error('You are not the client on this project');
    err.statusCode = 403;
    throw err;
  }

  // State machine: SUBMITTED -> APPROVED (we then immediately release)
  assertTransition(milestone.status, 'APPROVED');

  const key = `approve-${milestoneId}`;
  if (await isAlreadyProcessed(pool, key)) {
    // Already processed — return current state
    const [current] = await pool.query('SELECT * FROM milestones WHERE id = ?', [milestoneId]);
    return current[0];
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Transition to RELEASED directly (APPROVED is implied)
    await conn.query(
      `UPDATE milestones
       SET status = 'RELEASED', approved_at = NOW(), auto_release_at = NULL
       WHERE id = ?`,
      [milestoneId]
    );

    // Record the release transaction
    await recordTransaction(conn, {
      milestoneId: milestoneId,
      type: 'RELEASE',
      amount: milestone.amount,
      key,
      status: 'SUCCESS',
    });

    // Ledger entry
    await conn.query(
      `INSERT INTO ledger_entries (project_id, milestone_id, actor_id, action, meta)
       VALUES (?, ?, ?, 'MILESTONE_APPROVED', JSON_OBJECT('amount', ?, 'title', ?))`,
      [project.id, milestoneId, clientId, milestone.amount, milestone.title]
    );

    // Check if all milestones are now RELEASED -> mark project COMPLETED
    const [allMilestones] = await conn.query(
      'SELECT status FROM milestones WHERE project_id = ?',
      [project.id]
    );

    const allReleased = allMilestones.every(m => m.status === 'RELEASED' || m.id === milestoneId);
    // More accurate check: re-query after our update
    const [updatedMilestones] = await conn.query(
      "SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'RELEASED' THEN 1 ELSE 0 END) AS released FROM milestones WHERE project_id = ?",
      [project.id]
    );

    if (updatedMilestones[0].total === updatedMilestones[0].released) {
      await conn.query(
        "UPDATE projects SET status = 'COMPLETED' WHERE id = ?",
        [project.id]
      );
      await conn.query(
        `INSERT INTO ledger_entries (project_id, actor_id, action, meta)
         VALUES (?, ?, 'PROJECT_COMPLETED', JSON_OBJECT('total_amount', ?))`,
        [project.id, clientId, project.total_amount]
      );
    }

    await conn.commit();

    const [updated] = await pool.query('SELECT * FROM milestones WHERE id = ?', [milestoneId]);
    return updated[0];
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Dispute a submitted milestone.
 * SUBMITTED -> DISPUTED. Creates a dispute record with 3-day auto-resolve.
 */
async function disputeMilestone(milestoneId, clientId, reason) {
  const [milestoneRows] = await pool.query(
    'SELECT * FROM milestones WHERE id = ?',
    [milestoneId]
  );

  if (milestoneRows.length === 0) {
    const err = new Error('Milestone not found');
    err.statusCode = 404;
    throw err;
  }

  const milestone = milestoneRows[0];

  const [projectRows] = await pool.query(
    'SELECT * FROM projects WHERE id = ?',
    [milestone.project_id]
  );
  const project = projectRows[0];

  if (project.client_id !== clientId) {
    const err = new Error('You are not the client on this project');
    err.statusCode = 403;
    throw err;
  }

  // State machine check
  assertTransition(milestone.status, 'DISPUTED');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Update milestone status
    await conn.query(
      "UPDATE milestones SET status = 'DISPUTED', auto_release_at = NULL WHERE id = ?",
      [milestoneId]
    );

    // Create dispute record
    await conn.query(
      `INSERT INTO disputes (milestone_id, raised_by, reason, status, auto_resolve_at)
       VALUES (?, ?, ?, 'OPEN', DATE_ADD(NOW(), INTERVAL 3 DAY))`,
      [milestoneId, clientId, reason]
    );

    // Fetch the created dispute
    const [disputeRows] = await conn.query(
      'SELECT * FROM disputes WHERE milestone_id = ? ORDER BY created_at DESC LIMIT 1',
      [milestoneId]
    );

    // Ledger entry
    await conn.query(
      `INSERT INTO ledger_entries (project_id, milestone_id, actor_id, action, meta)
       VALUES (?, ?, ?, 'MILESTONE_DISPUTED', JSON_OBJECT('reason', ?, 'title', ?))`,
      [project.id, milestoneId, clientId, reason, milestone.title]
    );

    await conn.commit();

    return disputeRows[0];
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { submitMilestone, approveMilestone, disputeMilestone };
