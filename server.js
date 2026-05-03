const express = require('express');
const path = require('path');
const cors = require('cors');
const { sequelize, initModels, User, Project, Task, ProjectMember } = require('./models');
const authRoutes = require('./routes/auth');
const projectRoutes = require('./routes/projects');
const taskRoutes = require('./routes/tasks');
const { authenticateToken } = require('./authMiddleware');

const app = express();
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  console.log(`[REQ] ${req.method} ${req.url}`);
  next();
});
app.use('/api/auth', authRoutes);
app.get('/api/test-error', (req, res, next) => {
  next(new Error("Test error"));
});
app.use('/api/projects', authenticateToken, projectRoutes);
app.use('/api/tasks', authenticateToken, taskRoutes);
app.get('/api/dashboard', authenticateToken, async (req, res) => {
  const { id, role } = req.user;
  const now = new Date().toISOString().slice(0, 10);

  const projectCount = role === 'Admin'
    ? await Project.count()
    : await ProjectMember.count({ where: { userId: id } });

  const taskFilter = role === 'Admin' ? {} : { assigneeId: id };

  const tasks = await Task.findAll({ where: taskFilter });
  const todoCount = tasks.filter((task) => task.status === 'Todo').length;
  const inProgressCount = tasks.filter((task) => task.status === 'In Progress').length;
  const doneCount = tasks.filter((task) => task.status === 'Done').length;
  const overdue = tasks.filter((task) => task.dueDate && task.dueDate < now);

  let memberProgress = [];
  if (role === 'Admin') {
    const members = await User.findAll({ where: { role: 'Member' }, attributes: ['id', 'name'] });
    memberProgress = await Promise.all(members.map(async (member) => {
      const memberTasks = await Task.findAll({ where: { assigneeId: member.id } });
      const total = memberTasks.length;
      const done = memberTasks.filter(t => t.status === 'Done').length;
      const progress = total > 0 ? Math.round((done / total) * 100) : 0;
      return { name: member.name, progress, done, total };
    }));
  }

  res.json({ projectCount, todoCount, inProgressCount, doneCount, overdue, memberProgress });
});

app.all('/api/*', (req, res) => {
  res.status(404).json({ error: `Not Found: ${req.method} ${req.originalUrl}` });
});

app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handling middleware
app.use((err, req, res, next) => {
  console.error('Global Error:', err);
  const status = (typeof err.status === 'number' && err.status >= 100 && err.status <= 599) ? err.status : 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

async function startServer() {
  await initModels();

  const adminCount = await User.count();
  if (adminCount === 0) {
    const bcrypt = require('bcrypt');
    const passwordHash = await bcrypt.hash('Admin@123', 10);
    await User.create({ name: 'Admin User', email: 'admin@team.com', passwordHash, role: 'Admin' });
    console.log('Created default admin user: admin@team.com / Admin@123');
  }

  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => {
    console.log(`Team Task Manager running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});