const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboardSection');
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const loginTab = document.getElementById('loginTab');
const signupTab = document.getElementById('signupTab');
const logoutBtn = document.getElementById('logoutBtn');
const userBadge = document.getElementById('userBadge');
const projectCountEl = document.getElementById('projectCount');
const todoCountEl = document.getElementById('todoCount');
const inProgressCountEl = document.getElementById('inProgressCount');
const doneCountEl = document.getElementById('doneCount');
const statsGrid = document.getElementById('statsGrid');
const projectStatCard = document.getElementById('projectStatCard');
const overdueSection = document.getElementById('overdueSection');
const overdueList = document.getElementById('overdueList');
const taskCreationSection = document.getElementById('taskCreationSection');
const projectCreationSection = document.getElementById('projectCreationSection');
const memberProgressSection = document.getElementById('memberProgressSection');
const memberProgressList = document.getElementById('memberProgressList');
const projectsSection = document.getElementById('projectsSection');
const projectSelect = document.getElementById('projectSelect');
const projectDetails = document.getElementById('projectDetails');
const projectFilter = document.getElementById('projectFilter');
const projectForm = document.getElementById('projectForm');
const taskForm = document.getElementById('taskForm');
const projectName = document.getElementById('projectName');
const projectDescription = document.getElementById('projectDescription');
const projectDueDate = document.getElementById('projectDueDate');
const taskTitle = document.getElementById('taskTitle');
const taskDescription = document.getElementById('taskDescription');
const taskAssignee = document.getElementById('taskAssignee');
const taskPriority = document.getElementById('taskPriority');
const taskDueDate = document.getElementById('taskDueDate');

let currentUser = null;

function setActiveTab(tab) {
  loginTab.classList.toggle('active', tab === 'login');
  signupTab.classList.toggle('active', tab === 'signup');
  loginForm.classList.toggle('hidden', tab !== 'login');
  signupForm.classList.toggle('hidden', tab !== 'signup');
}

loginTab.addEventListener('click', () => setActiveTab('login'));
signupTab.addEventListener('click', () => setActiveTab('signup'));

projectFilter.addEventListener('change', () => {
  renderTasks(cachedTasks);
});

projectSelect.addEventListener('change', () => {
  showProjectDetails(projectSelect.value, cachedProjects);
  projectFilter.value = projectSelect.value;
  renderTasks(cachedTasks);
});

async function request(url, options = {}) {
  const token = localStorage.getItem('ttm_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  
  try {
    const res = await fetch(url, { headers, cache: 'no-cache', ...options });
    
    const text = await res.text();
    
    // For empty responses (like 204 No Content), return empty object
    if (!text || text.trim() === '') {
      if (!res.ok) throw new Error('Request failed');
      return {};
    }
    
    // Try to parse JSON
    let body = {};
    try {
      body = JSON.parse(text);
    } catch (e) {
      // If not valid JSON and response is not OK, throw error
      if (!res.ok) throw new Error('Server error: ' + text.substring(0, 100));
      // Otherwise return empty object for non-JSON successful responses
      return {};
    }
    
    // Check if response is OK
    if (!res.ok) throw new Error(body.error || 'Request failed');
    return body;
  } catch (err) {
    console.error('Request error:', err);
    throw err;
  }
}

function showMessage(message) {
  alert(message);
}

async function loadUser() {
  const token = localStorage.getItem('ttm_token');
  if (!token) return false;
  try {
    const response = await request('/api/auth/me');
    currentUser = response.user;
    return true;
  } catch (err) {
    localStorage.removeItem('ttm_token');
    return false;
  }
}

function showDashboard() {
  authSection.classList.add('hidden');
  dashboardSection.classList.remove('hidden');
  userBadge.textContent = `${currentUser.name} • ${currentUser.role}`;
  if (taskCreationSection) {
    if (currentUser.role !== 'Admin') {
      taskCreationSection.classList.add('hidden');
    } else {
      taskCreationSection.classList.remove('hidden');
    }
  }
  if (projectCreationSection) {
    if (currentUser.role !== 'Admin') {
      projectCreationSection.classList.add('hidden');
    } else {
      projectCreationSection.classList.remove('hidden');
    }
  }
  if (memberProgressSection) {
    if (currentUser.role === 'Admin') {
      memberProgressSection.classList.remove('hidden');
    } else {
      memberProgressSection.classList.add('hidden');
    }
  }
  if (projectFilter) {
    if (currentUser.role === 'Admin') {
      projectFilter.classList.remove('hidden');
    } else {
      projectFilter.classList.add('hidden');
    }
  }
  if (projectsSection) {
    if (currentUser.role === 'Admin') {
      projectsSection.classList.remove('hidden');
    } else {
      projectsSection.classList.add('hidden');
    }
  }
  if (statsGrid) {
    statsGrid.classList.remove('hidden');
  }
  if (projectStatCard) {
    if (currentUser.role === 'Admin') {
      projectStatCard.classList.remove('hidden');
    } else {
      projectStatCard.classList.add('hidden');
    }
  }
}

function showAuth() {
  dashboardSection.classList.add('hidden');
  authSection.classList.remove('hidden');
}

async function updateTaskStatus(taskId, status) {
  try {
    await request(`/api/tasks/${taskId}`, { method: 'PUT', body: JSON.stringify({ status }) });
    refreshData();
  } catch (err) {
    showMessage(err.message);
  }
}

async function deleteTask(taskId) {
  if (confirm('Are you sure you want to delete this task?')) {
    try {
      const result = await request(`/api/tasks/${taskId}`, { method: 'DELETE' });
      refreshData();
      showMessage('Task deleted successfully');
    } catch (err) {
      console.error('Delete error:', err);
      showMessage('Error deleting task: ' + err.message);
    }
  }
}

async function deleteProject(projectId) {
  if (confirm('Are you sure you want to delete this project?')) {
    try {
      const result = await request(`/api/projects/${projectId}`, { method: 'DELETE' });
      refreshData();
      showMessage('Project deleted successfully');
    } catch (err) {
      console.error('Delete error:', err);
      showMessage('Error deleting project: ' + err.message);
    }
  }
}

function renderTasks(tasks) {
  let filteredTasks = tasks;
  if (projectFilter.value) {
    filteredTasks = tasks.filter(task => task.projectId == projectFilter.value);
  }
  taskList.innerHTML = filteredTasks.map(task => `
    <li>
      <strong>${task.title}</strong>
      <p>${task.description || 'No description'}</p>
      <small>Project: ${task.Project ? task.Project.name : 'Unknown'} | Status: ${task.status} | Priority: ${task.priority}</small>
      ${(currentUser.role === 'Admin' || (task.Assignee && task.Assignee.id === currentUser.id)) ? `
        <select onchange="updateTaskStatus(${task.id}, this.value)">
          <option value="Todo" ${task.status === 'Todo' ? 'selected' : ''}>Todo</option>
          <option value="In Progress" ${task.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
          <option value="Done" ${task.status === 'Done' ? 'selected' : ''}>Done</option>
        </select>
      ` : ''}
      ${currentUser.role === 'Admin' ? `<button onclick="deleteTask(${task.id})" class="secondary">Delete</button>` : ''}
    </li>
  `).join('');
}

function showProjectDetails(projectId, projects) {
  const project = projects.find(p => p.id == projectId);
  if (project) {
    projectDetails.innerHTML = `
      <strong>${project.name}</strong>
      <p>${project.description || 'No description'}</p>
      <small>Due: ${project.dueDate || 'No due date'}</small>
      <button onclick="deleteProject(${project.id})" class="secondary">Delete Project</button>
    `;
  } else {
    projectDetails.innerHTML = '';
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  try {
    const data = await request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    localStorage.setItem('ttm_token', data.token);
    currentUser = data.user;
    showDashboard();
    refreshData();
  } catch (err) {
    showMessage(err.message);
  }
});

signupForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const password = document.getElementById('signupPassword').value;
  try {
    const data = await request('/api/auth/signup', { method: 'POST', body: JSON.stringify({ name, email, password }) });
    localStorage.setItem('ttm_token', data.token);
    currentUser = data.user;
    showDashboard();
    refreshData();
  } catch (err) {
    showMessage(err.message);
  }
});

logoutBtn.addEventListener('click', () => {
  localStorage.removeItem('ttm_token');
  currentUser = null;
  showAuth();
});

projectForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = {
    name: projectName.value.trim(),
    description: projectDescription.value.trim(),
    dueDate: projectDueDate.value || null
  };
  try {
    await request('/api/projects', { method: 'POST', body: JSON.stringify(payload) });
    projectForm.reset();
    refreshData();
  } catch (err) {
    showMessage(err.message);
  }
});

taskForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = {
    title: taskTitle.value.trim(),
    description: taskDescription.value.trim(),
    projectId: taskProject.value,
    assigneeEmail: taskAssignee.value.trim() || undefined,
    priority: taskPriority.value,
    dueDate: taskDueDate.value || null
  };
  try {
    await request('/api/tasks', { method: 'POST', body: JSON.stringify(payload) });
    taskForm.reset();
    refreshData();
  } catch (err) {
    showMessage(err.message);
  }
});

let cachedProjects = [];
let cachedTasks = [];

async function refreshData() {
  try {
    // Fetch dashboard stats
    const dashboard = await request('/api/dashboard');
    projectCountEl.textContent = dashboard.projectCount;
    todoCountEl.textContent = dashboard.todoCount;
    inProgressCountEl.textContent = dashboard.inProgressCount;
    doneCountEl.textContent = dashboard.doneCount;

    // Show overdue section if there are overdue tasks
    if (dashboard.overdue.length > 0) {
      overdueSection.classList.remove('hidden');
      overdueList.innerHTML = dashboard.overdue.map(task => `<li>${task.title} (Due: ${task.dueDate})</li>`).join('');
    } else {
      overdueSection.classList.add('hidden');
    }

    // Show member progress for admin
    if (dashboard.memberProgress && dashboard.memberProgress.length > 0) {
      memberProgressList.innerHTML = dashboard.memberProgress.map(member => `
        <li>
          <strong>${member.name}</strong>: ${member.progress}% (${member.done}/${member.total} tasks done)
        </li>
      `).join('');
    }

    // Fetch projects
    const projects = await request('/api/projects');
    cachedProjects = projects;
    // Populate project select
    projectSelect.innerHTML = '<option value="">Select Project</option>' +
      projects.map(project => `<option value="${project.id}">${project.name}</option>`).join('');

    // Populate project select for task creation
    taskProject.innerHTML = '<option value="">Select Project</option>' +
      projects.map(project => `<option value="${project.id}">${project.name}</option>`).join('');

    // Populate project filter for admin
    if (currentUser.role === 'Admin') {
      projectFilter.innerHTML = '<option value="">All Projects</option>' +
        projects.map(project => `<option value="${project.id}">${project.name}</option>`).join('');
    }

    // Fetch tasks
    const tasks = await request('/api/tasks');
    cachedTasks = tasks;
    localStorage.setItem('cachedTasks', JSON.stringify(tasks));
    renderTasks(tasks);
  } catch (err) {
    showMessage('Failed to refresh data: ' + err.message);
  }
}

(async () => {
  const loggedIn = await loadUser();
  if (loggedIn) {
    showDashboard();
    refreshData();
  } else {
    showAuth();
  }
})();
