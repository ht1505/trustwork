const { Router } = require('express');
const auth = require('../../middleware/auth');
const { requireRole } = require('../../middleware/roleGuard');
const { getDispute, addNote } = require('./dispute.controller');

const router = Router();

router.get('/:id', auth, getDispute);
router.post('/:id/note', auth, requireRole('freelancer'), addNote);

module.exports = router;
