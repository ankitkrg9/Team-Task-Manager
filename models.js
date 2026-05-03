const { Sequelize, DataTypes } = require('sequelize');
let sequelize;
if (process.env.DATABASE_URL) {
  // Production (e.g., Render + Neon Postgres)
  sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: 'postgres',
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false
      }
    },
    logging: false
  });
} else {
  // Local Development
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: 'database.sqlite',
    logging: false
  });
}

const User = sequelize.define('User', {
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.ENUM('Admin', 'Member'), allowNull: false, defaultValue: 'Member' }
});

const Project = sequelize.define('Project', {
  name: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
  dueDate: { type: DataTypes.DATEONLY, allowNull: true },
  status: { type: DataTypes.ENUM('Active', 'Completed', 'Paused'), allowNull: false, defaultValue: 'Active' }
});

const ProjectMember = sequelize.define('ProjectMember', {
  role: { type: DataTypes.ENUM('Member', 'Owner'), allowNull: false, defaultValue: 'Member' },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  projectId: { type: DataTypes.INTEGER, allowNull: false }
});

const Task = sequelize.define('Task', {
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
  status: { type: DataTypes.ENUM('Todo', 'In Progress', 'Done'), allowNull: false, defaultValue: 'Todo' },
  priority: { type: DataTypes.ENUM('Low', 'Medium', 'High'), allowNull: false, defaultValue: 'Medium' },
  dueDate: { type: DataTypes.DATEONLY, allowNull: true }
});

User.belongsToMany(Project, { through: ProjectMember, as: 'AssignedProjects', foreignKey: 'userId', otherKey: 'projectId' });
Project.belongsToMany(User, { through: ProjectMember, as: 'TeamMembers', foreignKey: 'projectId', otherKey: 'userId' });
Project.hasMany(ProjectMember, { foreignKey: 'projectId', as: 'Memberships', onDelete: 'CASCADE' });
User.hasMany(ProjectMember, { foreignKey: 'userId', as: 'Memberships', onDelete: 'CASCADE' });
ProjectMember.belongsTo(Project, { foreignKey: 'projectId' });
ProjectMember.belongsTo(User, { foreignKey: 'userId' });
Project.hasMany(Task, { foreignKey: 'projectId', onDelete: 'CASCADE' });
Task.belongsTo(Project, { foreignKey: 'projectId' });
User.hasMany(Task, { foreignKey: 'assigneeId', as: 'AssignedTasks' });
Task.belongsTo(User, { foreignKey: 'assigneeId', as: 'Assignee' });
User.hasMany(Task, { foreignKey: 'creatorId', as: 'CreatedTasks' });
Task.belongsTo(User, { foreignKey: 'creatorId', as: 'Creator' });

async function initModels() {
  await sequelize.sync();
}

module.exports = { sequelize, User, Project, Task, ProjectMember, initModels };