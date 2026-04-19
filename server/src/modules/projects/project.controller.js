const projectService = require('./project.service');
const { successResponse } = require('../../utils/apiResponse');

/**
 * GET /api/projects
 */
async function listProjects(req, res, next) {
  try {
    const projects = await projectService.getProjectsForUser(req.user.id, req.user.role);
    return successResponse(res, projects, 'Projects retrieved');
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/projects
 */
async function createProject(req, res, next) {
  try {
    const { title, description, freelancerEmail, milestones } = req.body;

    if (!title || !description || !freelancerEmail || !milestones) {
      const err = new Error('Missing required fields: title, description, freelancerEmail, milestones');
      err.statusCode = 400;
      throw err;
    }

    const project = await projectService.createProject(req.user.id, {
      title,
      description,
      freelancerEmail,
      milestones,
    });

    return successResponse(res, project, 'Project created', 201);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/projects/:id
 */
async function getProject(req, res, next) {
  try {
    const project = await projectService.getProjectById(req.params.id, req.user.id);
    return successResponse(res, project, 'Project retrieved');
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/projects/:id/activate
 */
async function activateProject(req, res, next) {
  try {
    const project = await projectService.activateProject(req.params.id, req.user.id);
    return successResponse(res, project, 'Project activated — funds escrowed');
  } catch (err) {
    next(err);
  }
}

module.exports = { listProjects, createProject, getProject, activateProject };
