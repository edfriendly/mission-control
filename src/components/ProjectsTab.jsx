import React, { useState, useEffect } from 'react';
import { Plus, Trash2, ChevronLeft, ChevronRight, Pencil, Check, X, ChevronDown, ChevronRight as ChevronRightSm } from 'lucide-react';
import './ProjectsTab.css';

const statusColors = {
  todo: '#6b7280',
  'in-progress': '#f59e0b',
  done: '#10b981'
};

const statusLabels = {
  todo: 'To Do',
  'in-progress': 'In Progress',
  done: 'Done'
};

const claudeStatusMap = {
  pending: 'todo',
  in_progress: 'in-progress',
  completed: 'done'
};

function toYMD(date) { return date.toISOString().split('T')[0]; }

function formatDisplayDate(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
  });
}

// ── Task Card ────────────────────────────────────────────────
function TaskCard({ task, subtasks, projects, onStatusChange, onDelete, onAddSubtask }) {
  const [expanded, setExpanded] = useState(false);
  const [addingSub, setAddingSub] = useState(false);
  const [subTitle, setSubTitle] = useState('');

  const handleAddSub = async () => {
    if (!subTitle.trim()) return;
    await onAddSubtask(task.id, task.project_id, subTitle.trim());
    setSubTitle('');
    setAddingSub(false);
    setExpanded(true);
  };

  return (
    <div className="task-card glass-card">
      <div className="task-header">
        <h4>{task.title}</h4>
        <div className="task-actions">
          <button className="btn-icon" onClick={() => setAddingSub(!addingSub)} title="Add subtask">
            <Plus size={13} />
          </button>
          <button className="btn-icon danger" onClick={() => onDelete(task.id)} title="Delete">
            <Trash2 size={13} />
          </button>
        </div>
      </div>
      {task.description && <p className="task-description">{task.description}</p>}
      {task.project_name && <div className="task-project">{task.project_name}</div>}

      {subtasks.length > 0 && (
        <button className="subtask-toggle" onClick={() => setExpanded(!expanded)}>
          {expanded ? <ChevronDown size={13} /> : <ChevronRightSm size={13} />}
          {subtasks.length} subtask{subtasks.length !== 1 ? 's' : ''}
        </button>
      )}

      {expanded && subtasks.length > 0 && (
        <div className="subtasks">
          {subtasks.map(sub => (
            <div key={sub.id} className="subtask-item">
              <input
                type="checkbox"
                className="subtask-check"
                checked={sub.status === 'done'}
                onChange={() => onStatusChange(sub.id, sub.status === 'done' ? 'todo' : 'done')}
              />
              <span className={sub.status === 'done' ? 'subtask-done' : ''}>{sub.title}</span>
              <button className="btn-icon danger xs" onClick={() => onDelete(sub.id)}>
                <Trash2 size={11} />
              </button>
            </div>
          ))}
        </div>
      )}

      {addingSub && (
        <div className="subtask-add-row">
          <input
            autoFocus
            type="text"
            className="input xs"
            placeholder="Subtask title..."
            value={subTitle}
            onChange={e => setSubTitle(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleAddSub(); if (e.key === 'Escape') setAddingSub(false); }}
          />
          <button className="btn-icon ok" onClick={handleAddSub}><Check size={13} /></button>
          <button className="btn-icon" onClick={() => setAddingSub(false)}><X size={13} /></button>
        </div>
      )}
    </div>
  );
}

// ── Project Pill ─────────────────────────────────────────────
function ProjectPill({ project, selected, onClick, onEdit, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(project.name);

  const save = async () => {
    if (!name.trim()) return;
    await onEdit(project.id, name.trim());
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="project-pill editing">
        <input
          autoFocus
          className="input xs"
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') { setName(project.name); setEditing(false); } }}
        />
        <button className="btn-icon ok xs" onClick={save}><Check size={12} /></button>
        <button className="btn-icon xs" onClick={() => { setName(project.name); setEditing(false); }}><X size={12} /></button>
      </div>
    );
  }

  return (
    <div className={`project-pill ${selected ? 'selected' : ''}`}>
      <span onClick={onClick}>{project.name}</span>
      <button className="pill-edit" onClick={() => setEditing(true)}><Pencil size={11} /></button>
      <button className="pill-delete" onClick={() => onDelete(project.id)}><Trash2 size={11} /></button>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────
function ProjectsTab() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null); // null = All
  const [newTask, setNewTask] = useState({ title: '', status: 'todo', project_id: null, description: '' });
  const [showAddTask, setShowAddTask] = useState(false);
  const [showAddProject, setShowAddProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');

  const [claudeDate, setClaudeDate] = useState(toYMD(new Date()));
  const [claudeTasks, setClaudeTasks] = useState([]);
  const [claudeLoading, setClaudeLoading] = useState(false);

  useEffect(() => { fetchData(); }, []);
  useEffect(() => { fetchClaudeTasks(claudeDate); }, [claudeDate]);

  const fetchData = async () => {
    try {
      const [tasksRes, projectsRes] = await Promise.all([
        fetch('/api/tasks'), fetch('/api/projects')
      ]);
      setTasks(await tasksRes.json());
      setProjects(await projectsRes.json());
    } catch (err) { console.error(err); }
  };

  const fetchClaudeTasks = async (date) => {
    setClaudeLoading(true);
    try {
      const res = await fetch(`/api/claude/tasks?date=${date}`);
      const data = await res.json();
      setClaudeTasks(Array.isArray(data) ? data : []);
    } catch (_) { setClaudeTasks([]); }
    finally { setClaudeLoading(false); }
  };

  const addTask = async () => {
    if (!newTask.title.trim()) return;
    const payload = { ...newTask };
    if (selectedProject && !payload.project_id) payload.project_id = selectedProject;
    await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    setNewTask({ title: '', status: 'todo', project_id: selectedProject, description: '' });
    setShowAddTask(false);
    fetchData();
  };

  const addSubtask = async (parentId, projectId, title) => {
    await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, status: 'todo', parent_id: parentId, project_id: projectId })
    });
    fetchData();
  };

  const updateTaskStatus = async (id, status) => {
    await fetch(`/api/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    fetchData();
  };

  const deleteTask = async (id) => {
    await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const addProject = async () => {
    if (!newProjectName.trim()) return;
    await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newProjectName.trim() })
    });
    setNewProjectName('');
    setShowAddProject(false);
    fetchData();
  };

  const editProject = async (id, name) => {
    await fetch(`/api/projects/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    fetchData();
  };

  const deleteProject = async (id) => {
    await fetch(`/api/projects/${id}`, { method: 'DELETE' });
    if (selectedProject === id) setSelectedProject(null);
    fetchData();
  };

  const handleDragStart = (e, task) => { e.dataTransfer.setData('taskId', String(task.id)); };
  const handleDragOver = (e) => e.preventDefault();
  const handleDrop = (e, status) => {
    e.preventDefault();
    const id = parseInt(e.dataTransfer.getData('taskId'));
    updateTaskStatus(id, status);
  };

  // Only top-level tasks (no parent)
  const topLevelTasks = tasks.filter(t => !t.parent_id);
  const getSubtasks = (parentId) => tasks.filter(t => t.parent_id === parentId);

  const filteredTasks = selectedProject
    ? topLevelTasks.filter(t => t.project_id === selectedProject)
    : topLevelTasks;

  const getByStatus = (status) => filteredTasks.filter(t => t.status === status);
  const getClaudeByStatus = (status) => claudeTasks.filter(t => claudeStatusMap[t.status] === status);
  const isToday = claudeDate === toYMD(new Date());
  const shiftDate = (d) => {
    const [y, m, day] = claudeDate.split('-').map(Number);
    const date = new Date(y, m - 1, day);
    date.setDate(date.getDate() + d);
    setClaudeDate(toYMD(date));
  };

  return (
    <div className="projects-tab">
      {/* Header */}
      <div className="tab-header">
        <h2>Projects &amp; Tasks</h2>
        <div className="header-actions">
          <button className="btn-secondary" onClick={() => setShowAddProject(!showAddProject)}>
            <Plus size={16} /> New Project
          </button>
          <button className="btn-primary" onClick={() => setShowAddTask(!showAddTask)}>
            <Plus size={16} /> Add Task
          </button>
        </div>
      </div>

      {/* Project pills */}
      <div className="project-pills">
        <button
          className={`project-pill all ${selectedProject === null ? 'selected' : ''}`}
          onClick={() => setSelectedProject(null)}
        >
          All
        </button>
        {projects.map(p => (
          <ProjectPill
            key={p.id}
            project={p}
            selected={selectedProject === p.id}
            onClick={() => setSelectedProject(p.id)}
            onEdit={editProject}
            onDelete={deleteProject}
          />
        ))}
        {showAddProject && (
          <div className="project-pill editing new">
            <input
              autoFocus
              className="input xs"
              placeholder="Project name..."
              value={newProjectName}
              onChange={e => setNewProjectName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') addProject(); if (e.key === 'Escape') setShowAddProject(false); }}
            />
            <button className="btn-icon ok xs" onClick={addProject}><Check size={12} /></button>
            <button className="btn-icon xs" onClick={() => setShowAddProject(false)}><X size={12} /></button>
          </div>
        )}
      </div>

      {/* Add task form */}
      {showAddTask && (
        <div className="glass-card add-task-form">
          <input
            autoFocus
            type="text"
            placeholder="Task title..."
            value={newTask.title}
            onChange={e => setNewTask({ ...newTask, title: e.target.value })}
            className="input"
            onKeyDown={e => { if (e.key === 'Enter') addTask(); }}
          />
          <input
            type="text"
            placeholder="Description (optional)..."
            value={newTask.description}
            onChange={e => setNewTask({ ...newTask, description: e.target.value })}
            className="input"
          />
          <div className="form-row">
            <select
              value={newTask.project_id || ''}
              onChange={e => setNewTask({ ...newTask, project_id: e.target.value ? parseInt(e.target.value) : null })}
              className="select"
            >
              <option value="">No Project</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select
              value={newTask.status}
              onChange={e => setNewTask({ ...newTask, status: e.target.value })}
              className="select"
            >
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="done">Done</option>
            </select>
            <button className="btn-primary" onClick={addTask}>Create</button>
            <button className="btn-icon" onClick={() => setShowAddTask(false)}><X size={16} /></button>
          </div>
        </div>
      )}

      {/* Kanban */}
      <div className="kanban-board">
        {['todo', 'in-progress', 'done'].map(status => (
          <div
            key={status}
            className="kanban-column"
            onDragOver={handleDragOver}
            onDrop={e => handleDrop(e, status)}
          >
            <div className="column-header">
              <div className="column-title">
                <div className="status-indicator" style={{ backgroundColor: statusColors[status] }} />
                <h3>{statusLabels[status]}</h3>
                <span className="count">{getByStatus(status).length}</span>
              </div>
            </div>
            <div className="column-content">
              {getByStatus(status).map(task => (
                <div key={task.id} draggable onDragStart={e => handleDragStart(e, task)}>
                  <TaskCard
                    task={task}
                    subtasks={getSubtasks(task.id)}
                    projects={projects}
                    onStatusChange={updateTaskStatus}
                    onDelete={deleteTask}
                    onAddSubtask={addSubtask}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Claude Code Sessions */}
      <div className="claude-section-separator" />
      <div className="claude-section">
        <div className="claude-section-header">
          <div className="claude-section-title">
            <span className="claude-icon">🤖</span>
            <h2>Claude Code Sessions</h2>
            {isToday && <span className="claude-today-badge">Today</span>}
          </div>
          <div className="claude-date-nav">
            <button className="claude-nav-btn" onClick={() => shiftDate(-1)}><ChevronLeft size={16} /></button>
            <span className="claude-date-label">{formatDisplayDate(claudeDate)}</span>
            <button className="claude-nav-btn" onClick={() => shiftDate(1)} disabled={isToday}><ChevronRight size={16} /></button>
          </div>
        </div>

        <div className="claude-kanban-board">
          {['todo', 'in-progress', 'done'].map(status => {
            const colTasks = getClaudeByStatus(status);
            return (
              <div key={status} className="kanban-column">
                <div className="column-header">
                  <div className="column-title">
                    <div className="status-indicator" style={{ backgroundColor: statusColors[status] }} />
                    <h3>{statusLabels[status]}</h3>
                    <span className="count">{colTasks.length}</span>
                  </div>
                </div>
                <div className="column-content">
                  {claudeLoading ? (
                    <div className="claude-empty">Loading...</div>
                  ) : colTasks.length === 0 ? (
                    <div className="claude-empty">No tasks for this session</div>
                  ) : colTasks.map(task => (
                    <div key={task.id} className="task-card claude-task-card glass-card">
                      <div className="task-header">
                        <h4>{task.subject}</h4>
                      </div>
                      {task.description && <p className="task-description">{task.description}</p>}
                      <div className="claude-source-badge">claude-code</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default ProjectsTab;
