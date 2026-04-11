import React, { useState, useEffect } from 'react';
import { X, Edit2, Save } from 'lucide-react';
import './DetailDrawer.css';

// ── Markdown renderer ─────────────────────────────────────────────────────────

function inline(text) {
  const parts = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let last = 0, m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1]) parts.push(<strong key={m.index}>{m[1]}</strong>);
    else parts.push(<em key={m.index}>{m[2]}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.length ? parts : text;
}

export function renderMarkdown(text) {
  if (!text) return null;
  const els = [];
  let listBuf = [];
  let listKey = 0;

  const flush = () => {
    if (listBuf.length) {
      els.push(
        <ul key={`ul${listKey++}`} className="md-list">
          {listBuf.map((s, i) => <li key={i}>{inline(s)}</li>)}
        </ul>
      );
      listBuf = [];
    }
  };

  text.split('\n').forEach((line, i) => {
    if (/^# /.test(line))      { flush(); els.push(<h1 key={i} className="md-h1">{inline(line.slice(2))}</h1>); }
    else if (/^## /.test(line)) { flush(); els.push(<h2 key={i} className="md-h2">{inline(line.slice(3))}</h2>); }
    else if (/^### /.test(line)){ flush(); els.push(<h3 key={i} className="md-h3">{inline(line.slice(4))}</h3>); }
    else if (/^- /.test(line))  { listBuf.push(line.slice(2)); }
    else if (line.trim() === '') { flush(); }
    else { flush(); els.push(<p key={i} className="md-p">{inline(line)}</p>); }
  });
  flush();
  return els;
}

// ── Collapsible Section ───────────────────────────────────────────────────────

export function CollapsibleSection({ icon, title, subtitle, defaultOpen = true, count, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`collapsible-section${open ? ' collapsible-section--open' : ''}`}>
      <button className="collapsible-header" onClick={() => setOpen(v => !v)}>
        <div className="collapsible-header-left">
          {icon && <span className="collapsible-icon">{icon}</span>}
          <div className="collapsible-titles">
            <span className="collapsible-title">{title}</span>
            {subtitle && <span className="collapsible-subtitle">{subtitle}</span>}
          </div>
        </div>
        <div className="collapsible-header-right">
          {count !== undefined && <span className="collapsible-count">{count}</span>}
          <span className="collapsible-chevron">{open ? '↑' : '↓'}</span>
        </div>
      </button>
      {open && <div className="collapsible-body">{children}</div>}
    </div>
  );
}

// ── Detail Drawer ─────────────────────────────────────────────────────────────
// item shape:
//   { name, avatar?, purpose?, content? }         — content already loaded (agents)
//   { name, avatar?, fetchUrl, saveUrl? }          — file, content loaded on open

export function DetailDrawer({ item, onClose }) {
  const [content, setContent] = useState(item?.content ?? null);
  const [loading, setLoading] = useState(!item?.content && !!item?.fetchUrl);
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Load content when item changes
  useEffect(() => {
    if (!item) return;
    setEditing(false);
    setError(null);
    if (item.content != null) {
      setContent(item.content);
      setLoading(false);
    } else if (item.fetchUrl) {
      setLoading(true);
      setContent(null);
      fetch(item.fetchUrl)
        .then(r => r.json())
        .then(d => { setContent(d.content || ''); setLoading(false); })
        .catch(() => { setContent(''); setLoading(false); });
    }
  }, [item?.name, item?.fetchUrl]);

  // Escape key closes drawer (unless editing)
  useEffect(() => {
    const handler = e => { if (e.key === 'Escape' && !editing) onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose, editing]);

  if (!item) return null;

  const startEdit = () => { setEditValue(content || ''); setEditing(true); setError(null); };
  const cancelEdit = () => { setEditing(false); setError(null); };

  const saveEdit = async () => {
    if (!item.saveUrl) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(item.saveUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editValue }),
      });
      if (!res.ok) throw new Error('failed');
      setContent(editValue);
      setEditing(false);
    } catch {
      setError('Save failed. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="drawer-overlay" onClick={() => { if (!editing) onClose(); }} />
      <div className="drawer" role="dialog" aria-modal="true">
        <div className="drawer-header">
          <div className="drawer-title">
            {item.avatar && <span className="drawer-avatar">{item.avatar}</span>}
            <div className="drawer-title-text">
              <h2 className="drawer-name">{item.name}</h2>
              {item.purpose && <p className="drawer-purpose">{item.purpose}</p>}
            </div>
          </div>
          <div className="drawer-header-actions">
            {item.saveUrl && !editing && (
              <button className="drawer-btn" onClick={startEdit} title="Edit">
                <Edit2 size={15} />
              </button>
            )}
            <button className="drawer-btn drawer-btn--close" onClick={onClose} title="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="drawer-body">
          {loading && <p className="drawer-loading">Loading…</p>}

          {!loading && editing && (
            <div className="drawer-editor">
              <textarea
                className="drawer-textarea"
                value={editValue}
                onChange={e => setEditValue(e.target.value)}
                autoFocus
              />
              {error && <p className="drawer-error">{error}</p>}
              <div className="drawer-editor-actions">
                <button className="btn-primary btn-sm" onClick={saveEdit} disabled={saving}>
                  <Save size={13} /> {saving ? 'Saving…' : 'Save'}
                </button>
                <button className="btn-secondary btn-sm" onClick={cancelEdit} disabled={saving}>
                  <X size={13} /> Cancel
                </button>
              </div>
            </div>
          )}

          {!loading && !editing && (
            <div className="drawer-content">
              {renderMarkdown(content)}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
