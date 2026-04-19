const { Router } = require('express');
const auth = require('../../middleware/auth');
const { requireRole } = require('../../middleware/roleGuard');
const { listProjects, createProject, getProject, activateProject } = require('./project.controller');

const router = Router();

router.get('/', auth, listProjects);
router.post('/', auth, requireRole('client'), createProject);
router.get('/:id', auth, getProject);
router.patch('/:id/activate', auth, requireRole('client'), activateProject);

module.exports = router;
