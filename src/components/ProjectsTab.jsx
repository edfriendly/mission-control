import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2 } from 'lucide-react';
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

function ProjectsTab() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [newTask, setNewTask] = useState({ title: '', status: 'todo', project_id: null });
  const [showAddTask, setShowAddTask] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [tasksRes, projectsRes] = await Promise.all([
        fetch('/api/tasks'),
        fetch('/api/projects')
      ]);
      setTasks(await tasksRes.json());
      setProjects(await projectsRes.json());
    } catch (err) {
      console.error('Failed to fetch data:', err);
    }
  };

  const addTask = async () => {
    if (!newTask.title.trim()) return;
    
    try {
      await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTask)
      });
      setNewTask({ title: '', status: 'todo', project_id: null });
      setShowAddTask(false);
      fetchData();
    } catch (err) {
      console.error('Failed to add task:', err);
    }
  };

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      fetchData();
    } catch (err) {
      console.error('Failed to update task:', err);
    }
  };

  const deleteTask = async (taskId) => {
    try {
      await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
      fetchData();
    } catch (err) {
      console.error('Failed to delete task:', err);
    }
  };

  const getTasksByStatus = (status) => {
    return tasks.filter(t => t.status === status);
  };

  const handleDragStart = (e, task) => {
    e.dataTransfer.setData('taskId', task.id);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e, status) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    updateTaskStatus(parseInt(taskId), status);
  };

  return (
    <div className="projects-tab">
      <div className="tab-header">
        <h2>Projects & Tasks</h2>
        <button className="btn-primary" onClick={() => setShowAddTask(!showAddTask)}>
          <Plus size={18} />
          Add Task
        </button>
      </div>

      {showAddTask && (
        <div className="glass-card add-task-form">
          <input
            type="text"
            placeholder="Task title..."
            value={newTask.title}
            onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
            className="input"
          />
          <div className="form-row">
            <select
              value={newTask.project_id || ''}
              onChange={(e) => setNewTask({ ...newTask, project_id: e.target.value ? parseInt(e.target.value) : null })}
              className="select"
            >
              <option value="">No Project</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <select
              value={newTask.status}
              onChange={(e) => setNewTask({ ...newTask, status: e.target.value })}
              className="select"
            >
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="done">Done</option>
            </select>
            <button className="btn-primary" onClick={addTask}>Create</button>
          </div>
        </div>
      )}

      <div className="kanban-board">
        {['todo', 'in-progress', 'done'].map(status => (
          <div
            key={status}
            className="kanban-column"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, status)}
          >
            <div className="column-header">
              <div className="column-title">
                <div
                  className="status-indicator"
                  style={{ backgroundColor: statusColors[status] }}
                />
                <h3>{statusLabels[status]}</h3>
                <span className="count">{getTasksByStatus(status).length}</span>
              </div>
            </div>
            <div className="column-content">
              {getTasksByStatus(status).map(task => (
                <div
                  key={task.id}
                  className="task-card glass-card"
                  draggable
                  onDragStart={(e) => handleDragStart(e, task)}
                >
                  <div className="task-header">
                    <h4>{task.title}</h4>
                    <button
                      className="btn-icon"
                      onClick={() => deleteTask(task.id)}
                      title="Delete task"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  {task.description && (
                    <p className="task-description">{task.description}</p>
                  )}
                  {task.project_name && (
                    <div className="task-project">{task.project_name}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ProjectsTab;
