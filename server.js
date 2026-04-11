import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import { execSync, spawn } from 'child_process';
import { homedir } from 'os';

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
  cronJobs: [],
  claudeSessions: [],
  claudeTasks: [],
  chatMessages: []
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
// Health check
app.get('/api/health', (req, res) => {
  const status = { server: 'ok', gateway: 'unknown', lastHeartbeat: null };

  try {
    const result = execSync('curl -s --max-time 2 http://localhost:18789/health', { encoding: 'utf8' });
    const json = JSON.parse(result);
    status.gateway = json.ok ? 'ok' : 'error';
  } catch (_) {
    status.gateway = 'error';
  }

  try {
    const logPath = join(__dirname, '.data/heartbeat.log');
    if (fs.existsSync(logPath)) {
      const stat = fs.statSync(logPath);
      status.lastHeartbeat = stat.mtime.toISOString();
    }
  } catch (_) {}

  res.json(status);
});

app.get('/api/projects', (req, res) => {
  res.json(db.projects.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at)));
});

app.post('/api/projects', (req, res) => {
  const { name, description, status } = req.body;
  if (!name || typeof name !== 'string' || name.length > 200) {
    return res.status(400).json({ error: 'Invalid name' });
  }
  const project = {
    id: db.projects.length > 0 ? Math.max(...db.projects.map(p => p.id)) + 1 : 1,
    name,
    description: description || '',
    status: status || 'in-progress',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  db.projects.push(project);
  saveDb();
  res.json(project);
});

app.patch('/api/projects/:id', (req, res) => {
  const project = db.projects.find(p => p.id === parseInt(req.params.id));
  if (!project) return res.status(404).json({ error: 'Not found' });
  if (req.body.name !== undefined) project.name = req.body.name;
  if (req.body.description !== undefined) project.description = req.body.description;
  if (req.body.status !== undefined) project.status = req.body.status;
  project.updated_at = new Date().toISOString();
  saveDb();
  res.json(project);
});

app.delete('/api/projects/:id', (req, res) => {
  const id = parseInt(req.params.id);
  db.projects = db.projects.filter(p => p.id !== id);
  // Unassign tasks from deleted project
  db.tasks.forEach(t => { if (t.project_id === id) t.project_id = null; });
  saveDb();
  res.json({ success: true });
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
  const { project_id, title, status, description, parent_id } = req.body;
  const VALID_STATUSES = ['todo', 'in-progress', 'done'];
  if (!title || typeof title !== 'string' || title.length > 500) {
    return res.status(400).json({ error: 'Invalid title' });
  }
  if (status && !VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  if (description && (typeof description !== 'string' || description.length > 2000)) {
    return res.status(400).json({ error: 'Invalid description' });
  }
  const newTask = {
    id: db.tasks.length > 0 ? Math.max(...db.tasks.map(t => t.id)) + 1 : 1,
    project_id: project_id ? parseInt(project_id) : null,
    parent_id: parent_id ? parseInt(parent_id) : null,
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

  // Merge explicit usage logs + claude sessions
  const sessionLogs = (db.claudeSessions || []).map(s => ({
    id: `session-${s.id}`,
    timestamp: s.timestamp || s.created_at,
    model: 'claude-code',
    tokens_input: s.total_input_tokens || 0,
    tokens_output: s.total_output_tokens || 0,
    cost_usd: s.cost_usd || 0,
    task_description: s.summary || s.project || ''
  }));

  const allLogs = [...db.usageLogs, ...sessionLogs];
  const recentLogs = allLogs.filter(log => new Date(log.timestamp) >= thirtyDaysAgo);
  const logs = recentLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 100);

  const summary = {
    total_input_tokens: recentLogs.reduce((sum, log) => sum + (log.tokens_input || 0), 0),
    total_output_tokens: recentLogs.reduce((sum, log) => sum + (log.tokens_output || 0), 0),
    total_cost: recentLogs.reduce((sum, log) => sum + (log.cost_usd || 0), 0),
    total_calls: recentLogs.length
  };

  res.json({ logs, summary });
});

// Ingest per-session token/cost data (called by Stop hook)
app.post('/api/usage/log', (req, res) => {
  const { model, tokens_input, tokens_output, cost_usd, task_description, session_id } = req.body;
  const entry = {
    id: Date.now(),
    timestamp: new Date().toISOString(),
    model: model || 'unknown',
    tokens_input: parseInt(tokens_input) || 0,
    tokens_output: parseInt(tokens_output) || 0,
    cost_usd: parseFloat(cost_usd) || 0,
    task_description: task_description || '',
    session_id: session_id || null
  };
  db.usageLogs.push(entry);
  // Keep last 1000 entries
  if (db.usageLogs.length > 1000) db.usageLogs = db.usageLogs.slice(-1000);
  saveDb();
  res.json({ id: entry.id });
});

// Rescan all JSONL session files and backfill real token counts
app.post('/api/usage/rescan', (req, res) => {
  const projectsDir = join(homedir(), '.claude', 'projects');
  let updated = 0;
  let errors = 0;

  function readJsonl(filePath) {
    let input = 0, output = 0, cacheCreate = 0, cacheRead = 0, turns = 0;
    try {
      const lines = fs.readFileSync(filePath, 'utf8').split('\n');
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const msg = JSON.parse(line);
          if (msg.type === 'assistant') {
            const usage = msg.message?.usage || {};
            if (Object.keys(usage).length) {
              turns++;
              input += usage.input_tokens || 0;
              output += usage.output_tokens || 0;
              cacheCreate += usage.cache_creation_input_tokens || 0;
              cacheRead += usage.cache_read_input_tokens || 0;
            }
          }
        } catch (_) {}
      }
    } catch (_) { errors++; return null; }
    const billable = input + cacheCreate;
    const cost = (billable / 1e6) * 3.0 + (cacheRead / 1e6) * 0.30 + (output / 1e6) * 15.0;
    return { total_input: input + cacheCreate + cacheRead, total_output: output, cost, turns };
  }

  if (!fs.existsSync(projectsDir)) return res.json({ updated: 0, errors: 0 });

  for (const dir of fs.readdirSync(projectsDir)) {
    const dirPath = join(projectsDir, dir);
    if (!fs.statSync(dirPath).isDirectory()) continue;
    for (const file of fs.readdirSync(dirPath)) {
      if (!file.endsWith('.jsonl') || file.includes('.reset.')) continue;
      const sessionId = file.replace('.jsonl', '');
      const stats = readJsonl(join(dirPath, file));
      if (!stats || stats.turns === 0) continue;

      // Update matching claudeSession
      const session = (db.claudeSessions || []).find(s => s.session_id === sessionId);
      if (session) {
        session.total_input_tokens = stats.total_input;
        session.total_output_tokens = stats.total_output;
        session.cost_usd = Math.round(stats.cost * 1e6) / 1e6;
        updated++;
      }

      // Upsert into usageLogs
      const existing = (db.usageLogs || []).find(l => l.session_id === sessionId);
      if (existing) {
        existing.tokens_input = stats.total_input;
        existing.tokens_output = stats.total_output;
        existing.cost_usd = Math.round(stats.cost * 1e6) / 1e6;
      } else {
        const fileStat = fs.statSync(join(dirPath, file));
        db.usageLogs.push({
          id: `rescan-${sessionId}`,
          timestamp: fileStat.mtime.toISOString(),
          model: 'claude-sonnet-4-6',
          tokens_input: stats.total_input,
          tokens_output: stats.total_output,
          cost_usd: Math.round(stats.cost * 1e6) / 1e6,
          task_description: `Rescanned: ${dir.split('-').pop() || 'session'}`,
          session_id: sessionId
        });
        updated++;
      }
    }
  }

  if (db.usageLogs.length > 1000) db.usageLogs = db.usageLogs.slice(-1000);
  saveDb();
  res.json({ updated, errors });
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

app.get('/api/cron', (req, res) => {
  const jobs = [...db.cronJobs];

  // Read real system crontab
  try {
    const raw = execSync('crontab -l 2>/dev/null', { encoding: 'utf8' });
    const lines = raw.split('\n').filter(l => l.trim() && !l.startsWith('#'));
    lines.forEach((line, i) => {
      const parts = line.trim().split(/\s+/);
      if (parts.length < 6) return;
      const schedule = parts.slice(0, 5).join(' ');
      const command = parts.slice(5).join(' ');
      const mainCmd = command.split(/\s+(?:>>|>|2>|\|)/)[0].trim();
      const name = mainCmd.split('/').pop().replace(/\.sh$/, '').replace(/[-_]/g, ' ');
      jobs.push({
        id: `crontab-${i}`,
        name,
        schedule,
        command,
        enabled: true,
        last_run: null,
        next_run: null,
        source: 'crontab',
        created_at: new Date().toISOString()
      });
    });
  } catch (_) {}

  // Read OpenClaw cron jobs
  try {
    const raw = execSync('openclaw cron list --json 2>/dev/null', { encoding: 'utf8', timeout: 5000 });
    const data = JSON.parse(raw);
    (data.jobs || []).forEach(job => {
      jobs.push({
        id: `openclaw-${job.id}`,
        name: job.name || job.id,
        schedule: job.schedule || '',
        command: job.prompt || job.command || '',
        enabled: job.enabled !== false,
        last_run: job.lastRunAt || null,
        next_run: job.nextRunAt || null,
        source: 'openclaw',
        created_at: job.createdAt || new Date().toISOString()
      });
    });
  } catch (_) {}

  res.json(jobs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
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

// Claude Code Sessions
app.post('/api/claude/sessions', (req, res) => {
  const { date, timestamp, project, summary, key_actions, working_directory, duration_minutes } = req.body;
  const session = {
    id: Date.now(),
    date: date || new Date().toISOString().split('T')[0],
    timestamp: timestamp || new Date().toISOString(),
    project: project || 'unknown',
    summary: summary || '',
    key_actions: key_actions || [],
    working_directory: working_directory || '',
    duration_minutes: duration_minutes || null,
    source: 'claude-code',
    created_at: new Date().toISOString()
  };
  if (!db.claudeSessions) db.claudeSessions = [];
  db.claudeSessions.push(session);
  saveDb();
  res.json({ id: session.id });
});

app.get('/api/claude/sessions', (req, res) => {
  if (!db.claudeSessions) db.claudeSessions = [];
  const sessions = [...db.claudeSessions].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  res.json(sessions.slice(0, 100));
});

// Claude Code Tasks
app.post('/api/claude/tasks', (req, res) => {
  const { task_id, subject, description, status, session_date } = req.body;
  if (!db.claudeTasks) db.claudeTasks = [];
  
  const existing = db.claudeTasks.find(t => t.task_id === task_id && t.session_date === session_date);
  if (existing) {
    existing.status = status || existing.status;
    existing.subject = subject || existing.subject;
    existing.updated_at = new Date().toISOString();
    saveDb();
    return res.json({ id: existing.id });
  }
  
  const task = {
    id: Date.now(),
    task_id,
    subject,
    description: description || '',
    status: status || 'pending',
    session_date: session_date || new Date().toISOString().split('T')[0],
    source: 'claude-code',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  db.claudeTasks.push(task);
  saveDb();
  res.json({ id: task.id });
});

app.get('/api/claude/tasks', (req, res) => {
  if (!db.claudeTasks) db.claudeTasks = [];
  const { date } = req.query;
  let tasks = [...db.claudeTasks];
  if (date) tasks = tasks.filter(t => t.session_date === date);
  res.json(tasks.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
});

// Chat with Clio via OpenClaw agent
app.get('/api/chat/messages', (req, res) => {
  if (!db.chatMessages) db.chatMessages = [];
  res.json(db.chatMessages.slice(-100));
});

app.post('/api/chat/messages', (req, res) => {
  const { content } = req.body;
  if (!content || typeof content !== 'string' || content.length > 4000) {
    return res.status(400).json({ error: 'Invalid message' });
  }
  if (!db.chatMessages) db.chatMessages = [];

  const userMsg = {
    id: Date.now(),
    role: 'user',
    content,
    timestamp: new Date().toISOString(),
    status: 'sent'
  };
  db.chatMessages.push(userMsg);

  const pendingMsg = {
    id: Date.now() + 1,
    role: 'assistant',
    content: '',
    timestamp: new Date().toISOString(),
    status: 'pending'
  };
  db.chatMessages.push(pendingMsg);
  saveDb();
  res.json({ id: userMsg.id, pendingId: pendingMsg.id });

  // Run OpenClaw agent asynchronously
  const proc = spawn('openclaw', ['agent', '--agent', 'main', '--message', content, '--json'], {
    env: { ...process.env, PATH: `/opt/homebrew/bin:${process.env.PATH}` }
  });

  let stdout = '';
  let stderr = '';
  proc.stdout.on('data', d => { stdout += d.toString(); });
  proc.stderr.on('data', d => { stderr += d.toString(); });

  proc.on('close', (code) => {
    const idx = db.chatMessages.findIndex(m => m.id === pendingMsg.id);
    if (idx === -1) return;
    try {
      const result = JSON.parse(stdout);
      // openclaw agent --json returns {result: {payloads: [{text: "..."}]}}
      const payloads = result?.result?.payloads;
      const text = (Array.isArray(payloads) && payloads[0]?.text)
        || result.text || result.content || result.reply || result.message
        || stdout.trim();
      const status = result.status === 'ok' || result.status === 'done' ? 'done' : (code === 0 ? 'done' : 'error');
      db.chatMessages[idx] = { ...pendingMsg, content: text, status, timestamp: new Date().toISOString() };
    } catch (_) {
      const text = stdout.trim() || stderr.trim() || 'No response';
      db.chatMessages[idx] = { ...pendingMsg, content: text, status: code === 0 ? 'done' : 'error', timestamp: new Date().toISOString() };
    }
    saveDb();
  });
});

// Heartbeat endpoint
app.post('/api/heartbeat', (req, res) => {
  const { source, message, timestamp } = req.body;
  if (!db.claudeSessions) db.claudeSessions = [];
  console.log(`[Heartbeat] ${source}: ${message} at ${timestamp || new Date().toISOString()}`);
  res.json({ ok: true, received_at: new Date().toISOString() });
});

// Workspace memory files directory
const workspaceDir = '/Users/cliosworld/.openclaw/workspace';

// Real memory search
app.get('/api/memory/search', (req, res) => {
  const { query } = req.query;
  if (query && (typeof query !== 'string' || query.length > 200)) {
    return res.json({ results: [] });
  }
  if (!query) return res.json({ results: [] });
  
  const memoryDir = '/Users/cliosworld/.openclaw/workspace/memory';
  const results = [];
  
  try {
    if (fs.existsSync(memoryDir)) {
      const files = fs.readdirSync(memoryDir)
        .filter(f => f.match(/\d{4}-\d{2}-\d{2}\.md$/))
        .sort().reverse();
      
      for (const file of files) {
        const content = fs.readFileSync(join(memoryDir, file), 'utf8');
        if (content.toLowerCase().includes(query.toLowerCase())) {
          const lines = content.split('\n');
          const matchingLines = lines
            .map((line, i) => ({ line, lineNum: i + 1 }))
            .filter(({ line }) => line.toLowerCase().includes(query.toLowerCase()))
            .map(({ line, lineNum }) => ({ lineNum, text: line.trim() }));
          results.push({ date: file.replace('.md', ''), source: 'clio', matches: matchingLines });
        }
      }
    }
    
    // Also search Claude Code sessions
    if (db.claudeSessions) {
      for (const session of db.claudeSessions) {
        const searchText = `${session.summary} ${(session.key_actions || []).join(' ')}`.toLowerCase();
        if (searchText.includes(query.toLowerCase())) {
          results.push({ date: session.date, source: 'claude-code', session_id: session.id, matches: [{ text: session.summary }] });
        }
      }
    }

    // Also search workspace .md files
    if (fs.existsSync(workspaceDir)) {
      const wsFiles = fs.readdirSync(workspaceDir).filter(f => f.endsWith('.md'));
      for (const file of wsFiles) {
        try {
          const content = fs.readFileSync(join(workspaceDir, file), 'utf8');
          if (content.toLowerCase().includes(query.toLowerCase())) {
            const lines = content.split('\n');
            const matchingLines = lines
              .map((line, i) => ({ line, lineNum: i + 1 }))
              .filter(({ line }) => line.toLowerCase().includes(query.toLowerCase()))
              .map(({ line, lineNum }) => ({ lineNum, text: line.trim() }));
            const stat = fs.statSync(join(workspaceDir, file));
            results.push({
              date: stat.mtime.toISOString().split('T')[0],
              source: 'workspace',
              filename: file,
              matches: matchingLines
            });
          }
        } catch (_) {}
      }
    }
  } catch (err) {
    console.error('Memory search error:', err);
  }
  
  res.json({ results: results.slice(0, 50) });
});

// Workspace memory files — supports ?subdir= for subdirectories
app.get('/api/memory/workspace', (req, res) => {
  try {
    const subdir = req.query.subdir || '';
    // Validate subdir: only allow safe relative paths
    if (subdir && !/^[a-zA-Z0-9_.\-/]+$/.test(subdir)) {
      return res.status(400).json({ error: 'Invalid subdir' });
    }
    const targetDir = subdir ? join(workspaceDir, subdir) : workspaceDir;
    if (!fs.existsSync(targetDir)) return res.json([]);
    const files = fs.readdirSync(targetDir)
      .filter(f => f.endsWith('.md'))
      .map(f => {
        const filePath = join(targetDir, f);
        const stat = fs.statSync(filePath);
        return { name: f, path: filePath, size: stat.size, modified: stat.mtime.toISOString(), subdir: subdir || null };
      });
    res.json(files);
  } catch (err) {
    res.json([]);
  }
});

// Agent definitions from docs
const agentEmoji = { clio: '🦋', dev: '⚙️', brief: '📋', pace: '⏱️', cash: '💰', charger: '⚡', yoda: '🧙' };
const agentColors = { clio: 'purple', dev: 'blue', brief: 'green', pace: 'orange', cash: 'gold', charger: 'teal', yoda: 'indigo' };

function parseAgentFile(filePath, filename) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    const name = (lines[0] || '').replace(/^#+\s*/, '').trim();
    const purposeIdx = lines.findIndex(l => /^##\s+Purpose/i.test(l));
    let purpose = '';
    if (purposeIdx >= 0) {
      purpose = lines.slice(purposeIdx + 1).find(l => l.trim())?.trim() || '';
    }
    const id = filename.replace('.md', '').toLowerCase();
    const stat = fs.statSync(filePath);
    return {
      id, name, purpose, content,
      avatar: agentEmoji[id] || '🤖',
      color: agentColors[id] || 'gray',
      status: 'active',
      source: 'file',
      modified: stat.mtime.toISOString()
    };
  } catch (_) { return null; }
}

app.get('/api/team/agents', (req, res) => {
  const agentsDirs = [
    join(workspaceDir, 'mission-control/docs/projects/setting-up-clio/team/agents'),
    join(workspaceDir, 'team/agents')
  ];
  const seen = new Set();
  const agents = [];

  for (const dir of agentsDirs) {
    if (!fs.existsSync(dir)) continue;
    fs.readdirSync(dir).filter(f => f.endsWith('.md')).forEach(f => {
      if (seen.has(f)) return;
      seen.add(f);
      const agent = parseAgentFile(join(dir, f), f);
      if (agent) agents.push(agent);
    });
  }

  // Also include Benji from db
  const benji = db.teamMembers?.find(m => m.name === 'Benji');
  if (benji) {
    agents.unshift({ id: 'benji', name: 'Benji', purpose: 'Human principal and mission lead.', avatar: '👨‍💻', color: 'gold', status: 'active', source: 'db', role: benji.role });
  }

  res.json(agents);
});

app.get('/api/memory/workspace/:filename', (req, res) => {
  const { filename } = req.params;
  if (!/^[A-Za-z0-9_.-]+\.md$/.test(filename)) {
    return res.status(400).json({ error: 'Invalid filename' });
  }
  const subdir = req.query.subdir || '';
  if (subdir && !/^[a-zA-Z0-9_.\-/]+$/.test(subdir)) {
    return res.status(400).json({ error: 'Invalid subdir' });
  }
  const baseDir = subdir ? join(workspaceDir, subdir) : workspaceDir;
  const filePath = join(baseDir, filename);
  try {
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Not found' });
    const content = fs.readFileSync(filePath, 'utf8');
    const stat = fs.statSync(filePath);
    res.json({ name: filename, content, modified: stat.mtime.toISOString() });
  } catch (err) {
    res.status(500).json({ error: 'Read failed' });
  }
});

app.put('/api/memory/workspace/:filename', (req, res) => {
  const { filename } = req.params;
  if (!/^[A-Za-z0-9_.-]+\.md$/.test(filename)) {
    return res.status(400).json({ error: 'Invalid filename' });
  }
  const subdir = req.query.subdir || '';
  if (subdir && !/^[a-zA-Z0-9_.\-/]+$/.test(subdir)) {
    return res.status(400).json({ error: 'Invalid subdir' });
  }
  const { content } = req.body;
  if (typeof content !== 'string') return res.status(400).json({ error: 'content required' });
  const baseDir = subdir ? join(workspaceDir, subdir) : workspaceDir;
  const filePath = join(baseDir, filename);
  try {
    fs.mkdirSync(baseDir, { recursive: true });
    fs.writeFileSync(filePath, content, 'utf8');
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Write failed' });
  }
});

// Team activity
app.get('/api/team/activity', (req, res) => {
  if (!db.claudeSessions) db.claudeSessions = [];
  if (!db.claudeTasks) db.claudeTasks = [];

  // Clio: sessions from openclaw source or non-mission-control projects
  const clioSessions = db.claudeSessions
    .filter(s => s.source === 'openclaw' || s.project === 'clio' || s.working_directory?.includes('clio'))
    .sort((a, b) => new Date(b.timestamp || b.created_at) - new Date(a.timestamp || a.created_at))
    .slice(0, 5);

  const clioLastActive = clioSessions[0]?.timestamp || clioSessions[0]?.created_at || null;

  // Dev: all claude-code sessions
  const devSessions = db.claudeSessions
    .filter(s => s.source === 'claude-code')
    .sort((a, b) => new Date(b.timestamp || b.created_at) - new Date(a.timestamp || a.created_at))
    .slice(0, 5);

  const devLastActive = devSessions[0]?.timestamp || devSessions[0]?.created_at || null;

  const devInProgressTasks = [
    ...db.claudeTasks.filter(t => t.status === 'in-progress' || t.status === 'pending'),
    ...db.tasks.filter(t => t.status === 'in-progress').map(t => {
      const project = db.projects.find(p => p.id === t.project_id);
      return { ...t, subject: t.title, project_name: project?.name };
    })
  ].slice(0, 10);

  res.json({
    clio: { recentSessions: clioSessions, lastActive: clioLastActive },
    dev: { recentSessions: devSessions, inProgressTasks: devInProgressTasks, lastActive: devLastActive },
    benji: { lastActive: null }
  });
});

// Fallback to index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Mission Control running at http://localhost:${PORT}`);
  console.log(`Also accessible at http://Clioss-Mac-mini.local:${PORT}`);
});
