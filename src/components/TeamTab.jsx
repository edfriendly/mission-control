import React, { useState, useEffect } from 'react';
import { Users, Activity, Clock, Cpu, Shield } from 'lucide-react';
import './TeamTab.css';

const formatRelativeTime = (iso) => {
  if (!iso) return null;
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
};

const formatShortDate = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

// ─── Clio Card ───────────────────────────────────────────────────────────────

function ClioCard({ member, activity }) {
  const sessions = activity?.recentSessions || [];
  const lastSession = sessions[0];
  const lastActive = activity?.lastActive;

  return (
    <div className="member-card-large glass-card">
      <div className="member-card-top">
        <div className="member-avatar-wrap">
          <span className="member-avatar-lg">{member.avatar}</span>
          <span className="status-dot-lg status-active" title="Active" />
        </div>
        <div className="member-info-main">
          <h3>{member.name}</h3>
          <p className="member-role">{member.role}</p>
          <div className="member-tags">
            <span className="tag tag--purple">Persistent Agent</span>
            <span className="tag tag--green">OpenClaw</span>
          </div>
        </div>
        {lastActive && (
          <div className="last-active">
            <Clock size={13} />
            <span>{formatRelativeTime(lastActive)}</span>
          </div>
        )}
      </div>

      {lastSession && (
        <div className="activity-section">
          <h4 className="activity-label">Last Session</h4>
          <div className="session-item">
            <div className="session-item-header">
              <span className="session-project">{lastSession.project || 'clio'}</span>
              <span className="session-date">{formatShortDate(lastSession.timestamp || lastSession.created_at)}</span>
            </div>
            {lastSession.summary && (
              <p className="session-summary-sm">{lastSession.summary}</p>
            )}
          </div>
        </div>
      )}

      {sessions.length === 0 && (
        <div className="activity-empty">
          <Activity size={16} opacity={0.4} />
          <span>No recent sessions recorded</span>
        </div>
      )}
    </div>
  );
}

// ─── Dev Card ────────────────────────────────────────────────────────────────

function DevCard({ member, activity }) {
  const sessions = activity?.recentSessions || [];
  const tasks = activity?.inProgressTasks || [];
  const lastActive = activity?.lastActive;

  return (
    <div className="member-card-large glass-card member-card-large--dev">
      <div className="member-card-top">
        <div className="member-avatar-wrap">
          <span className="member-avatar-lg">{member.avatar}</span>
          <span className={`status-dot-lg ${sessions.length > 0 ? 'status-active' : 'status-idle'}`} />
        </div>
        <div className="member-info-main">
          <h3>{member.name}</h3>
          <p className="member-role">{member.role}</p>
          <div className="member-tags">
            <span className="tag tag--blue">Claude Code</span>
            <span className="tag tag--gray">claude-sonnet-4-6</span>
          </div>
        </div>
        {lastActive && (
          <div className="last-active">
            <Clock size={13} />
            <span>{formatRelativeTime(lastActive)}</span>
          </div>
        )}
      </div>

      {tasks.length > 0 && (
        <div className="activity-section">
          <h4 className="activity-label">Currently Working On</h4>
          <div className="task-list">
            {tasks.slice(0, 4).map((t, i) => (
              <div key={i} className="task-item">
                <span className="task-status-dot task-status-inprogress" />
                <span className="task-title">{t.subject || t.title}</span>
                {(t.project_name || t.project) && (
                  <span className="task-project">{t.project_name || t.project}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tasks.length === 0 && (
        <div className="activity-section">
          <h4 className="activity-label">Currently Working On</h4>
          <p className="activity-none">No active tasks</p>
        </div>
      )}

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
    </div>
  );
}

// ─── Benji Card ──────────────────────────────────────────────────────────────

function BenjiCard({ member, activity }) {
  return (
    <div className="member-card-large glass-card member-card-large--benji">
      <div className="member-card-top">
        <div className="member-avatar-wrap">
          <span className="member-avatar-lg">{member.avatar}</span>
          <span className="status-dot-lg status-active" />
        </div>
        <div className="member-info-main">
          <h3>{member.name}</h3>
          <p className="member-role">{member.role}</p>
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

// ─── Security Officer Card ───────────────────────────────────────────────────

function SecurityCard({ member }) {
  return (
    <div className="member-card-large glass-card member-card-large--placeholder">
      <div className="placeholder-corner">Planned</div>
      <div className="member-card-top">
        <div className="member-avatar-wrap">
          <span className="member-avatar-lg" style={{ opacity: 0.5 }}>{member.avatar}</span>
          <span className="status-dot-lg status-placeholder" />
        </div>
        <div className="member-info-main">
          <h3 style={{ opacity: 0.6 }}>{member.name}</h3>
          <p className="member-role">{member.role}</p>
          <div className="member-tags">
            <span className="tag tag--gray">Coming Soon</span>
          </div>
        </div>
      </div>
      <div className="activity-section placeholder-section">
        <Shield size={24} opacity={0.25} />
        <p className="activity-none">Security & compliance monitoring — planned for V2</p>
      </div>
    </div>
  );
}

// ─── Main TeamTab ─────────────────────────────────────────────────────────────

function TeamTab() {
  const [team, setTeam] = useState([]);
  const [activity, setActivity] = useState(null);

  useEffect(() => {
    fetch('/api/team').then(r => r.json()).then(setTeam).catch(() => {});
    fetch('/api/team/activity').then(r => r.json()).then(setActivity).catch(() => {});
  }, []);

  const getMember = (name) => team.find(m => m.name.toLowerCase() === name.toLowerCase()) || {};
  const activeCount = team.filter(m => m.status === 'active').length;

  return (
    <div className="team-tab">
      <div className="tab-header">
        <h2>Team</h2>
        <div className="team-stats glass-card">
          <div className="stat">
            <Users size={16} />
            <span>{team.length} Members</span>
          </div>
          <div className="stat">
            <Activity size={16} />
            <span>{activeCount} Active</span>
          </div>
        </div>
      </div>

      <div className="team-activity-grid">
        <ClioCard member={getMember('Clio')} activity={activity?.clio} />
        <DevCard member={getMember('Dev')} activity={activity?.dev} />
        <BenjiCard member={getMember('Benji')} activity={activity?.benji} />
        <SecurityCard member={getMember('Security Officer')} />
      </div>

      <div className="team-hierarchy glass-card">
        <h3>Organizational Structure</h3>
        <div className="hierarchy-diagram">
          <div className="hierarchy-level">
            <div className="hierarchy-node primary">
              <span className="node-avatar">👨‍💻</span>
              <div className="node-info">
                <strong>Benji</strong>
                <span>Human Operator</span>
              </div>
            </div>
          </div>
          <div className="hierarchy-connector"></div>
          <div className="hierarchy-level">
            <div className="hierarchy-node">
              <span className="node-avatar">🦋</span>
              <div className="node-info">
                <strong>Clio</strong>
                <span>AI Assistant</span>
              </div>
            </div>
          </div>
          <div className="hierarchy-connector multi"></div>
          <div className="hierarchy-level agents">
            <div className="hierarchy-node">
              <span className="node-avatar">⚙️</span>
              <div className="node-info">
                <strong>Dev</strong>
                <span>Developer Agent</span>
              </div>
            </div>
            <div className="hierarchy-node placeholder">
              <span className="node-avatar">🛡️</span>
              <div className="node-info">
                <strong>Security Officer</strong>
                <span>Planned</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TeamTab;
