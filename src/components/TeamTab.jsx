import React, { useState, useEffect } from 'react';
import { Users, Activity, Clock } from 'lucide-react';
import './TeamTab.css';

function TeamTab() {
  const [team, setTeam] = useState([]);

  useEffect(() => {
    fetchTeam();
  }, []);

  const fetchTeam = async () => {
    try {
      const res = await fetch('/api/team');
      setTeam(await res.json());
    } catch (err) {
      console.error('Failed to fetch team:', err);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return '#10b981';
      case 'placeholder': return '#6b7280';
      case 'offline': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'active': return 'Active';
      case 'placeholder': return 'Planned';
      case 'offline': return 'Offline';
      default: return status;
    }
  };

  return (
    <div className="team-tab">
      <div className="tab-header">
        <h2>Team</h2>
        <div className="team-stats glass-card">
          <div className="stat">
            <Users size={18} />
            <span>{team.length} Members</span>
          </div>
          <div className="stat">
            <Activity size={18} />
            <span>{team.filter(m => m.status === 'active').length} Active</span>
          </div>
        </div>
      </div>

      <div className="org-chart">
        <div className="org-section">
          <h3 className="section-title">Core Team</h3>
          <div className="team-grid">
            {team.filter(m => ['Human Operator', 'AI Assistant'].includes(m.role)).map(member => (
              <div key={member.id} className="member-card glass-card">
                <div className="member-avatar">{member.avatar}</div>
                <div className="member-info">
                  <h4>{member.name}</h4>
                  <p className="member-role">{member.role}</p>
                  <div className="member-status">
                    <div
                      className="status-dot"
                      style={{ backgroundColor: getStatusColor(member.status) }}
                    />
                    <span>{getStatusLabel(member.status)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="org-section">
          <h3 className="section-title">Agents & Services</h3>
          <div className="team-grid">
            {team.filter(m => !['Human Operator', 'AI Assistant'].includes(m.role)).map(member => (
              <div key={member.id} className="member-card glass-card">
                <div className="member-avatar">{member.avatar}</div>
                <div className="member-info">
                  <h4>{member.name}</h4>
                  <p className="member-role">{member.role}</p>
                  <div className="member-status">
                    <div
                      className="status-dot"
                      style={{ backgroundColor: getStatusColor(member.status) }}
                    />
                    <span>{getStatusLabel(member.status)}</span>
                  </div>
                </div>
                {member.status === 'placeholder' && (
                  <div className="placeholder-badge">Coming Soon</div>
                )}
              </div>
            ))}
          </div>
        </div>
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
