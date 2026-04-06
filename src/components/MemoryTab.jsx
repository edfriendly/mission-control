import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, Search, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import './MemoryTab.css';

function MemoryTab() {
  const [dailyLogs, setDailyLogs] = useState([]);
  const [claudeSessions, setClaudeSessions] = useState([]);
  const [expandedKeys, setExpandedKeys] = useState(new Set(['0']));
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [sourceFilter, setSourceFilter] = useState('all');
  const [searchLoading, setSearchLoading] = useState(false);

  useEffect(() => {
    fetchDailyLogs();
    fetchClaudeSessions();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim().length > 1) {
        fetchSearchResults(searchQuery.trim());
      } else {
        setSearchResults(null);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchDailyLogs = async () => {
    try {
      const res = await fetch('/api/memory/daily');
      setDailyLogs(await res.json());
    } catch (err) {
      console.error('Failed to fetch daily logs:', err);
    }
  };

  const fetchClaudeSessions = async () => {
    try {
      const res = await fetch('/api/claude/sessions');
      setClaudeSessions(await res.json());
    } catch (err) {
      console.error('Failed to fetch Claude sessions:', err);
    }
  };

  const fetchSearchResults = async (query) => {
    setSearchLoading(true);
    try {
      const res = await fetch(`/api/memory/search?query=${encodeURIComponent(query)}`);
      const data = await res.json();
      setSearchResults(data.results || []);
    } catch (err) {
      console.error('Search failed, falling back to client-side:', err);
      setSearchResults(null);
    } finally {
      setSearchLoading(false);
    }
  };

  const toggleEntry = (key) => {
    const next = new Set(expandedKeys);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    setExpandedKeys(next);
  };

  // Build unified entry list
  const buildEntries = useCallback(() => {
    const clioEntries = dailyLogs.map((log, i) => ({
      key: `clio-${i}`,
      date: log.date,
      source: 'clio',
      log,
    }));
    const claudeEntries = claudeSessions.map((session, i) => ({
      key: `claude-${i}`,
      date: session.date,
      source: 'claude-code',
      session,
    }));
    return [...clioEntries, ...claudeEntries].sort(
      (a, b) => new Date(b.date) - new Date(a.date)
    );
  }, [dailyLogs, claudeSessions]);

  const allEntries = buildEntries();

  const filteredEntries = allEntries.filter((entry) => {
    if (sourceFilter !== 'all' && entry.source !== sourceFilter) return false;
    if (!searchQuery.trim() || searchResults !== null) return true;
    // client-side fallback
    const q = searchQuery.toLowerCase();
    if (entry.source === 'clio') {
      return entry.log.date.toLowerCase().includes(q) || entry.log.content.toLowerCase().includes(q);
    }
    const s = entry.session;
    return (
      s.date.toLowerCase().includes(q) ||
      (s.project || '').toLowerCase().includes(q) ||
      (s.summary || '').toLowerCase().includes(q) ||
      (s.key_actions || []).some((a) => a.toLowerCase().includes(q))
    );
  });

  const expandAll = () => {
    const keys = filteredEntries.map((e) => e.key);
    setExpandedKeys(new Set(keys));
  };

  const collapseAll = () => setExpandedKeys(new Set());

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const renderClioEntry = (entry) => {
    const { key, log } = entry;
    const expanded = expandedKeys.has(key);
    return (
      <div key={key} className="log-entry glass-card">
        <div className="log-header" onClick={() => toggleEntry(key)}>
          <div className="log-date">
            <Calendar size={18} />
            <span className="date-primary">{formatDate(log.date)}</span>
            <span className="date-secondary">{log.date}</span>
            <span className="source-badge source-badge--clio">🦋 Clio</span>
          </div>
          <button className="expand-btn">
            {expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
        </div>
        {expanded && (
          <div className="log-content">
            <pre>{log.content}</pre>
          </div>
        )}
      </div>
    );
  };

  const renderClaudeEntry = (entry) => {
    const { key, session } = entry;
    const expanded = expandedKeys.has(key);
    return (
      <div key={key} className="log-entry glass-card log-entry--claude">
        <div className="log-header" onClick={() => toggleEntry(key)}>
          <div className="log-date">
            <Calendar size={18} />
            <span className="date-primary">{formatDate(session.date)}</span>
            <span className="date-secondary">{session.date}</span>
            {session.project && (
              <span className="project-label">{session.project}</span>
            )}
            <span className="source-badge source-badge--claude">🤖 Claude Code</span>
          </div>
          <button className="expand-btn">
            {expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
        </div>
        {expanded && (
          <div className="log-content">
            {session.summary && (
              <p className="session-summary">{session.summary}</p>
            )}
            {session.key_actions && session.key_actions.length > 0 && (
              <ul className="key-actions">
                {session.key_actions.map((action, i) => (
                  <li key={i}>{action}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderSearchResults = () => {
    if (!searchResults || searchResults.length === 0) {
      return (
        <div className="empty-state glass-card">
          <FileText size={48} opacity={0.3} />
          <p>No results found</p>
          <p className="empty-detail">Try a different search query</p>
        </div>
      );
    }
    return (
      <div className="daily-logs">
        {searchResults.map((result, i) => (
          <div key={i} className="log-entry glass-card">
            <div className="log-header">
              <div className="log-date">
                <Calendar size={18} />
                <span className="date-primary">{formatDate(result.date)}</span>
                <span className="date-secondary">{result.date}</span>
                <span className={`source-badge source-badge--${result.source === 'claude-code' ? 'claude' : 'clio'}`}>
                  {result.source === 'claude-code' ? '🤖 Claude Code' : '🦋 Clio'}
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
    );
  };

  const showSearchResults = searchResults !== null && searchQuery.trim().length > 1;

  return (
    <div className="memory-tab">
      <div className="tab-header">
        <h2>Memory</h2>
        <div className="header-actions">
          <button className="btn-secondary" onClick={expandAll}>Expand All</button>
          <button className="btn-secondary" onClick={collapseAll}>Collapse All</button>
        </div>
      </div>

      <div className="search-bar glass-card">
        <Search size={18} />
        <input
          type="text"
          placeholder="Search all memory logs..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
        {searchLoading && <span className="search-loading">...</span>}
      </div>

      <div className="source-filter-tabs">
        {['all', 'clio', 'claude-code'].map((tab) => (
          <button
            key={tab}
            className={`source-tab ${sourceFilter === tab ? 'source-tab--active' : ''}`}
            onClick={() => setSourceFilter(tab)}
          >
            {tab === 'all' && 'All'}
            {tab === 'clio' && '🦋 Clio'}
            {tab === 'claude-code' && '🤖 Claude Code'}
          </button>
        ))}
      </div>

      <div className="memory-info glass-card">
        <div className="info-icon">📝</div>
        <div>
          <h4>Unified Memory View</h4>
          <p>
            Daily logs from Clio and Claude Code sessions, sorted by date. Search queries
            are resolved server-side across both sources for full recall.
          </p>
        </div>
      </div>

      {showSearchResults ? (
        renderSearchResults()
      ) : filteredEntries.length === 0 ? (
        <div className="empty-state glass-card">
          <FileText size={48} opacity={0.3} />
          <p>No logs found</p>
          <p className="empty-detail">
            {searchQuery ? 'Try a different search query' : 'Logs will appear here as you work'}
          </p>
        </div>
      ) : (
        <div className="daily-logs">
          {filteredEntries.map((entry) =>
            entry.source === 'clio'
              ? renderClioEntry(entry)
              : renderClaudeEntry(entry)
          )}
        </div>
      )}

      <div className="memory-footer glass-card">
        <h4>Reference Documents</h4>
        <p>
          Long-term memory (MEMORY.md) and reference docs are loaded only when needed via{' '}
          <code>memory_search()</code>. This approach balances recall with token efficiency.
        </p>
        <div className="doc-links">
          <a href="#" className="doc-link"><FileText size={16} />MEMORY.md</a>
          <a href="#" className="doc-link"><FileText size={16} />AGENTS.md</a>
          <a href="#" className="doc-link"><FileText size={16} />TOOLS.md</a>
        </div>
      </div>
    </div>
  );
}

export default MemoryTab;
