const { Router } = require('express');
const auth = require('../../middleware/auth');
const { getLedger } = require('./ledger.controller');

const router = Router();

// Mounted at /api/projects/:id/ledger in app.js
// But since Express router params don't propagate by default,
// we mount this at /api/ledger/:projectId instead and handle in app.js
router.get('/:projectId', auth, getLedger);

module.exports = router;
