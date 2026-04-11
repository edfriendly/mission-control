import React, { useState, useEffect } from 'react';
import {
  Kanban, Users, BarChart3, BookOpen,
  Calendar, MessageSquare, Activity,
  Wifi, WifiOff, Clock
} from 'lucide-react';
import ProjectsTab from './components/ProjectsTab';
import TeamTab from './components/TeamTab';
import UsageTab from './components/UsageTab';
import MemoryTab from './components/MemoryTab';
import ScheduleTab from './components/ScheduleTab';
import ChatTab from './components/ChatTab';
import './App.css';

const tabs = [
  { id: 'projects', label: 'Projects', icon: Kanban, component: ProjectsTab, live: true },
  { id: 'team', label: 'Team', icon: Users, component: TeamTab, live: true },
  { id: 'usage', label: 'Usage', icon: BarChart3, component: UsageTab, live: true },
  { id: 'memory', label: 'Memory', icon: BookOpen, component: MemoryTab, live: true },
  { id: 'schedule', label: 'Schedule', icon: Calendar, component: ScheduleTab, live: true },
  { id: 'chat', label: 'Chat', icon: MessageSquare, component: ChatTab, live: true },
];

function formatRelativeTime(isoString) {
  if (!isoString) return null;
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function StatusBar() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    const check = () => fetch('/api/health').then(r => r.json()).then(setHealth).catch(() => {});
    check();
    const t = setInterval(check, 30000);
    return () => clearInterval(t);
  }, []);

  if (!health) return null;

  const gatewayOk = health.gateway === 'ok';
  const heartbeatTime = formatRelativeTime(health.lastHeartbeat);

  return (
    <div className="status-bar">
      <div className="status-bar-content">
        <div className={`status-item ${gatewayOk ? 'ok' : 'err'}`}>
          {gatewayOk ? <Wifi size={13} /> : <WifiOff size={13} />}
          <span>OpenClaw {gatewayOk ? 'Connected' : 'Offline'}</span>
        </div>
        <div className="status-divider" />
        <div className="status-item ok">
          <span className="status-dot-sm" />
          <span>Clio Active</span>
        </div>
        {heartbeatTime && (
          <>
            <div className="status-divider" />
            <div className="status-item muted">
              <Clock size={13} />
              <span>Heartbeat {heartbeatTime}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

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

      <StatusBar />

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
                {tab.live && <span className="live-dot" title="Live data" />}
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
