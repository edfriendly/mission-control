import React, { useState, useEffect } from 'react';
import { Users, Activity, Clock, Cpu } from 'lucide-react';
import { CollapsibleSection, DetailDrawer } from './DetailDrawer';
import './TeamTab.css';

const formatRelativeTime = (iso) => {
  if (!iso) return null;
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const formatShortDate = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const COLOR_TAGS = {
  purple: 'tag--purple', blue: 'tag--blue', green: 'tag--green',
  orange: 'tag--orange', gold: 'tag--gold', teal: 'tag--teal',
  indigo: 'tag--indigo', gray: 'tag--gray',
};

// ─── Clio Card ───────────────────────────────────────────────────────────────

function ClioCard({ agent, activity, onOpen }) {
  const sessions = activity?.recentSessions || [];
  const lastActive = activity?.lastActive;
  const lastSession = sessions[0];

  return (
    <div className="member-card-large glass-card card--clickable" onClick={() => onOpen(agent)}>
      <div className="member-card-top">
        <div className="member-avatar-wrap">
          <span className="member-avatar-lg">{agent.avatar}</span>
          <span className="status-dot-lg status-active" />
        </div>
        <div className="member-info-main">
          <h3>{agent.name}</h3>
          <p className="member-role">{agent.purpose}</p>
          <div className="member-tags">
            <span className="tag tag--purple">Persistent Agent</span>
            <span className="tag tag--green">OpenClaw</span>
          </div>
        </div>
        {lastActive && (
          <div className="last-active"><Clock size={13} /><span>{formatRelativeTime(lastActive)}</span></div>
        )}
      </div>
      {lastSession ? (
        <div className="activity-section">
          <h4 className="activity-label">Last Session</h4>
          <div className="session-item">
            <div className="session-item-header">
              <span className="session-project">{lastSession.project || 'clio'}</span>
              <span className="session-date">{formatShortDate(lastSession.timestamp || lastSession.created_at)}</span>
            </div>
            {lastSession.summary && <p className="session-summary-sm">{lastSession.summary}</p>}
          </div>
        </div>
      ) : (
        <div className="activity-empty">
          <Activity size={16} opacity={0.4} /><span>No recent sessions recorded</span>
        </div>
      )}
      <span className="card-open-hint">Click to view full profile →</span>
    </div>
  );
}

// ─── Dev Card ────────────────────────────────────────────────────────────────

function DevCard({ agent, activity, onOpen }) {
  const sessions = activity?.recentSessions || [];
  const tasks = activity?.inProgressTasks || [];
  const lastActive = activity?.lastActive;

  return (
    <div className="member-card-large glass-card member-card-large--dev card--clickable" onClick={() => onOpen(agent)}>
      <div className="member-card-top">
        <div className="member-avatar-wrap">
          <span className="member-avatar-lg">{agent.avatar}</span>
          <span className={`status-dot-lg ${sessions.length > 0 ? 'status-active' : 'status-idle'}`} />
        </div>
        <div className="member-info-main">
          <h3>{agent.name}</h3>
          <p className="member-role">{agent.purpose}</p>
          <div className="member-tags">
            <span className="tag tag--blue">Claude Code</span>
            <span className="tag tag--gray">claude-sonnet-4-6</span>
          </div>
        </div>
        {lastActive && (
          <div className="last-active"><Clock size={13} /><span>{formatRelativeTime(lastActive)}</span></div>
        )}
      </div>
      <div className="activity-section">
        <h4 className="activity-label">Currently Working On</h4>
        {tasks.length > 0 ? (
          <div className="task-list">
            {tasks.slice(0, 3).map((t, i) => (
              <div key={i} className="task-item">
                <span className="task-status-dot task-status-inprogress" />
                <span className="task-title">{t.subject || t.title}</span>
                {(t.project_name || t.project) && <span className="task-project">{t.project_name || t.project}</span>}
              </div>
            ))}
          </div>
        ) : (
          <p className="activity-none">No active tasks</p>
        )}
      </div>
      {sessions.length > 0 && (
        <div className="activity-section">
          <h4 className="activity-label">Recent Sessions</h4>
          <div className="session-feed">
            {sessions.slice(0, 3).map((s, i) => (
              <div key={i} className="session-feed-item">
                <Cpu size={13} className="session-feed-icon" />
                <div className="session-feed-body">
                  <span className="session-feed-project">{s.project || 'unknown'}</span>
                  <span className="session-feed-date">{formatShortDate(s.timestamp || s.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <span className="card-open-hint">Click to view full profile →</span>
    </div>
  );
}

// ─── Benji Card ──────────────────────────────────────────────────────────────

function BenjiCard({ agent }) {
  return (
    <div className="member-card-large glass-card member-card-large--benji">
      <div className="member-card-top">
        <div className="member-avatar-wrap">
          <span className="member-avatar-lg">{agent.avatar}</span>
          <span className="status-dot-lg status-active" />
        </div>
        <div className="member-info-main">
          <h3>{agent.name}</h3>
          <p className="member-role">{agent.purpose}</p>
          <div className="member-tags">
            <span className="tag tag--gold">Human</span>
            <span className="tag tag--purple">Mission Lead</span>
          </div>
        </div>
      </div>
      <div className="activity-section">
        <h4 className="activity-label">Status</h4>
        <p className="activity-none">Activity tracking not yet implemented</p>
      </div>
    </div>
  );
}

// ─── Generic Agent Card ───────────────────────────────────────────────────────

function AgentCard({ agent, onOpen }) {
  const tagClass = COLOR_TAGS[agent.color] || 'tag--gray';
  return (
    <button className="member-card glass-card card--clickable agent-card-btn" onClick={() => onOpen(agent)}>
      <div className="member-card-top">
        <div className="member-avatar-wrap">
          <span className="member-avatar">{agent.avatar}</span>
          <span className="status-dot status-active" />
        </div>
        <div className="member-info-main">
          <h3>{agent.name}</h3>
          <p className="member-role">{agent.purpose}</p>
          <div className="member-tags">
            <span className={`tag ${tagClass}`}>{agent.id.charAt(0).toUpperCase() + agent.id.slice(1)}</span>
          </div>
        </div>
      </div>
      <span className="card-open-hint">View full profile →</span>
    </button>
  );
}

// ─── Main TeamTab ─────────────────────────────────────────────────────────────

const CARD_ORDER = ['benji', 'clio', 'dev', 'brief', 'pace', 'cash', 'charger', 'yoda'];

function TeamTab() {
  const [agents, setAgents] = useState([]);
  const [activity, setActivity] = useState(null);
  const [drawerAgent, setDrawerAgent] = useState(null);

  useEffect(() => {
    fetch('/api/team/agents').then(r => r.json()).then(setAgents).catch(() => {});
    fetch('/api/team/activity').then(r => r.json()).then(setActivity).catch(() => {});
  }, []);

  const agentMap = Object.fromEntries(agents.map(a => [a.id, a]));
  const specialists = CARD_ORDER
    .filter(id => agentMap[id] && !['benji', 'clio', 'dev'].includes(id))
    .map(id => agentMap[id]);
  const extras = agents.filter(a => !CARD_ORDER.includes(a.id));

  const openDrawer = (agent) => {
    if (agent.content) setDrawerAgent(agent);
  };

  return (
    <div className="team-tab">
      <div className="tab-header">
        <h2>Team</h2>
        <div className="team-stats glass-card">
          <div className="stat"><Users size={16} /><span>{agents.length} Members</span></div>
          <div className="stat"><Activity size={16} /><span>{agents.filter(a => a.status === 'active').length} Active</span></div>
        </div>
      </div>

      {/* Core team */}
      <CollapsibleSection icon="👑" title="Leadership" subtitle="Principal + chief of staff + dev" defaultOpen={true} count={3}>
        <div className="team-activity-grid">
          {agentMap['benji'] && <BenjiCard agent={agentMap['benji']} />}
          {agentMap['clio'] && <ClioCard agent={agentMap['clio']} activity={activity?.clio} onOpen={openDrawer} />}
          {agentMap['dev'] && <DevCard agent={agentMap['dev']} activity={activity?.dev} onOpen={openDrawer} />}
        </div>
      </CollapsibleSection>

      {/* Specialist agents */}
      {(specialists.length > 0 || extras.length > 0) && (
        <CollapsibleSection icon="⚡" title="Specialists" subtitle="Domain agents" defaultOpen={true} count={specialists.length + extras.length}>
          <div className="team-agents-grid">
            {[...specialists, ...extras].map(a => (
              <AgentCard key={a.id} agent={a} onOpen={openDrawer} />
            ))}
          </div>
        </CollapsibleSection>
      )}

      {/* Org chart */}
      <CollapsibleSection icon="🗂️" title="Org Chart" subtitle="Reporting structure" defaultOpen={false}>
        <div className="hierarchy-diagram">
          <div className="hierarchy-level">
            <div className="hierarchy-node primary">
              <span className="node-avatar">👨‍💻</span>
              <div className="node-info"><strong>Benji</strong><span>Human Operator</span></div>
            </div>
          </div>
          <div className="hierarchy-connector"></div>
          <div className="hierarchy-level">
            <div className="hierarchy-node">
              <span className="node-avatar">🦋</span>
              <div className="node-info"><strong>Clio</strong><span>Chief of Staff</span></div>
            </div>
          </div>
          <div className="hierarchy-connector multi"></div>
          <div className="hierarchy-level agents">
            {CARD_ORDER.filter(id => agentMap[id] && !['benji', 'clio'].includes(id)).map(id => {
              const a = agentMap[id];
              return (
                <div key={id} className="hierarchy-node">
                  <span className="node-avatar">{a.avatar}</span>
                  <div className="node-info"><strong>{a.name}</strong><span>{id.charAt(0).toUpperCase() + id.slice(1)}</span></div>
                </div>
              );
            })}
          </div>
        </div>
      </CollapsibleSection>

      {/* Detail drawer */}
      {drawerAgent && (
        <DetailDrawer item={drawerAgent} onClose={() => setDrawerAgent(null)} />
      )}
    </div>
  );
}

export default TeamTab;
