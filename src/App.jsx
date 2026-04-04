import React, { useState } from 'react';
import { 
  Kanban, Users, BarChart3, BookOpen, 
  Calendar, MessageSquare, Activity 
} from 'lucide-react';
import ProjectsTab from './components/ProjectsTab';
import TeamTab from './components/TeamTab';
import UsageTab from './components/UsageTab';
import MemoryTab from './components/MemoryTab';
import ScheduleTab from './components/ScheduleTab';
import ChatTab from './components/ChatTab';
import './App.css';

const tabs = [
  { id: 'projects', label: 'Projects', icon: Kanban, component: ProjectsTab },
  { id: 'team', label: 'Team', icon: Users, component: TeamTab },
  { id: 'usage', label: 'Usage', icon: BarChart3, component: UsageTab },
  { id: 'memory', label: 'Memory', icon: BookOpen, component: MemoryTab },
  { id: 'schedule', label: 'Schedule', icon: Calendar, component: ScheduleTab },
  { id: 'chat', label: 'Chat', icon: MessageSquare, component: ChatTab },
];

function App() {
  const [activeTab, setActiveTab] = useState('projects');
  const ActiveComponent = tabs.find(t => t.id === activeTab)?.component;

  return (
    <div className="app">
      <header className="header glass">
        <div className="header-content">
          <div className="logo">
            <Activity size={28} strokeWidth={2.5} />
            <h1>Mission Control</h1>
          </div>
          <div className="status-badge glass-card">
            <span className="status-dot"></span>
            OpenClaw Active
          </div>
        </div>
      </header>

      <nav className="nav glass-dark">
        <div className="nav-content">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={20} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <main className="main">
        <div className="main-content">
          {ActiveComponent && <ActiveComponent />}
        </div>
      </main>
    </div>
  );
}

export default App;
