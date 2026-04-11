import React, { useState, useEffect } from 'react';
import { TrendingUp, DollarSign, Zap, Activity } from 'lucide-react';
import './UsageTab.css';

function UsageTab() {
  const [usage, setUsage] = useState({ logs: [], summary: {} });
  const [rescanning, setRescanning] = useState(false);
  const [rescanResult, setRescanResult] = useState(null);

  useEffect(() => {
    fetchUsage();
  }, []);

  const fetchUsage = async () => {
    try {
      const res = await fetch('/api/usage');
      setUsage(await res.json());
    } catch (err) {
      console.error('Failed to fetch usage:', err);
    }
  };

  const rescan = async () => {
    setRescanning(true);
    setRescanResult(null);
    try {
      const res = await fetch('/api/usage/rescan', { method: 'POST' });
      const result = await res.json();
      setRescanResult(result);
      await fetchUsage();
    } catch {
      setRescanResult({ error: true });
    } finally {
      setRescanning(false);
    }
  };

  const formatNumber = (num) => {
    if (!num) return '0';
    return new Intl.NumberFormat().format(num);
  };

  const formatCost = (cost) => {
    if (!cost) return '$0.00';
    return `$${cost.toFixed(4)}`;
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const summary = usage.summary || {};

  return (
    <div className="usage-tab">
      <div className="tab-header">
        <h2>Usage & Costs</h2>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {rescanResult && !rescanResult.error && (
            <span style={{ fontSize: '12px', color: 'rgba(52,211,153,0.8)' }}>
              ✓ Updated {rescanResult.updated} sessions
            </span>
          )}
          <button
            onClick={rescan}
            disabled={rescanning}
            style={{
              background: 'rgba(139,92,246,0.2)', border: '1px solid rgba(139,92,246,0.4)',
              borderRadius: '8px', color: 'rgba(167,139,250,0.9)', fontSize: '13px',
              fontWeight: 500, padding: '7px 14px', cursor: rescanning ? 'default' : 'pointer'
            }}
          >
            {rescanning ? 'Scanning…' : '↻ Rescan Sessions'}
          </button>
          <div className="period-badge glass-card">Last 30 Days</div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card glass-card">
          <div className="stat-icon" style={{ background: 'rgba(139, 92, 246, 0.2)' }}>
            <Zap size={24} color="#a78bfa" />
          </div>
          <div className="stat-content">
            <div className="stat-label">Total Tokens</div>
            <div className="stat-value">
              {formatNumber((summary.total_input_tokens || 0) + (summary.total_output_tokens || 0))}
            </div>
            <div className="stat-detail">
              {formatNumber(summary.total_input_tokens || 0)} in · {formatNumber(summary.total_output_tokens || 0)} out
            </div>
          </div>
        </div>

        <div className="stat-card glass-card">
          <div className="stat-icon" style={{ background: 'rgba(16, 185, 129, 0.2)' }}>
            <DollarSign size={24} color="#34d399" />
          </div>
          <div className="stat-content">
            <div className="stat-label">Total Cost</div>
            <div className="stat-value">{formatCost(summary.total_cost)}</div>
            <div className="stat-detail">30-day period</div>
          </div>
        </div>

        <div className="stat-card glass-card">
          <div className="stat-icon" style={{ background: 'rgba(245, 158, 11, 0.2)' }}>
            <Activity size={24} color="#fbbf24" />
          </div>
          <div className="stat-content">
            <div className="stat-label">API Calls</div>
            <div className="stat-value">{formatNumber(summary.total_calls || 0)}</div>
            <div className="stat-detail">Across all models</div>
          </div>
        </div>

        <div className="stat-card glass-card">
          <div className="stat-icon" style={{ background: 'rgba(59, 130, 246, 0.2)' }}>
            <TrendingUp size={24} color="#60a5fa" />
          </div>
          <div className="stat-content">
            <div className="stat-label">Avg Cost/Call</div>
            <div className="stat-value">
              {summary.total_calls > 0
                ? formatCost((summary.total_cost || 0) / summary.total_calls)
                : '$0.00'}
            </div>
            <div className="stat-detail">Efficiency metric</div>
          </div>
        </div>
      </div>

      <div className="usage-log glass-card">
        <h3>Recent Activity</h3>
        {usage.logs.length === 0 ? (
          <div className="empty-state">
            <Activity size={48} opacity={0.3} />
            <p>No usage data available yet</p>
            <p className="empty-detail">Token usage will appear here as you interact with OpenClaw</p>
          </div>
        ) : (
          <div className="log-table">
            <div className="log-header">
              <div className="log-col">Time</div>
              <div className="log-col">Model</div>
              <div className="log-col">Tokens In</div>
              <div className="log-col">Tokens Out</div>
              <div className="log-col">Cost</div>
              <div className="log-col">Task</div>
            </div>
            <div className="log-body">
              {usage.logs.map((log) => (
                <div key={log.id} className="log-row">
                  <div className="log-col">{formatDate(log.timestamp)}</div>
                  <div className="log-col">
                    <span className="model-badge">{log.model}</span>
                  </div>
                  <div className="log-col">{formatNumber(log.tokens_input)}</div>
                  <div className="log-col">{formatNumber(log.tokens_output)}</div>
                  <div className="log-col cost">{formatCost(log.cost_usd)}</div>
                  <div className="log-col task">{log.task_description || '—'}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default UsageTab;
