export const STATUSES = ['Pending', 'In Progress', 'Completed'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const SUGGESTED_TAGS = ['Frontend', 'Backend', 'API', 'Database', 'DevOps', 'Testing', 'Bug', 'Docs'];

export function formatDate(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function toDateInputValue(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDueState(dueDate, status) {
  if (!dueDate) return null;
  const parsed = new Date(dueDate);
  if (Number.isNaN(parsed.getTime())) return null;

  const dueDay = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (status === 'Completed') {
    return { kind: 'done', label: `Due ${formatShortDate(dueDate)}` };
  }
  if (dueDay < today) {
    return { kind: 'overdue', label: `Overdue · ${formatShortDate(dueDate)}` };
  }
  if (dueDay.getTime() === today.getTime()) {
    return { kind: 'today', label: 'Due Today' };
  }
  return { kind: 'upcoming', label: `Due ${formatShortDate(dueDate)}` };
}

export function getSubtaskProgress(subtasks) {
  if (!Array.isArray(subtasks) || subtasks.length === 0) return null;
  const completed = subtasks.filter((item) => item.completed).length;
  const total = subtasks.length;
  const pct = Math.round((completed / total) * 100);
  return { completed, total, pct };
}

export function statusBadgeClass(status) {
  if (status === 'Completed') return 'badge badge-status-completed';
  if (status === 'In Progress') return 'badge badge-status-progress';
  return 'badge badge-status-pending';
}

export function priorityBadgeClass(priority) {
  if (priority === 'High') return 'badge badge-priority-high';
  if (priority === 'Low') return 'badge badge-priority-low';
  return 'badge badge-priority-medium';
}
