import React, { useState, useEffect } from 'react';
import { Calendar, Search, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import './MemoryTab.css';

function MemoryTab() {
  const [dailyLogs, setDailyLogs] = useState([]);
  const [expandedDays, setExpandedDays] = useState(new Set([0])); // Expand today by default
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchDailyLogs();
  }, []);

  const fetchDailyLogs = async () => {
    try {
      const res = await fetch('/api/memory/daily');
      setDailyLogs(await res.json());
    } catch (err) {
      console.error('Failed to fetch daily logs:', err);
    }
  };

  const toggleDay = (index) => {
    const newExpanded = new Set(expandedDays);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedDays(newExpanded);
  };

  const expandAll = () => {
    setExpandedDays(new Set(dailyLogs.map((_, i) => i)));
  };

  const collapseAll = () => {
    setExpandedDays(new Set());
  };

  const filteredLogs = dailyLogs.filter(log => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      log.date.toLowerCase().includes(query) ||
      log.content.toLowerCase().includes(query)
    );
  });

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    }
  };

  return (
    <div className="memory-tab">
      <div className="tab-header">
        <h2>Memory</h2>
        <div className="header-actions">
          <button className="btn-secondary" onClick={expandAll}>
            Expand All
          </button>
          <button className="btn-secondary" onClick={collapseAll}>
            Collapse All
          </button>
        </div>
      </div>

      <div className="search-bar glass-card">
        <Search size={18} />
        <input
          type="text"
          placeholder="Search daily logs..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
      </div>

      <div className="memory-info glass-card">
        <div className="info-icon">📝</div>
        <div>
          <h4>Lightweight Memory Model</h4>
          <p>
            Daily logs are the canonical source of truth. Historical memory is loaded on-demand
            via search. This keeps context small and costs low.
          </p>
        </div>
      </div>

      {filteredLogs.length === 0 ? (
        <div className="empty-state glass-card">
          <FileText size={48} opacity={0.3} />
          <p>No daily logs found</p>
          <p className="empty-detail">
            {searchQuery ? 'Try a different search query' : 'Daily logs will appear here as you work with Clio'}
          </p>
        </div>
      ) : (
        <div className="daily-logs">
          {filteredLogs.map((log, index) => (
            <div key={log.date} className="log-entry glass-card">
              <div className="log-header" onClick={() => toggleDay(index)}>
                <div className="log-date">
                  <Calendar size={18} />
                  <span className="date-primary">{formatDate(log.date)}</span>
                  <span className="date-secondary">{log.date}</span>
                </div>
                <button className="expand-btn">
                  {expandedDays.has(index) ? (
                    <ChevronUp size={20} />
                  ) : (
                    <ChevronDown size={20} />
                  )}
                </button>
              </div>
              {expandedDays.has(index) && (
                <div className="log-content">
                  <pre>{log.content}</pre>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="memory-footer glass-card">
        <h4>Reference Documents</h4>
        <p>
          Long-term memory (MEMORY.md) and reference docs are loaded only when needed via{' '}
          <code>memory_search()</code>. This approach balances recall with token efficiency.
        </p>
        <div className="doc-links">
          <a href="#" className="doc-link">
            <FileText size={16} />
            MEMORY.md
          </a>
          <a href="#" className="doc-link">
            <FileText size={16} />
            AGENTS.md
          </a>
          <a href="#" className="doc-link">
            <FileText size={16} />
            TOOLS.md
          </a>
        </div>
      </div>
    </div>
  );
}

export default MemoryTab;
