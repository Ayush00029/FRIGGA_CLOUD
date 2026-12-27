import { useState } from 'react';
import {
  STATUSES,
  formatDate,
  getDueState,
  getSubtaskProgress,
  priorityBadgeClass,
  statusBadgeClass,
} from '../utils';

export default function TaskCard({ task, onView, onEdit, onDelete, onQuickStatusChange }) {
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const dueState = getDueState(task.dueDate, task.status);
  const subtaskProgress = getSubtaskProgress(task.subtasks);

  async function handleStatusChange(e) {
    const nextStatus = e.target.value;
    setUpdatingStatus(true);
    try {
      await onQuickStatusChange(task._id, nextStatus);
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <article className={`task-card${task.status === 'Completed' ? ' is-completed' : ''}`}>
      <div className="task-main">
        <button
          type="button"
          className="task-title-btn"
          onClick={() => onView(task._id)}
        >
          {task.title}
        </button>

        {task.description && <p className="task-desc">{task.description}</p>}

        {Array.isArray(task.tags) && task.tags.length > 0 && (
          <div className="tag-list">
            {task.tags.map((tag) => (
              <span key={tag} className="tag-chip">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {subtaskProgress && (
          <div className="subtask-mini">
            <div className="subtask-mini-text">
              Checklist: {subtaskProgress.completed}/{subtaskProgress.total}
            </div>
            <div className="subtask-mini-track">
              <div className="subtask-mini-fill" style={{ width: `${subtaskProgress.pct}%` }} />
            </div>
          </div>
        )}

        <div className="task-meta">
          <span className={statusBadgeClass(task.status)}>{task.status}</span>
          <span className={priorityBadgeClass(task.priority)}>{task.priority} Priority</span>
          {dueState && (
            <span className={`badge badge-due-${dueState.kind}`}>{dueState.label}</span>
          )}
          <span>Created {formatDate(task.createdAt)}</span>
        </div>
      </div>

      <div className="task-actions">
        <select
          className="select inline-status-select"
          value={task.status}
          disabled={updatingStatus}
          onChange={handleStatusChange}
          aria-label={`Change status for ${task.title}`}
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <button className="btn btn-secondary btn-sm" type="button" onClick={() => onEdit(task)}>
          Edit
        </button>
        <button className="btn btn-ghost btn-sm" type="button" onClick={() => onDelete(task)}>
          Delete
        </button>
      </div>
    </article>
  );
}
