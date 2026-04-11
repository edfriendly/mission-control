import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, Search, FileText, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { CollapsibleSection, DetailDrawer } from './DetailDrawer';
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
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

// ─── File Chip (clickable card) ──────────────────────────────────────────────

function FileChip({ file, subdir, onOpen }) {
  if (!file) return null;
  const subdirParam = subdir ? `?subdir=${encodeURIComponent(subdir)}` : '';
  const item = {
    name: file.name.replace(/\.md$/, ''),
    avatar: '📄',
    fetchUrl: `/api/memory/workspace/${file.name}${subdirParam}`,
    saveUrl: `/api/memory/workspace/${file.name}${subdirParam}`,
    modified: file.modified,
  };
  return (
    <button className="file-chip glass-card" onClick={() => onOpen(item)}>
      <div className="file-chip-icon"><FileText size={15} /></div>
      <div className="file-chip-body">
        <span className="file-chip-name">{file.name.replace(/\.md$/, '')}</span>
        {file.modified && <span className="file-chip-date">{formatModified(file.modified)}</span>}
      </div>
      <span className="file-chip-arrow">→</span>
    </button>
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
  const [drawerItem, setDrawerItem] = useState(null);

  useEffect(() => {
    fetch(`/api/memory/workspace?subdir=${encodeURIComponent(PROJECT_SUBDIR)}`)
      .then(r => r.json())
      .then(files => {
        const sorted = [...files].sort((a, b) => {
          const ai = PROJECT_PRIORITY.indexOf(a.name);
          const bi = PROJECT_PRIORITY.indexOf(b.name);
          if (ai >= 0 && bi >= 0) return ai - bi;
          if (ai >= 0) return -1;
          if (bi >= 0) return 1;
          return a.name.localeCompare(b.name);
        });
        setProjectFiles(sorted.filter(f => PROJECT_PRIORITY.includes(f.name)));
      })
      .catch(() => {});

    fetch(`/api/memory/workspace?subdir=${encodeURIComponent(TEAM_SUBDIR)}`)
      .then(r => r.json())
      .then(setTeamFiles)
      .catch(() => {});
  }, []);

  const fileMap = Object.fromEntries(workspaceFiles.map(f => [f.name, f]));
  const areaFiles = AREA_FILES.map(n => fileMap[n]).filter(Boolean);
  const resourceFiles = [
    ...RESOURCE_CORE.map(n => fileMap[n]).filter(Boolean),
    ...workspaceFiles.filter(f => !AREA_FILES.includes(f.name) && !RESOURCE_CORE.includes(f.name)),
  ];

  const openFile = (item) => setDrawerItem(item);

  return (
    <div className="second-brain">
      {/* Projects */}
      <CollapsibleSection
        icon="📁"
        title="Projects"
        subtitle="Active work and initiatives"
        defaultOpen={true}
        count={projectFiles.length + teamFiles.length}
      >
        <div className="brain-info-row glass-card">
          <Info size={15} />
          <span>Active tasks and kanban are in the <button className="btn-link" onClick={onSwitchToProjects}>Projects tab</button></span>
        </div>
        {projectFiles.length > 0 && (
          <>
            <p className="brain-subsection-label">Setting Up Clio — Core Docs</p>
            <div className="file-chip-grid">
              {projectFiles.map(f => <FileChip key={f.name} file={f} subdir={PROJECT_SUBDIR} onOpen={openFile} />)}
            </div>
          </>
        )}
        {teamFiles.length > 0 && (
          <>
            <p className="brain-subsection-label">Team Docs</p>
            <div className="file-chip-grid">
              {teamFiles.map(f => <FileChip key={f.name} file={f} subdir={TEAM_SUBDIR} onOpen={openFile} />)}
            </div>
          </>
        )}
      </CollapsibleSection>

      {/* Areas */}
      <CollapsibleSection
        icon="🌿"
        title="Areas"
        subtitle="Ongoing responsibilities and identity"
        defaultOpen={true}
        count={areaFiles.length}
      >
        {areaFiles.length > 0 ? (
          <div className="file-chip-grid">
            {areaFiles.map(f => <FileChip key={f.name} file={f} onOpen={openFile} />)}
          </div>
        ) : (
          <p className="brain-empty">No area files found in workspace</p>
        )}
      </CollapsibleSection>

      {/* Resources */}
      <CollapsibleSection
        icon="📚"
        title="Resources"
        subtitle="Reference material and tools"
        defaultOpen={true}
        count={resourceFiles.length}
      >
        {resourceFiles.length > 0 ? (
          <div className="file-chip-grid">
            {resourceFiles.map(f => <FileChip key={f.name} file={f} onOpen={openFile} />)}
          </div>
        ) : (
          <p className="brain-empty">No resource files found in workspace</p>
        )}
      </CollapsibleSection>

      {/* Archives */}
      <CollapsibleSection
        icon="🗂️"
        title="Archives"
        subtitle="Historical records"
        defaultOpen={false}
        count={0}
      >
        <p className="brain-empty">Daily logs are in the Logs tab</p>
      </CollapsibleSection>

      {drawerItem && <DetailDrawer item={drawerItem} onClose={() => setDrawerItem(null)} />}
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
    if (next.has(key)) next.delete(key); else next.add(key);
    setExpandedKeys(next);
  };

  const allEntries = useCallback(() => {
    const clio = dailyLogs.map((log, i) => ({ key: `clio-${i}`, date: log.date, source: 'clio', log }));
    const claude = claudeSessions.map((s, i) => ({ key: `claude-${i}`, date: s.date, source: 'claude-code', session: s }));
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

  return (
    <div className="logs-tab">
      <div className="logs-controls">
        <div className="search-bar glass-card">
          <Search size={18} />
          <input type="text" placeholder="Filter logs..." value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)} className="search-input" />
        </div>
        <div className="logs-actions">
          <div className="source-filter-tabs">
            {['all', 'clio', 'claude-code'].map(tab => (
              <button key={tab} className={`source-tab${sourceFilter === tab ? ' source-tab--active' : ''}`}
                onClick={() => setSourceFilter(tab)}>
                {tab === 'all' ? 'All' : tab === 'clio' ? '🦋 Clio' : '🤖 Claude Code'}
              </button>
            ))}
          </div>
          <div className="expand-actions">
            <button className="btn-secondary btn-sm" onClick={() => setExpandedKeys(new Set(filtered.map(e => e.key)))}>Expand All</button>
            <button className="btn-secondary btn-sm" onClick={() => setExpandedKeys(new Set())}>Collapse All</button>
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
                  {expanded && <div className="log-content"><pre>{entry.log.content}</pre></div>}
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
                      <ul className="key-actions">{s.key_actions.map((a, i) => <li key={i}>{a}</li>)}</ul>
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
    ? results.reduce((acc, r) => { const k = r.source; if (!acc[k]) acc[k] = []; acc[k].push(r); return acc; }, {})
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
        <input type="text" placeholder="Search across all memory — logs, workspace files, sessions..."
          value={query} onChange={e => setQuery(e.target.value)} className="search-input" autoFocus />
        {loading && <span className="search-loading">…</span>}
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
                      {result.matches.map((match, j) => <p key={j} className="search-match">{match.text}</p>)}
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
    fetch('/api/memory/workspace').then(r => r.json()).then(setWorkspaceFiles).catch(() => {});
  }, []);

  const tabs = [
    { id: 'brain', label: '🧠 Second Brain' },
    { id: 'logs', label: '📋 Logs' },
    { id: 'search', label: '🔍 Search' },
  ];

  return (
    <div className="memory-tab">
      <div className="tab-header"><h2>Memory</h2></div>

      <div className="memory-inner-tabs">
        {tabs.map(t => (
          <button key={t.id}
            className={`memory-inner-tab${activeTab === t.id ? ' memory-inner-tab--active' : ''}`}
            onClick={() => setActiveTab(t.id)}>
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
