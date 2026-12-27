import { useState } from 'react';
import {
  STATUSES,
  formatDate,
  getDueState,
  getSubtaskProgress,
  priorityBadgeClass,
} from '../utils';

const COLUMN_META = {
  Pending: {
    dotClass: 'column-dot-pending',
    emptyText: 'No pending tasks',
  },
  'In Progress': {
    dotClass: 'column-dot-progress',
    emptyText: 'Nothing in progress',
  },
  Completed: {
    dotClass: 'column-dot-completed',
    emptyText: 'No completed tasks yet',
  },
};

export default function KanbanBoard({
  tasks,
  onView,
  onEdit,
  onDelete,
  onMoveStatus,
  onQuickCreate,
}) {
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);
  const [movingTaskId, setMovingTaskId] = useState(null);

  const grouped = {
    Pending: [],
    'In Progress': [],
    Completed: [],
  };

  for (const task of tasks) {
    if (grouped[task.status]) {
      grouped[task.status].push(task);
    }
  }

  async function handleMove(task, targetStatus) {
    if (task.status === targetStatus || movingTaskId === task._id) return;
    setMovingTaskId(task._id);
    try {
      await onMoveStatus(task._id, targetStatus);
    } finally {
      setMovingTaskId(null);
    }
  }

  function handleDragStart(e, task) {
    setDraggedTaskId(task._id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', task._id);
  }

  function handleDragEnd() {
    setDraggedTaskId(null);
    setDragOverColumn(null);
  }

  function handleDragOver(e, columnStatus) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== columnStatus) {
      setDragOverColumn(columnStatus);
    }
  }

  function handleDragLeave(e, columnStatus) {
    if (!e.currentTarget.contains(e.relatedTarget) && dragOverColumn === columnStatus) {
      setDragOverColumn(null);
    }
  }

  async function handleDrop(e, targetStatus) {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    setDragOverColumn(null);
    setDraggedTaskId(null);

    if (!taskId) return;
    const task = tasks.find((item) => item._id === taskId);
    if (!task || task.status === targetStatus) return;

    await handleMove(task, targetStatus);
  }

  return (
    <section className="kanban-board" aria-label="Kanban task board">
      {STATUSES.map((status, colIndex) => {
        const columnTasks = grouped[status];
        const meta = COLUMN_META[status];
        const isOver = dragOverColumn === status;

        return (
          <div
            key={status}
            className={`kanban-column${isOver ? ' is-drag-over' : ''}`}
            onDragOver={(e) => handleDragOver(e, status)}
            onDragLeave={(e) => handleDragLeave(e, status)}
            onDrop={(e) => handleDrop(e, status)}
          >
            <div className="kanban-column-header">
              <div className="kanban-column-title">
                <span className={`column-dot ${meta.dotClass}`} aria-hidden="true" />
                <h2>{status}</h2>
                <span className="column-count">{columnTasks.length}</span>
              </div>

              <button
                type="button"
                className="column-add-btn"
                title={`Add ${status} task`}
                aria-label={`Add task in ${status}`}
                onClick={() => onQuickCreate(status)}
              >
                +
              </button>
            </div>

            <div className="kanban-column-body">
              {columnTasks.length === 0 ? (
                <div className="kanban-empty">{meta.emptyText}</div>
              ) : (
                columnTasks.map((task) => {
                  const isDragging = draggedTaskId === task._id;
                  const isMoving = movingTaskId === task._id;
                  const prevStatus = colIndex > 0 ? STATUSES[colIndex - 1] : null;
                  const nextStatus = colIndex < STATUSES.length - 1 ? STATUSES[colIndex + 1] : null;
                  const dueState = getDueState(task.dueDate, task.status);
                  const subtaskProgress = getSubtaskProgress(task.subtasks);

                  return (
                    <article
                      key={task._id}
                      draggable={!isMoving}
                      onDragStart={(e) => handleDragStart(e, task)}
                      onDragEnd={handleDragEnd}
                      className={`kanban-card${task.status === 'Completed' ? ' is-completed' : ''}${isDragging ? ' is-dragging' : ''}`}
                    >
                      <div className="kanban-card-top">
                        <span className={priorityBadgeClass(task.priority)}>
                          {task.priority}
                        </span>
                        <span className="kanban-date">{formatDate(task.createdAt)}</span>
                      </div>

                      <button
                        type="button"
                        className="kanban-card-title"
                        onClick={() => onView(task._id)}
                      >
                        {task.title}
                      </button>

                      {task.description && (
                        <p className="kanban-card-desc">{task.description}</p>
                      )}

                      {dueState && (
                        <div>
                          <span className={`badge badge-due-${dueState.kind}`}>{dueState.label}</span>
                        </div>
                      )}

                      {Array.isArray(task.tags) && task.tags.length > 0 && (
                        <div className="tag-list">
                          {task.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="tag-chip">
                              #{tag}
                            </span>
                          ))}
                          {task.tags.length > 3 && (
                            <span className="tag-chip">+{task.tags.length - 3}</span>
                          )}
                        </div>
                      )}

                      {subtaskProgress && (
                        <div className="subtask-mini">
                          <div className="subtask-mini-text">
                            {subtaskProgress.completed}/{subtaskProgress.total} subtasks
                          </div>
                          <div className="subtask-mini-track">
                            <div className="subtask-mini-fill" style={{ width: `${subtaskProgress.pct}%` }} />
                          </div>
                        </div>
                      )}

                      <div className="kanban-card-footer">
                        <div className="kanban-move-btns">
                          {prevStatus && (
                            <button
                              type="button"
                              className="move-chip"
                              disabled={isMoving}
                              title={`Move to ${prevStatus}`}
                              onClick={() => handleMove(task, prevStatus)}
                            >
                              ← {prevStatus}
                            </button>
                          )}
                          {nextStatus && (
                            <button
                              type="button"
                              className="move-chip move-chip-forward"
                              disabled={isMoving}
                              title={`Move to ${nextStatus}`}
                              onClick={() => handleMove(task, nextStatus)}
                            >
                              {nextStatus} →
                            </button>
                          )}
                        </div>

                        <div className="kanban-card-actions">
                          <button
                            type="button"
                            className="mini-action-btn"
                            onClick={() => onEdit(task)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="mini-action-btn mini-action-danger"
                            onClick={() => onDelete(task)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
