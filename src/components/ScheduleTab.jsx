import React, { useState, useEffect } from 'react';
import { Clock, Play, Pause, Calendar as CalendarIcon } from 'lucide-react';
import './ScheduleTab.css';

function ScheduleTab() {
  const [cronJobs, setCronJobs] = useState([]);

  useEffect(() => {
    fetchCronJobs();
  }, []);

  const fetchCronJobs = async () => {
    try {
      const res = await fetch('/api/cron');
      setCronJobs(await res.json());
    } catch (err) {
      console.error('Failed to fetch cron jobs:', err);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const parseSchedule = (schedule) => {
    // Basic cron schedule parser for display
    const parts = schedule.split(' ');
    if (parts.length < 5) return schedule;

    const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;

    if (minute === '*' && hour === '*') return 'Every minute';
    if (minute !== '*' && hour === '*') return `Every hour at :${minute}`;
    if (hour !== '*' && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
      return `Daily at ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
    }
    if (dayOfWeek !== '*') {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return `${days[parseInt(dayOfWeek)]} at ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
    }

    return schedule;
  };

  return (
    <div className="schedule-tab">
      <div className="tab-header">
        <h2>Scheduled Tasks</h2>
        <div className="schedule-stats glass-card">
          <div className="stat">
            <Clock size={18} />
            <span>{cronJobs.filter(j => j.enabled).length} Active</span>
          </div>
          <div className="stat">
            <Pause size={18} />
            <span>{cronJobs.filter(j => !j.enabled).length} Paused</span>
          </div>
        </div>
      </div>

      <div className="schedule-info glass-card">
        <div className="info-icon">⏰</div>
        <div>
          <h4>Cron Job Visibility</h4>
          <p>
            View and monitor your scheduled OpenClaw tasks. Heartbeats, periodic checks, and
            automated workflows are managed here. (Management UI coming soon.)
          </p>
        </div>
      </div>

      {cronJobs.length === 0 ? (
        <div className="empty-state glass-card">
          <Clock size={48} opacity={0.3} />
          <p>No scheduled jobs configured</p>
          <p className="empty-detail">
            Cron jobs for heartbeats, periodic checks, and automation will appear here
          </p>
        </div>
      ) : (
        <div className="jobs-grid">
          {cronJobs.map((job) => (
            <div key={job.id} className="job-card glass-card">
              <div className="job-header">
                <div className="job-title">
                  <CalendarIcon size={20} />
                  <h4>{job.name}</h4>
                </div>
                <div className={`job-status ${job.enabled ? 'active' : 'paused'}`}>
                  {job.enabled ? (
                    <>
                      <Play size={14} />
                      <span>Active</span>
                    </>
                  ) : (
                    <>
                      <Pause size={14} />
                      <span>Paused</span>
                    </>
                  )}
                </div>
              </div>

              <div className="job-schedule">
                <div className="schedule-row">
                  <span className="schedule-label">Schedule:</span>
                  <span className="schedule-value">{parseSchedule(job.schedule)}</span>
                </div>
                <div className="schedule-cron">{job.schedule}</div>
              </div>

              <div className="job-command">
                <code>{job.command}</code>
              </div>

              <div className="job-times">
                <div className="time-item">
                  <span className="time-label">Last Run:</span>
                  <span className="time-value">{formatDate(job.last_run)}</span>
                </div>
                <div className="time-item">
                  <span className="time-label">Next Run:</span>
                  <span className="time-value">{formatDate(job.next_run)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="schedule-guide glass-card">
        <h4>About Heartbeats vs Cron</h4>
        <div className="guide-content">
          <div className="guide-section">
            <h5>Heartbeats</h5>
            <p>
              Lightweight periodic polls during active sessions. Good for batching multiple checks
              together (email + calendar + notifications). Timing can drift slightly (~30 min).
            </p>
          </div>
          <div className="guide-section">
            <h5>Cron Jobs</h5>
            <p>
              Precise scheduled tasks with exact timing ("9:00 AM sharp every Monday"). Runs in
              isolation with its own session. Better for one-shot reminders and time-critical work.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ScheduleTab;
