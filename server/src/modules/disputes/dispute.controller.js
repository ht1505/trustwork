const disputeService = require('./dispute.service');
const { successResponse } = require('../../utils/apiResponse');

/**
 * GET /api/disputes/:id
 */
async function getDispute(req, res, next) {
  try {
    const dispute = await disputeService.getDisputeById(req.params.id, req.user.id);
    return successResponse(res, dispute, 'Dispute retrieved');
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/disputes/:id/note
 */
async function addNote(req, res, next) {
  try {
    const { note } = req.body;

    if (!note) {
      const err = new Error('Note is required');
      err.statusCode = 400;
      throw err;
    }

    const dispute = await disputeService.addFreelancerNote(req.params.id, req.user.id, note);
    return successResponse(res, dispute, 'Note added to dispute');
  } catch (err) {
    next(err);
  }
}

module.exports = { getDispute, addNote };
