const pool = require('../../config/db');
const { successResponse } = require('../../utils/apiResponse');

/**
 * GET /api/projects/:id/ledger
 * Returns all ledger entries for a project, joined with actor name.
 * Only accessible by project participants.
 */
async function getLedger(req, res, next) {
  try {
    const projectId = req.params.id;

    // Verify project exists and user is a participant
    const [projectRows] = await pool.query(
      'SELECT client_id, freelancer_id FROM projects WHERE id = ?',
      [projectId]
    );

    if (projectRows.length === 0) {
      const err = new Error('Project not found');
      err.statusCode = 404;
      throw err;
    }

    const project = projectRows[0];
    if (project.client_id !== req.user.id && project.freelancer_id !== req.user.id) {
      const err = new Error('You do not have access to this ledger');
      err.statusCode = 403;
      throw err;
    }

    const [entries] = await pool.query(
      `SELECT
         le.*,
         u.name AS actor_name
       FROM ledger_entries le
       LEFT JOIN users u ON u.id = le.actor_id
       WHERE le.project_id = ?
       ORDER BY le.created_at DESC`,
      [projectId]
    );

    return successResponse(res, entries, 'Ledger entries retrieved');
  } catch (err) {
    next(err);
  }
}

module.exports = { getLedger };
