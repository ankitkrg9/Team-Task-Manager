const express = require('express');
const { Task, Project, ProjectMember, User } = require('../models');
const { adminOnly } = require('../authMiddleware');

const router = express.Router();

async function ensureProjectAccess(userId, projectId) {
  if (!projectId) return false;
  return !!(await ProjectMember.findOne({ where: { UserId: userId, ProjectId: projectId } }));
}

router.get('/', async (req, res) => {
  const { id, role } = req.user;
  if (role === 'Admin') {
    const tasks = await Task.findAll({ include: [{ model: Project }, { model: User, as: 'Assignee', attributes: ['id', 'name', 'email'] }] });
    return res.json(tasks);
  }

  // Members only see tasks assigned to them
  const tasks = await Task.findAll({
    where: { assigneeId: id },
    include: [{ model: Project }, { model: User, as: 'Assignee', attributes: ['id', 'name', 'email'] }]
  });
  res.json(tasks);
});

router.post('/', adminOnly, async (req, res) => {
  const { title, description, projectId, assigneeEmail, dueDate, priority } = req.body;
  if (!title || !projectId) {
    return res.status(400).json({ error: 'Title and project ID are required' });
  }

  const project = await Project.findByPk(projectId);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  let assignee = null;
  if (assigneeEmail) {
    assignee = await User.findOne({ where: { email: assigneeEmail } });
    if (!assignee) {
      return res.status(404).json({ error: 'Assignee email not found' });
    }
  }

  const task = await Task.create({
    title,
    description,
    projectId,
    assigneeId: assignee ? assignee.id : null,
    creatorId: req.user.id,
    dueDate,
    priority: priority || 'Medium'
  });

  res.status(201).json(task);
});

router.put('/:taskId', async (req, res) => {
  const { taskId } = req.params;
  const { title, description, status, priority, dueDate, assigneeEmail } = req.body;
  const { id, role } = req.user;

  const task = await Task.findByPk(taskId);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const isAdmin = role === 'Admin';
  const isAssignee = task.assigneeId === id;

  if (!isAdmin && !isAssignee) {
    return res.status(403).json({ error: 'Access denied to update this task' });
  }

  // Members can only update status
  if (!isAdmin) {
    if (status === undefined) {
      return res.status(400).json({ error: 'Members can only update task status' });
    }
    task.status = status;
  } else {
    // Admins can update all fields
    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (status !== undefined) task.status = status;
    if (priority !== undefined) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate;

    if (assigneeEmail !== undefined) {
      const assignee = await User.findOne({ where: { email: assigneeEmail } });
      if (!assignee) {
        return res.status(404).json({ error: 'Assignee email not found' });
      }
      task.assigneeId = assignee.id;
    }
  }

  await task.save();
  res.json(task);
});

router.delete('/:taskId', adminOnly, async (req, res, next) => {
  try {
    const { taskId } = req.params;
    console.log('Deleting task:', taskId);
    const task = await Task.findByPk(taskId);
    if (!task) {
      console.log('Task not found:', taskId);
      return res.status(404).json({ error: 'Task not found' });
    }
    await task.destroy();
    console.log('Task deleted successfully:', taskId);
    res.status(204).send();
  } catch (err) {
    console.error('Error deleting task:', err);
    next(err);
  }
});

module.exports = router;