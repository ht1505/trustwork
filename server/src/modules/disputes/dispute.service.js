const pool = require('../../config/db');

/**
 * Get a dispute by ID with milestone and project context.
 * Only accessible by project participants.
 */
async function getDisputeById(disputeId, requestingUserId) {
  const [disputeRows] = await pool.query(
    'SELECT * FROM disputes WHERE id = ?',
    [disputeId]
  );

  if (disputeRows.length === 0) {
    const err = new Error('Dispute not found');
    err.statusCode = 404;
    throw err;
  }

  const dispute = disputeRows[0];

  // Fetch milestone
  const [milestoneRows] = await pool.query(
    'SELECT * FROM milestones WHERE id = ?',
    [dispute.milestone_id]
  );
  const milestone = milestoneRows[0];

  // Fetch project
  const [projectRows] = await pool.query(
    'SELECT * FROM projects WHERE id = ?',
    [milestone.project_id]
  );
  const project = projectRows[0];

  // Authorization
  if (project.client_id !== requestingUserId && project.freelancer_id !== requestingUserId) {
    const err = new Error('You do not have access to this dispute');
    err.statusCode = 403;
    throw err;
  }

  // Fetch user info for raised_by
  const [raisedByRows] = await pool.query(
    'SELECT id, name, email, role FROM users WHERE id = ?',
    [dispute.raised_by]
  );

  return {
    ...dispute,
    milestone,
    project: {
      id: project.id,
      title: project.title,
      client_id: project.client_id,
      freelancer_id: project.freelancer_id,
    },
    raised_by_user: raisedByRows[0],
  };
}

/**
 * Add a freelancer response note to a dispute.
 */
async function addFreelancerNote(disputeId, freelancerId, note) {
  const [disputeRows] = await pool.query(
    'SELECT * FROM disputes WHERE id = ?',
    [disputeId]
  );

  if (disputeRows.length === 0) {
    const err = new Error('Dispute not found');
    err.statusCode = 404;
    throw err;
  }

  const dispute = disputeRows[0];

  // Fetch milestone and project for authorization
  const [milestoneRows] = await pool.query(
    'SELECT project_id FROM milestones WHERE id = ?',
    [dispute.milestone_id]
  );
  const [projectRows] = await pool.query(
    'SELECT freelancer_id FROM projects WHERE id = ?',
    [milestoneRows[0].project_id]
  );

  if (projectRows[0].freelancer_id !== freelancerId) {
    const err = new Error('Only the project freelancer can add a note');
    err.statusCode = 403;
    throw err;
  }

  if (dispute.status !== 'OPEN') {
    const err = new Error('Cannot add note to a resolved dispute');
    err.statusCode = 409;
    throw err;
  }

  await pool.query(
    'UPDATE disputes SET freelancer_note = ? WHERE id = ?',
    [note, disputeId]
  );

  // Ledger entry
  await pool.query(
    `INSERT INTO ledger_entries (project_id, milestone_id, actor_id, action, meta)
     VALUES (?, ?, ?, 'DISPUTE_NOTE_ADDED', JSON_OBJECT('note_preview', ?))`,
    [milestoneRows[0].project_id, dispute.milestone_id, freelancerId, note.substring(0, 100)]
  );

  const [updated] = await pool.query('SELECT * FROM disputes WHERE id = ?', [disputeId]);
  return updated[0];
}

module.exports = { getDisputeById, addFreelancerNote };
