import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = 3000;

// Ensure data directory exists
const dataDir = join(__dirname, '.data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = join(dataDir, 'mission-control.json');

// Initialize database
let db = {
  projects: [],
  tasks: [],
  teamMembers: [],
  usageLogs: [],
  cronJobs: []
};

// Load or create database
if (fs.existsSync(dbPath)) {
  try {
    db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  } catch (err) {
    console.error('Failed to load database, starting fresh:', err);
  }
}

// Save database helper
function saveDb() {
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
}

// Seed initial data if empty
if (db.projects.length === 0) {
  db.projects.push({
    id: 1,
    name: 'Mission Control V1',
    status: 'in-progress',
    description: 'Build functional dashboard with glassmorphic UI',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  });

  db.tasks.push(
    { id: 1, project_id: 1, title: 'Setup project structure', status: 'done', description: 'Initialize repo and dependencies', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 2, project_id: 1, title: 'Build Projects tab', status: 'done', description: 'Kanban board with real data', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 3, project_id: 1, title: 'Build Team tab', status: 'done', description: 'Org chart with roles', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 4, project_id: 1, title: 'Build Usage tab', status: 'done', description: 'Token and cost tracking', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 5, project_id: 1, title: 'Build Memory tab', status: 'done', description: 'Daily logs viewer', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 6, project_id: 1, title: 'Build Schedule tab', status: 'done', description: 'Cron job visibility', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: 7, project_id: 1, title: 'Build Chat tab', status: 'done', description: 'Interface with Clio (UI complete)', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
  );

  db.teamMembers.push(
    { id: 1, name: 'Clio', role: 'AI Assistant', status: 'active', avatar: '🦋', created_at: new Date().toISOString() },
    { id: 2, name: 'Benji', role: 'Human Operator', status: 'active', avatar: '👨‍💻', created_at: new Date().toISOString() },
    { id: 3, name: 'Security Officer', role: 'Security & Compliance', status: 'placeholder', avatar: '🛡️', created_at: new Date().toISOString() },
    { id: 4, name: 'Dev', role: 'Developer Agent', status: 'active', avatar: '⚙️', created_at: new Date().toISOString() }
  );

  saveDb();
}

app.use(express.json());
app.use(express.static('dist'));

// API Routes
app.get('/api/projects', (req, res) => {
  res.json(db.projects.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at)));
});

app.get('/api/projects/:id/tasks', (req, res) => {
  const tasks = db.tasks.filter(t => t.project_id === parseInt(req.params.id));
  res.json(tasks.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
});

app.get('/api/tasks', (req, res) => {
  const tasksWithProjects = db.tasks.map(task => {
    const project = db.projects.find(p => p.id === task.project_id);
    return {
      ...task,
      project_name: project ? project.name : null
    };
  });
  res.json(tasksWithProjects.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
});

app.post('/api/tasks', (req, res) => {
  const { project_id, title, status, description } = req.body;
  const newTask = {
    id: db.tasks.length > 0 ? Math.max(...db.tasks.map(t => t.id)) + 1 : 1,
    project_id: project_id ? parseInt(project_id) : null,
    title,
    status: status || 'todo',
    description: description || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  db.tasks.push(newTask);
  saveDb();
  res.json({ id: newTask.id });
});

app.patch('/api/tasks/:id', (req, res) => {
  const taskId = parseInt(req.params.id);
  const task = db.tasks.find(t => t.id === taskId);
  
  if (task) {
    if (req.body.status !== undefined) task.status = req.body.status;
    if (req.body.title !== undefined) task.title = req.body.title;
    if (req.body.description !== undefined) task.description = req.body.description;
    task.updated_at = new Date().toISOString();
    saveDb();
  }
  
  res.json({ success: true });
});

app.delete('/api/tasks/:id', (req, res) => {
  const taskId = parseInt(req.params.id);
  db.tasks = db.tasks.filter(t => t.id !== taskId);
  saveDb();
  res.json({ success: true });
});

app.get('/api/team', (req, res) => {
  res.json(db.teamMembers.sort((a, b) => new Date(a.created_at) - new Date(b.created_at)));
});

app.get('/api/usage', (req, res) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const recentLogs = db.usageLogs.filter(log => new Date(log.timestamp) >= thirtyDaysAgo);
  const logs = recentLogs.slice(0, 100).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  
  const summary = {
    total_input_tokens: recentLogs.reduce((sum, log) => sum + (log.tokens_input || 0), 0),
    total_output_tokens: recentLogs.reduce((sum, log) => sum + (log.tokens_output || 0), 0),
    total_cost: recentLogs.reduce((sum, log) => sum + (log.cost_usd || 0), 0),
    total_calls: recentLogs.length
  };
  
  res.json({ logs, summary });
});

app.get('/api/memory/daily', (req, res) => {
  const memoryDir = '/Users/cliosworld/.openclaw/workspace/memory';
  try {
    if (!fs.existsSync(memoryDir)) {
      return res.json([]);
    }
    
    const files = fs.readdirSync(memoryDir)
      .filter(f => f.match(/\d{4}-\d{2}-\d{2}\.md$/))
      .sort()
      .reverse();
    
    const dailyLogs = files.slice(0, 30).map(file => {
      const content = fs.readFileSync(join(memoryDir, file), 'utf8');
      return { date: file.replace('.md', ''), content };
    });
    
    res.json(dailyLogs);
  } catch (err) {
    res.json([]);
  }
});

app.get('/api/memory/search', (req, res) => {
  const { query } = req.query;
  // Stub for now - would integrate with memory_search tool
  res.json({ results: [], message: 'Memory search integration pending' });
});

app.get('/api/cron', (req, res) => {
  res.json(db.cronJobs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
});

app.get('/api/stats', (req, res) => {
  const stats = {
    projects: db.projects.length,
    tasks_todo: db.tasks.filter(t => t.status === 'todo').length,
    tasks_in_progress: db.tasks.filter(t => t.status === 'in-progress').length,
    tasks_done: db.tasks.filter(t => t.status === 'done').length,
    team_members: db.teamMembers.length
  };
  res.json(stats);
});

// Fallback to index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Mission Control running at http://localhost:${PORT}`);
  console.log(`Also accessible at http://Clioss-Mac-mini.local:${PORT}`);
});
