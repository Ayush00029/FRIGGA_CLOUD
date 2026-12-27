import {
  formatDate,
  getDueState,
  getSubtaskProgress,
  priorityBadgeClass,
  statusBadgeClass,
} from '../utils';

export default function TaskDetailModal({
  task,
  onClose,
  onEdit,
  onDelete,
  onToggleSubtask,
}) {
  if (!task) return null;

  const dueState = getDueState(task.dueDate, task.status);
  const subtaskProgress = getSubtaskProgress(task.subtasks);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detailTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <h2 id="detailTitle">{task.title}</h2>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close modal">
            &times;
          </button>
        </div>

        <div className="detail-body">
          <div className="detail-badges">
            <span className={statusBadgeClass(task.status)}>{task.status}</span>
            <span className={priorityBadgeClass(task.priority)}>{task.priority} Priority</span>
            {dueState && (
              <span className={`badge badge-due-${dueState.kind}`}>{dueState.label}</span>
            )}
          </div>

          <p className="detail-description">
            {task.description || 'No description provided.'}
          </p>

          {Array.isArray(task.tags) && task.tags.length > 0 && (
            <div className="tag-list detail-tags">
              {task.tags.map((tag) => (
                <span key={tag} className="tag-chip">
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {Array.isArray(task.subtasks) && task.subtasks.length > 0 && (
            <div className="detail-subtasks">
              <div className="detail-subtasks-header">
                <strong>Checklist</strong>
                <span>
                  {subtaskProgress.completed}/{subtaskProgress.total} ({subtaskProgress.pct}%)
                </span>
              </div>
              <ul className="subtask-editor-list">
                {task.subtasks.map((item, idx) => (
                  <li key={item._id || `${item.title}-${idx}`} className="subtask-editor-item">
                    <label className="subtask-check-label">
                      <input
                        type="checkbox"
                        checked={Boolean(item.completed)}
                        onChange={() => onToggleSubtask(task, idx)}
                      />
                      <span className={item.completed ? 'subtask-done-text' : ''}>{item.title}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <dl className="detail-meta">
            <div>
              <dt>Task ID</dt>
              <dd>{task._id}</dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>{formatDate(task.createdAt)}</dd>
            </div>
            <div>
              <dt>Updated</dt>
              <dd>{formatDate(task.updatedAt)}</dd>
            </div>
          </dl>
        </div>

        <div className="modal-footer">
          <button className="btn btn-danger" type="button" onClick={() => onDelete(task)}>
            Delete
          </button>
          <button className="btn btn-primary" type="button" onClick={() => onEdit(task)}>
            Edit Task
          </button>
        </div>
      </div>
    </div>
  );
}
