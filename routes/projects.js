const express = require('express');
const { Project, ProjectMember, User, Task } = require('../models');
const { adminOnly } = require('../authMiddleware');

const router = express.Router();

async function hasProjectAccess(userId, projectId) {
  const membership = await ProjectMember.findOne({ where: { userId, projectId } });
  return !!membership;
}

router.get('/', async (req, res) => {
  const { id, role } = req.user;
  if (role === 'Admin') {
    const projects = await Project.findAll({ include: [{ model: User, as: 'TeamMembers', attributes: ['id', 'name', 'email', 'role'] }] });
    return res.json(projects);
  }

  const memberships = await ProjectMember.findAll({ where: { userId: id }, include: [{ model: Project }] });
  const projects = memberships.map((m) => m.Project);
  res.json(projects);
});

router.post('/', adminOnly, async (req, res) => {
  const { name, description, dueDate } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Project name is required' });
  }

  const project = await Project.create({ name, description, dueDate });
  await ProjectMember.create({ projectId: project.id, userId: req.user.id, role: 'Owner' });
  res.status(201).json(project);
});

router.post('/:projectId/members', adminOnly, async (req, res) => {
  const { projectId } = req.params;
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Member email is required' });
  }

  const project = await Project.findByPk(projectId);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const user = await User.findOne({ where: { email } });
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const [member] = await ProjectMember.findOrCreate({ where: { projectId: project.id, userId: user.id }, defaults: { role: 'Member' } });
  const team = await User.findByPk(user.id, { attributes: ['id', 'name', 'email', 'role'] });
  res.json({ project, teamMember: team, membership: member });
});

router.get('/:projectId', async (req, res) => {
  const { projectId } = req.params;
  const { id, role } = req.user;
  const project = await Project.findByPk(projectId, { include: [{ model: User, as: 'TeamMembers', attributes: ['id', 'name', 'email', 'role'] }, { model: Task }] });
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  if (role !== 'Admin' && !(await hasProjectAccess(id, project.id))) {
    return res.status(403).json({ error: 'Access denied' });
  }

  res.json(project);
});

router.delete('/:projectId', adminOnly, async (req, res, next) => {
  try {
    const { projectId } = req.params;
    console.log('Deleting project:', projectId);
    const project = await Project.findByPk(projectId);
    if (!project) {
      console.log('Project not found:', projectId);
      return res.status(404).json({ error: 'Project not found' });
    }
    await project.destroy();
    console.log('Project deleted successfully:', projectId);
    res.status(204).send();
  } catch (err) {
    console.error('Error deleting project:', err);
    next(err);
  }
});

module.exports = router;