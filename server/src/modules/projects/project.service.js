const pool = require('../../config/db');
const { isAlreadyProcessed, recordTransaction } = require('../../utils/idempotency');

/**
 * Create a new project with milestones in a single transaction.
 * Looks up the freelancer by email, validates role, computes total.
 */
async function createProject(clientId, { title, description, freelancerEmail, milestones }) {
  // Validate freelancer exists and has the correct role
  const [freelancerRows] = await pool.query(
    'SELECT id, name, email, role FROM users WHERE email = ?',
    [freelancerEmail]
  );

  if (freelancerRows.length === 0) {
    const err = new Error('Freelancer not found with that email');
    err.statusCode = 404;
    throw err;
  }

  const freelancer = freelancerRows[0];

  if (freelancer.role !== 'freelancer') {
    const err = new Error('The specified user is not a freelancer');
    err.statusCode = 400;
    throw err;
  }

  if (!milestones || milestones.length === 0) {
    const err = new Error('At least one milestone is required');
    err.statusCode = 400;
    throw err;
  }

  const totalAmount = milestones.reduce((sum, m) => sum + parseFloat(m.amount), 0);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Insert project
    const [projectResult] = await conn.query(
      `INSERT INTO projects (client_id, freelancer_id, title, description, total_amount, status)
       VALUES (?, ?, ?, ?, ?, 'DRAFT')`,
      [clientId, freelancer.id, title, description, totalAmount]
    );

    // Fetch the created project (UUID is generated server-side)
    const [projectRows] = await conn.query(
      'SELECT * FROM projects WHERE client_id = ? AND title = ? ORDER BY created_at DESC LIMIT 1',
      [clientId, title]
    );
    const project = projectRows[0];

    // Insert milestones with sequence order
    const milestoneInserts = [];
    for (let i = 0; i < milestones.length; i++) {
      const m = milestones[i];
      await conn.query(
        `INSERT INTO milestones (project_id, title, description, amount, status, sequence_order)
         VALUES (?, ?, ?, ?, 'CREATED', ?)`,
        [project.id, m.title, m.description || '', parseFloat(m.amount), i + 1]
      );
    }

    // Insert ledger entry
    await conn.query(
      `INSERT INTO ledger_entries (project_id, actor_id, action, meta)
       VALUES (?, ?, 'PROJECT_CREATED', JSON_OBJECT('title', ?, 'total_amount', ?))`,
      [project.id, clientId, title, totalAmount]
    );

    await conn.commit();

    // Fetch the complete project with milestones
    const [createdMilestones] = await conn.query(
      'SELECT * FROM milestones WHERE project_id = ? ORDER BY sequence_order ASC',
      [project.id]
    );

    return { ...project, milestones: createdMilestones, freelancer };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Get a project by ID with milestones, client, and freelancer details.
 * Throws 403 if the requesting user is not a participant.
 */
async function getProjectById(projectId, requestingUserId) {
  const [projectRows] = await pool.query(
    'SELECT * FROM projects WHERE id = ?',
    [projectId]
  );

  if (projectRows.length === 0) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  const project = projectRows[0];

  // Authorization: only participants can view
  if (project.client_id !== requestingUserId && project.freelancer_id !== requestingUserId) {
    const err = new Error('You do not have access to this project');
    err.statusCode = 403;
    throw err;
  }

  // Fetch milestones
  const [milestones] = await pool.query(
    'SELECT * FROM milestones WHERE project_id = ? ORDER BY sequence_order ASC',
    [projectId]
  );

  // Fetch disputes for milestones that are DISPUTED
  const disputedMilestoneIds = milestones
    .filter(m => m.status === 'DISPUTED')
    .map(m => m.id);

  let disputes = [];
  if (disputedMilestoneIds.length > 0) {
    const placeholders = disputedMilestoneIds.map(() => '?').join(',');
    const [disputeRows] = await pool.query(
      `SELECT * FROM disputes WHERE milestone_id IN (${placeholders}) AND status = 'OPEN'`,
      disputedMilestoneIds
    );
    disputes = disputeRows;
  }

  // Fetch client and freelancer info
  const [clientRows] = await pool.query(
    'SELECT id, name, email, role FROM users WHERE id = ?',
    [project.client_id]
  );
  const [freelancerRows] = await pool.query(
    'SELECT id, name, email, role FROM users WHERE id = ?',
    [project.freelancer_id]
  );

  return {
    ...project,
    milestones: milestones.map(m => {
      const dispute = disputes.find(d => d.milestone_id === m.id);
      return { ...m, dispute: dispute || null };
    }),
    client: clientRows[0],
    freelancer: freelancerRows[0],
  };
}

/**
 * List projects for a user, based on their role.
 * Includes milestone progress counts.
 */
async function getProjectsForUser(userId, role) {
  const whereClause = role === 'client'
    ? 'WHERE p.client_id = ?'
    : 'WHERE p.freelancer_id = ?';

  const [projects] = await pool.query(
    `SELECT
       p.*,
       COUNT(m.id) AS total_milestones,
       SUM(CASE WHEN m.status = 'RELEASED' THEN 1 ELSE 0 END) AS released_milestones,
       client.name AS client_name,
       client.email AS client_email,
       freelancer.name AS freelancer_name,
       freelancer.email AS freelancer_email
     FROM projects p
     LEFT JOIN milestones m ON m.project_id = p.id
     JOIN users client ON client.id = p.client_id
     JOIN users freelancer ON freelancer.id = p.freelancer_id
     ${whereClause}
     GROUP BY p.id
     ORDER BY p.created_at DESC`,
    [userId]
  );

  return projects;
}

/**
 * Activate a project: simulates escrow by moving all milestones to ESCROWED.
 * Only the project's client can activate. Project must be in DRAFT status.
 */
async function activateProject(projectId, clientId) {
  const [projectRows] = await pool.query(
    'SELECT * FROM projects WHERE id = ?',
    [projectId]
  );

  if (projectRows.length === 0) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  const project = projectRows[0];

  if (project.client_id !== clientId) {
    const err = new Error('Only the project client can activate this project');
    err.statusCode = 403;
    throw err;
  }

  if (project.status !== 'DRAFT') {
    const err = new Error(`Cannot activate project in ${project.status} status`);
    err.statusCode = 409;
    throw err;
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Update project status
    await conn.query(
      "UPDATE projects SET status = 'ACTIVE' WHERE id = ?",
      [projectId]
    );

    // Get all milestones
    const [milestones] = await conn.query(
      "SELECT id, amount FROM milestones WHERE project_id = ? AND status = 'CREATED'",
      [projectId]
    );

    // Move each milestone to ESCROWED and record escrow transaction
    for (const m of milestones) {
      const key = `escrow-${m.id}`;

      // Check idempotency (use conn for consistency within transaction)
      const [existing] = await conn.query(
        'SELECT id FROM transactions WHERE idempotency_key = ?',
        [key]
      );
      if (existing.length > 0) continue;

      await conn.query(
        "UPDATE milestones SET status = 'ESCROWED' WHERE id = ?",
        [m.id]
      );

      await recordTransaction(conn, {
        milestoneId: m.id,
        type: 'ESCROW',
        amount: m.amount,
        key,
        status: 'SUCCESS',
      });
    }

    // Ledger entry
    await conn.query(
      `INSERT INTO ledger_entries (project_id, actor_id, action, meta)
       VALUES (?, ?, 'PROJECT_ACTIVATED', JSON_OBJECT('total_amount', ?))`,
      [projectId, clientId, project.total_amount]
    );

    await conn.commit();

    // Return updated project
    return getProjectById(projectId, clientId);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { createProject, getProjectById, getProjectsForUser, activateProject };
