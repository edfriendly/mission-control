import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, Search, FileText, ChevronDown, ChevronUp, Edit2, Save, X, Info } from 'lucide-react';
import './MemoryTab.css';

// ─── Helpers ────────────────────────────────────────────────────────────────

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
};

const formatModified = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

// ─── File Card (Second Brain) ────────────────────────────────────────────────

function FileCard({ file, subdir, onSwitchToProjects }) {
  const [content, setContent] = useState(null);
  const [preview, setPreview] = useState('');
  const [modified, setModified] = useState(file?.modified || null);
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const subdirParam = subdir ? `?subdir=${encodeURIComponent(subdir)}` : '';

  useEffect(() => {
    if (file?.name) {
      fetch(`/api/memory/workspace/${file.name}${subdirParam}`)
        .then(r => r.json())
        .then(data => {
          setContent(data.content || '');
          setModified(data.modified || file.modified);
          const lines = (data.content || '').split('\n').filter(l => l.trim()).slice(0, 2);
          setPreview(lines.join(' · '));
        })
        .catch(() => {});
    }
  }, [file?.name, subdirParam]);

  const startEdit = () => {
    setEditValue(content || '');
    setEditing(true);
    setError(null);
  };

  const cancelEdit = () => {
    setEditing(false);
    setError(null);
  };

  const saveEdit = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/memory/workspace/${file.name}${subdirParam}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editValue })
      });
      if (!res.ok) throw new Error('Save failed');
      setContent(editValue);
      const lines = editValue.split('\n').filter(l => l.trim()).slice(0, 2);
      setPreview(lines.join(' · '));
      setModified(new Date().toISOString());
      setEditing(false);
    } catch (e) {
      setError('Save failed');
    } finally {
      setSaving(false);
    }
  };

  // Info card variant (no file)
  if (!file && onSwitchToProjects) {
    return (
      <div className="file-card glass-card file-card--info">
        <div className="file-card-icon"><Info size={20} /></div>
        <div className="file-card-body">
          <p>Active projects and tasks are tracked in the <strong>Projects tab</strong>.</p>
          <button className="btn-link" onClick={onSwitchToProjects}>Switch to Projects tab →</button>
        </div>
      </div>
    );
  }

  if (!file) {
    return (
      <div className="file-card glass-card file-card--info">
        <div className="file-card-icon"><Info size={20} /></div>
        <div className="file-card-body"><p>Daily logs are in the <strong>Logs</strong> tab.</p></div>
      </div>
    );
  }

  return (
    <div className={`file-card glass-card${editing ? ' file-card--editing' : ''}`}>
      <div className="file-card-header">
        <div className="file-card-title">
          <FileText size={16} />
          <span className="file-name">{file.name.replace(/\.md$/, '')}</span>
        </div>
        <div className="file-card-meta">
          {modified && <span className="file-modified">{formatModified(modified)}</span>}
          {!editing && (
            <button className="btn-icon" onClick={startEdit} title="Edit">
              <Edit2 size={14} />
            </button>
          )}
        </div>
      </div>

      {editing ? (
        <div className="file-card-editor">
          <textarea
            className="file-editor-textarea"
            value={editValue}
            onChange={e => setEditValue(e.target.value)}
            rows={16}
          />
          {error && <p className="file-editor-error">{error}</p>}
          <div className="file-editor-actions">
            <button className="btn-primary btn-sm" onClick={saveEdit} disabled={saving}>
              <Save size={14} /> {saving ? 'Saving...' : 'Save'}
            </button>
            <button className="btn-secondary btn-sm" onClick={cancelEdit} disabled={saving}>
              <X size={14} /> Cancel
            </button>
          </div>
        </div>
      ) : (
        <p className="file-preview">{preview || <span className="file-preview--empty">No content</span>}</p>
      )}
    </div>
  );
}

// ─── Second Brain Tab ────────────────────────────────────────────────────────

const AREA_FILES = ['SOUL.md', 'IDENTITY.md', 'USER.md', 'MEMORY.md'];
const RESOURCE_CORE = ['AGENTS.md', 'TOOLS.md', 'HEARTBEAT.md'];
const PROJECT_SUBDIR = 'mission-control/docs/projects/setting-up-clio';
const TEAM_SUBDIR = 'mission-control/docs/projects/setting-up-clio/team';
const PROJECT_PRIORITY = ['SOUL.md', 'IDENTITY.md', 'BUSINESS.md', 'VOICE.md', 'USER.md', 'TEAM.md'];

function SecondBrainTab({ workspaceFiles, onSwitchToProjects }) {
  const [projectFiles, setProjectFiles] = useState([]);
  const [teamFiles, setTeamFiles] = useState([]);

  useEffect(() => {
    fetch(`/api/memory/workspace?subdir=${encodeURIComponent(PROJECT_SUBDIR)}`)
      .then(r => r.json())
      .then(files => {
        // Sort by priority order, then alphabetically for the rest
        const sorted = [...files].sort((a, b) => {
          const ai = PROJECT_PRIORITY.indexOf(a.name);
          const bi = PROJECT_PRIORITY.indexOf(b.name);
          if (ai >= 0 && bi >= 0) return ai - bi;
          if (ai >= 0) return -1;
          if (bi >= 0) return 1;
          return a.name.localeCompare(b.name);
        });
        // Only show the top-level files (exclude team/ subdir files by checking for subdirs)
        setProjectFiles(sorted.filter(f => PROJECT_PRIORITY.includes(f.name)));
      })
      .catch(() => {});

    fetch(`/api/memory/workspace?subdir=${encodeURIComponent(TEAM_SUBDIR)}`)
      .then(r => r.json())
      .then(setTeamFiles)
      .catch(() => {});
  }, []);

  const fileMap = Object.fromEntries(workspaceFiles.map(f => [f.name, f]));
  const areaFiles = AREA_FILES.map(n => fileMap[n] || { name: n, missing: true });
  const resourceFiles = [
    ...RESOURCE_CORE.map(n => fileMap[n] || { name: n, missing: true }),
    ...workspaceFiles.filter(f => !AREA_FILES.includes(f.name) && !RESOURCE_CORE.includes(f.name))
  ];

  return (
    <div className="second-brain">
      <div className="brain-section">
        <div className="brain-section-header">
          <span className="brain-section-icon">📁</span>
          <div>
            <h3>Projects</h3>
            <p>Active work and initiatives</p>
          </div>
        </div>
        <FileCard file={null} onSwitchToProjects={onSwitchToProjects} />
        {projectFiles.length > 0 && (
          <>
            <p className="brain-subsection-label">Setting Up Clio — Core Docs</p>
            <div className="file-grid">
              {projectFiles.map(f => (
                <FileCard key={f.name} file={f} subdir={PROJECT_SUBDIR} />
              ))}
            </div>
          </>
        )}
        {teamFiles.length > 0 && (
          <>
            <p className="brain-subsection-label">Team Docs</p>
            <div className="file-grid">
              {teamFiles.map(f => (
                <FileCard key={f.name} file={f} subdir={TEAM_SUBDIR} />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="brain-section">
        <div className="brain-section-header">
          <span className="brain-section-icon">🌿</span>
          <div>
            <h3>Areas</h3>
            <p>Ongoing responsibilities and identity</p>
          </div>
        </div>
        <div className="file-grid">
          {areaFiles.map(f => <FileCard key={f.name} file={f.missing ? null : f} />)}
        </div>
      </div>

      <div className="brain-section">
        <div className="brain-section-header">
          <span className="brain-section-icon">📚</span>
          <div>
            <h3>Resources</h3>
            <p>Reference material and tools</p>
          </div>
        </div>
        <div className="file-grid">
          {resourceFiles.map(f => <FileCard key={f.name} file={f.missing ? null : f} />)}
        </div>
      </div>

      <div className="brain-section">
        <div className="brain-section-header">
          <span className="brain-section-icon">🗂️</span>
          <div>
            <h3>Archives</h3>
            <p>Historical records</p>
          </div>
        </div>
        <FileCard file={null} />
      </div>
    </div>
  );
}

// ─── Logs Tab ────────────────────────────────────────────────────────────────

function LogsTab() {
  const [dailyLogs, setDailyLogs] = useState([]);
  const [claudeSessions, setClaudeSessions] = useState([]);
  const [expandedKeys, setExpandedKeys] = useState(new Set(['0']));
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');

  useEffect(() => {
    fetch('/api/memory/daily').then(r => r.json()).then(setDailyLogs).catch(() => {});
    fetch('/api/claude/sessions').then(r => r.json()).then(setClaudeSessions).catch(() => {});
  }, []);

  const toggleEntry = (key) => {
    const next = new Set(expandedKeys);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setExpandedKeys(next);
  };

  const allEntries = useCallback(() => {
    const clio = dailyLogs.map((log, i) => ({ key: `clio-${i}`, date: log.date, source: 'clio', log }));
    const claude = claudeSessions.map((session, i) => ({ key: `claude-${i}`, date: session.date, source: 'claude-code', session }));
    return [...clio, ...claude].sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [dailyLogs, claudeSessions])();

  const filtered = allEntries.filter(e => {
    if (sourceFilter !== 'all' && e.source !== sourceFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    if (e.source === 'clio') return e.log.date.includes(q) || e.log.content.toLowerCase().includes(q);
    const s = e.session;
    return (s.date || '').includes(q) || (s.project || '').toLowerCase().includes(q) || (s.summary || '').toLowerCase().includes(q);
  });

  const expandAll = () => setExpandedKeys(new Set(filtered.map(e => e.key)));
  const collapseAll = () => setExpandedKeys(new Set());

  return (
    <div className="logs-tab">
      <div className="logs-controls">
        <div className="search-bar glass-card">
          <Search size={18} />
          <input
            type="text"
            placeholder="Filter logs..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="logs-actions">
          <div className="source-filter-tabs">
            {['all', 'clio', 'claude-code'].map(tab => (
              <button
                key={tab}
                className={`source-tab${sourceFilter === tab ? ' source-tab--active' : ''}`}
                onClick={() => setSourceFilter(tab)}
              >
                {tab === 'all' ? 'All' : tab === 'clio' ? '🦋 Clio' : '🤖 Claude Code'}
              </button>
            ))}
          </div>
          <div className="expand-actions">
            <button className="btn-secondary btn-sm" onClick={expandAll}>Expand All</button>
            <button className="btn-secondary btn-sm" onClick={collapseAll}>Collapse All</button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state glass-card">
          <FileText size={48} opacity={0.3} />
          <p>No logs found</p>
          <p className="empty-detail">{searchQuery ? 'Try a different query' : 'Logs appear here as you work'}</p>
        </div>
      ) : (
        <div className="daily-logs">
          {filtered.map(entry => {
            const expanded = expandedKeys.has(entry.key);
            if (entry.source === 'clio') {
              return (
                <div key={entry.key} className="log-entry glass-card">
                  <div className="log-header" onClick={() => toggleEntry(entry.key)}>
                    <div className="log-date">
                      <Calendar size={18} />
                      <span className="date-primary">{formatDate(entry.log.date)}</span>
                      <span className="date-secondary">{entry.log.date}</span>
                      <span className="source-badge source-badge--clio">🦋 Clio</span>
                    </div>
                    <button className="expand-btn">{expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}</button>
                  </div>
                  {expanded && (
                    <div className="log-content"><pre>{entry.log.content}</pre></div>
                  )}
                </div>
              );
            }
            const s = entry.session;
            return (
              <div key={entry.key} className="log-entry glass-card log-entry--claude">
                <div className="log-header" onClick={() => toggleEntry(entry.key)}>
                  <div className="log-date">
                    <Calendar size={18} />
                    <span className="date-primary">{formatDate(s.date)}</span>
                    <span className="date-secondary">{s.date}</span>
                    {s.project && <span className="project-label">{s.project}</span>}
                    <span className="source-badge source-badge--claude">🤖 Claude Code</span>
                  </div>
                  <button className="expand-btn">{expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}</button>
                </div>
                {expanded && (
                  <div className="log-content">
                    {s.summary && <p className="session-summary">{s.summary}</p>}
                    {s.key_actions?.length > 0 && (
                      <ul className="key-actions">
                        {s.key_actions.map((a, i) => <li key={i}>{a}</li>)}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Search Tab ──────────────────────────────────────────────────────────────

function SearchTab() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim().length > 1) {
        setLoading(true);
        fetch(`/api/memory/search?query=${encodeURIComponent(query.trim())}`)
          .then(r => r.json())
          .then(data => setResults(data.results || []))
          .catch(() => setResults([]))
          .finally(() => setLoading(false));
      } else {
        setResults(null);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  const grouped = results
    ? results.reduce((acc, r) => {
        const key = r.source;
        if (!acc[key]) acc[key] = [];
        acc[key].push(r);
        return acc;
      }, {})
    : {};

  const sourceLabel = (s) => {
    if (s === 'workspace') return '📄 Workspace Files';
    if (s === 'claude-code') return '🤖 Claude Code Sessions';
    return '🦋 Clio Daily Logs';
  };

  return (
    <div className="search-tab">
      <div className="search-bar glass-card search-bar--large">
        <Search size={20} />
        <input
          type="text"
          placeholder="Search across all memory — logs, workspace files, sessions..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          className="search-input"
          autoFocus
        />
        {loading && <span className="search-loading">...</span>}
      </div>

      {results === null && (
        <div className="search-hint glass-card">
          <Search size={32} opacity={0.3} />
          <p>Type at least 2 characters to search</p>
          <p className="empty-detail">Searches daily logs, workspace files, and Claude sessions</p>
        </div>
      )}

      {results !== null && results.length === 0 && (
        <div className="empty-state glass-card">
          <FileText size={48} opacity={0.3} />
          <p>No results for "{query}"</p>
          <p className="empty-detail">Try a different search term</p>
        </div>
      )}

      {results !== null && results.length > 0 && (
        <div className="search-results">
          {Object.entries(grouped).map(([source, items]) => (
            <div key={source} className="search-group">
              <h3 className="search-group-title">{sourceLabel(source)}</h3>
              <div className="daily-logs">
                {items.map((result, i) => (
                  <div key={i} className="log-entry glass-card">
                    <div className="log-header">
                      <div className="log-date">
                        <Calendar size={18} />
                        <span className="date-primary">{formatDate(result.date)}</span>
                        <span className="date-secondary">{result.date}</span>
                        {result.filename && <span className="project-label">{result.filename}</span>}
                        <span className={`source-badge source-badge--${result.source === 'claude-code' ? 'claude' : result.source === 'workspace' ? 'workspace' : 'clio'}`}>
                          {sourceLabel(result.source).split(' ').slice(1).join(' ')}
                        </span>
                      </div>
                    </div>
                    <div className="log-content">
                      {result.matches.map((match, j) => (
                        <p key={j} className="search-match">{match.text}</p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main MemoryTab ──────────────────────────────────────────────────────────

function MemoryTab({ onSwitchToProjects }) {
  const [activeTab, setActiveTab] = useState('brain');
  const [workspaceFiles, setWorkspaceFiles] = useState([]);

  useEffect(() => {
    fetch('/api/memory/workspace')
      .then(r => r.json())
      .then(setWorkspaceFiles)
      .catch(() => {});
  }, []);

  const tabs = [
    { id: 'brain', label: '🧠 Second Brain' },
    { id: 'logs', label: '📋 Logs' },
    { id: 'search', label: '🔍 Search' },
  ];

  return (
    <div className="memory-tab">
      <div className="tab-header">
        <h2>Memory</h2>
      </div>

      <div className="memory-inner-tabs">
        {tabs.map(t => (
          <button
            key={t.id}
            className={`memory-inner-tab${activeTab === t.id ? ' memory-inner-tab--active' : ''}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="memory-tab-content">
        {activeTab === 'brain' && (
          <SecondBrainTab workspaceFiles={workspaceFiles} onSwitchToProjects={onSwitchToProjects} />
        )}
        {activeTab === 'logs' && <LogsTab />}
        {activeTab === 'search' && <SearchTab />}
      </div>
    </div>
  );
}

export default MemoryTab;
