const milestoneService = require('./milestone.service');
const { successResponse } = require('../../utils/apiResponse');

/**
 * POST /api/milestones/:id/submit
 */
async function submitMilestone(req, res, next) {
  try {
    const { deliverableUrl, note } = req.body;

    if (!deliverableUrl) {
      const err = new Error('Deliverable URL is required');
      err.statusCode = 400;
      throw err;
    }

    const milestone = await milestoneService.submitMilestone(
      req.params.id,
      req.user.id,
      { deliverableUrl, note }
    );

    return successResponse(res, milestone, 'Milestone submitted');
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/milestones/:id/approve
 */
async function approveMilestone(req, res, next) {
  try {
    const milestone = await milestoneService.approveMilestone(req.params.id, req.user.id);
    return successResponse(res, milestone, 'Milestone approved and payment released');
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/milestones/:id/dispute
 */
async function disputeMilestone(req, res, next) {
  try {
    const { reason } = req.body;

    if (!reason) {
      const err = new Error('Dispute reason is required');
      err.statusCode = 400;
      throw err;
    }

    const dispute = await milestoneService.disputeMilestone(req.params.id, req.user.id, reason);
    return successResponse(res, dispute, 'Dispute raised', 201);
  } catch (err) {
    next(err);
  }
}

module.exports = { submitMilestone, approveMilestone, disputeMilestone };
