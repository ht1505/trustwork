const { Router } = require('express');
const auth = require('../../middleware/auth');
const { requireRole } = require('../../middleware/roleGuard');
const { submitMilestone, approveMilestone, disputeMilestone } = require('./milestone.controller');

const router = Router();

router.post('/:id/submit', auth, requireRole('freelancer'), submitMilestone);
router.post('/:id/approve', auth, requireRole('client'), approveMilestone);
router.post('/:id/dispute', auth, requireRole('client'), disputeMilestone);

module.exports = router;
