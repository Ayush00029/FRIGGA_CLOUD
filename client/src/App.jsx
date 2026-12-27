import { useCallback, useEffect, useState } from 'react';
import {
  checkHealth,
  clearCompletedTasks,
  createTask,
  deleteTask,
  fetchTaskById,
  fetchTasks,
  seedSampleTasks,
  updateTask,
} from './api/tasksApi';
import DeleteConfirmModal from './components/DeleteConfirmModal';
import FilterBar from './components/FilterBar';
import Header from './components/Header';
import KanbanBoard from './components/KanbanBoard';
import Pagination from './components/Pagination';
import StatsGrid from './components/StatsGrid';
import TaskCard from './components/TaskCard';
import TaskDetailModal from './components/TaskDetailModal';
import TaskFormModal from './components/TaskFormModal';

const VIEW_STORAGE_KEY = 'frigga_view_mode';
const THEME_STORAGE_KEY = 'frigga_theme';

function getInitialViewMode() {
  try {
    const saved = window.localStorage.getItem(VIEW_STORAGE_KEY);
    return saved === 'list' || saved === 'board' ? saved : 'board';
  } catch {
    return 'board';
  }
}

function getInitialTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  } catch {
    return 'dark';
  }
}

export default function App() {
  const [health, setHealth] = useState({ status: 'checking', dbConnected: false });
  const [viewMode, setViewMode] = useState(getInitialViewMode);
  const [theme, setTheme] = useState(getInitialTheme);
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
    byPriority: { high: 0, medium: 0, low: 0 },
  });
  const [availableTags, setAvailableTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    priority: '',
    tag: '',
    overdue: false,
    sortBy: 'createdAt',
    order: 'desc',
    page: 1,
    limit: 20,
  });

  const [formOpen, setFormOpen] = useState(false);
  const [formDefaultStatus, setFormDefaultStatus] = useState('Pending');
  const [editingTask, setEditingTask] = useState(null);
  const [viewingTask, setViewingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  const addToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const handleViewModeChange = useCallback((nextMode) => {
    setViewMode(nextMode);
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage failures
    }
    if (nextMode === 'board') {
      setFilters((prev) => (prev.status ? { ...prev, status: '', page: 1 } : prev));
    }
  }, []);

  const loadHealth = useCallback(async () => {
    setHealth({ status: 'checking', dbConnected: false });
    try {
      const data = await checkHealth();
      setHealth({ status: 'ok', dbConnected: Boolean(data?.dbConnected) });
    } catch {
      setHealth({ status: 'offline', dbConnected: false });
    }
  }, []);

  const loadTaskList = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const queryParams =
        viewMode === 'board'
          ? { ...filters, status: '', page: 1, limit: 100 }
          : filters;

      const data = await fetchTasks(queryParams);
      const nextTasks = Array.isArray(data.tasks) ? data.tasks : [];
      const nextPagination = data.pagination || {
        total: nextTasks.length,
        page: 1,
        limit: queryParams.limit,
        totalPages: 1,
      };

      if (viewMode === 'list' && nextTasks.length === 0 && filters.page > 1 && nextPagination.total > 0) {
        setFilters((prev) => ({
          ...prev,
          page: Math.max(1, nextPagination.totalPages),
        }));
        return;
      }

      setTasks(nextTasks);
      setPagination(nextPagination);
      setAvailableTags(Array.isArray(data.availableTags) ? data.availableTags : []);
      setSummary(
        data.summary || {
          total: nextPagination.total,
          pending: 0,
          inProgress: 0,
          completed: 0,
          overdue: 0,
          byPriority: { high: 0, medium: 0, low: 0 },
        }
      );
    } catch (err) {
      setLoadError(
        err.message || 'Unable to load tasks. Ensure the backend server and MongoDB are running.'
      );
    } finally {
      setLoading(false);
    }
  }, [filters, viewMode]);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  useEffect(() => {
    loadTaskList();
  }, [loadTaskList]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFilters((prev) =>
        prev.search === searchInput ? prev : { ...prev, search: searchInput, page: 1 }
      );
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setFormOpen(false);
        setViewingTask(null);
        setDeletingTask(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const hasActiveFilters = Boolean(
    filters.search.trim() ||
    (viewMode === 'list' && filters.status) ||
    filters.priority ||
    filters.tag ||
    filters.overdue
  );

  function resetFilters() {
    setSearchInput('');
    setFilters((prev) => ({
      ...prev,
      search: '',
      status: '',
      priority: '',
      tag: '',
      overdue: false,
      page: 1,
    }));
  }

  function openNewTaskModal(status = 'Pending') {
    setEditingTask(null);
    setFormDefaultStatus(status);
    setFormOpen(true);
  }

  async function handleViewTask(id) {
    try {
      const task = await fetchTaskById(id);
      setViewingTask(task);
    } catch (err) {
      addToast(err.message || 'Failed to load task details', 'error');
    }
  }

  async function handleSaveTask(payload, taskId) {
    if (taskId) {
      await updateTask(taskId, payload);
      addToast('Task updated');
    } else {
      await createTask(payload);
      setFilters((prev) => ({ ...prev, page: 1 }));
      addToast('Task created');
    }
    setFormOpen(false);
    setEditingTask(null);
    await loadTaskList();
  }

  async function handleStatusChange(taskId, nextStatus) {
    const previousTasks = tasks;
    const previousSummary = summary;
    const target = tasks.find((item) => item._id === taskId);

    if (target && target.status !== nextStatus) {
      const statusKey = (status) => {
        if (status === 'Pending') return 'pending';
        if (status === 'In Progress') return 'inProgress';
        if (status === 'Completed') return 'completed';
        return null;
      };
      const oldKey = statusKey(target.status);
      const newKey = statusKey(nextStatus);

      setTasks((prev) =>
        prev.map((item) => (item._id === taskId ? { ...item, status: nextStatus } : item))
      );
      if (oldKey && newKey) {
        setSummary((prev) => ({
          ...prev,
          [oldKey]: Math.max(0, (prev[oldKey] || 0) - 1),
          [newKey]: (prev[newKey] || 0) + 1,
        }));
      }
    }

    try {
      await updateTask(taskId, { status: nextStatus });
      addToast(`Moved to "${nextStatus}"`);
      await loadTaskList();
    } catch (err) {
      setTasks(previousTasks);
      setSummary(previousSummary);
      addToast(err.message || 'Failed to update status', 'error');
      throw err;
    }
  }

  async function handleToggleSubtask(task, subtaskIndex) {
    const nextSubtasks = (task.subtasks || []).map((item, idx) =>
      idx === subtaskIndex ? { title: item.title, completed: !item.completed } : { title: item.title, completed: Boolean(item.completed) }
    );

    try {
      const updated = await updateTask(task._id, { subtasks: nextSubtasks });
      setViewingTask(updated);
      setTasks((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
    } catch (err) {
      addToast(err.message || 'Failed to update checklist', 'error');
    }
  }

  async function handleConfirmDelete(task) {
    try {
      await deleteTask(task._id);
      setDeletingTask(null);
      if (viewingTask?._id === task._id) {
        setViewingTask(null);
      }
      addToast('Task deleted');
      await loadTaskList();
    } catch (err) {
      addToast(err.message || 'Failed to delete task', 'error');
    }
  }

  async function handleSeedSamples() {
    setSeeding(true);
    try {
      const res = await seedSampleTasks();
      if (res.seeded) {
        addToast(`Loaded ${res.tasks.length} sample tasks`);
      } else {
        addToast(res.message || 'Tasks already exist');
      }
      await loadTaskList();
    } catch (err) {
      addToast(err.message || 'Failed to load sample tasks', 'error');
    } finally {
      setSeeding(false);
    }
  }

  async function handleClearCompleted() {
    try {
      const res = await clearCompletedTasks();
      addToast(`Cleared ${res.deletedCount} completed task(s)`);
      await loadTaskList();
    } catch (err) {
      addToast(err.message || 'Failed to clear completed tasks', 'error');
    }
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `frigga-tasks-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    addToast('Exported tasks JSON');
  }

  const totalTasks = summary.total || 0;
  const completedTasks = summary.completed || 0;
  const completionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const byPriority = summary.byPriority || { high: 0, medium: 0, low: 0 };
  const priorityTotal = (byPriority.high || 0) + (byPriority.medium || 0) + (byPriority.low || 0);
  const highPct = priorityTotal ? Math.round((byPriority.high / priorityTotal) * 100) : 0;
  const medPct = priorityTotal ? Math.round((byPriority.medium / priorityTotal) * 100) : 0;
  const lowPct = priorityTotal ? Math.max(0, 100 - highPct - medPct) : 0;

  return (
    <div className={`app-shell${viewMode === 'board' ? ' app-shell-wide' : ''}`}>
      <Header
        health={health}
        viewMode={viewMode}
        theme={theme}
        onViewModeChange={handleViewModeChange}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onNewTask={() => openNewTaskModal('Pending')}
      />

      <StatsGrid
        summary={summary}
        activeStatus={viewMode === 'list' ? filters.status : ''}
        onSelectStatus={(status) => {
          if (status && viewMode === 'board') {
            handleViewModeChange('list');
          }
          setFilters((prev) => ({ ...prev, status, page: 1 }));
        }}
      />

      <section className="analytics-grid" aria-label="Workspace analytics">
        <div className="progress-card">
          <div className="progress-header">
            <span className="progress-label">Overall Completion</span>
            <span className="progress-value">
              {completedTasks} of {totalTasks} completed ({completionPct}%)
            </span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={completionPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="progress-fill" style={{ width: `${completionPct}%` }} />
          </div>
        </div>

        <div className="progress-card">
          <div className="progress-header">
            <span className="progress-label">Priority Mix</span>
            <span className="progress-value">
              High {byPriority.high} · Med {byPriority.medium} · Low {byPriority.low}
              {summary.overdue > 0 && (
                <button
                  type="button"
                  className="overdue-pill-btn"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, overdue: !prev.overdue, page: 1 }))
                  }
                >
                  {summary.overdue} overdue
                </button>
              )}
            </span>
          </div>
          <div className="priority-stack" aria-label="Priority distribution">
            <div className="priority-seg priority-seg-high" style={{ width: `${highPct}%` }} />
            <div className="priority-seg priority-seg-medium" style={{ width: `${medPct}%` }} />
            <div className="priority-seg priority-seg-low" style={{ width: `${lowPct}%` }} />
          </div>
        </div>
      </section>

      <FilterBar
        viewMode={viewMode}
        searchInput={searchInput}
        status={filters.status}
        priority={filters.priority}
        tag={filters.tag}
        overdue={filters.overdue}
        availableTags={availableTags}
        sortValue={`${filters.sortBy}:${filters.order}`}
        limit={filters.limit}
        hasActiveFilters={hasActiveFilters}
        completedCount={summary.completed || 0}
        hasTasks={tasks.length > 0}
        onSearchChange={setSearchInput}
        onStatusChange={(status) =>
          setFilters((prev) => ({ ...prev, status, page: 1 }))
        }
        onPriorityChange={(priority) =>
          setFilters((prev) => ({ ...prev, priority, page: 1 }))
        }
        onTagChange={(tag) =>
          setFilters((prev) => ({ ...prev, tag, page: 1 }))
        }
        onOverdueToggle={() =>
          setFilters((prev) => ({ ...prev, overdue: !prev.overdue, page: 1 }))
        }
        onSortChange={(val) => {
          const [sortBy, order] = val.split(':');
          setFilters((prev) => ({ ...prev, sortBy, order, page: 1 }));
        }}
        onLimitChange={(limit) =>
          setFilters((prev) => ({ ...prev, limit, page: 1 }))
        }
        onReset={resetFilters}
        onExport={handleExportJson}
        onClearCompleted={handleClearCompleted}
      />

      <main>
        {loading && (
          <div className="state-box" aria-live="polite">
            Loading tasks...
          </div>
        )}

        {!loading && loadError && (
          <div className="state-box state-error" role="alert">
            <p>{loadError}</p>
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => {
                loadHealth();
                loadTaskList();
              }}
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !loadError && tasks.length === 0 && (
          <div className="state-box">
            <h2>{hasActiveFilters ? 'No matching tasks' : 'No tasks yet'}</h2>
            <p>
              {hasActiveFilters
                ? 'Try clearing or adjusting your search and filters.'
                : 'Create a task or load realistic sample tasks to explore the board right away.'}
            </p>
            <div className="empty-actions">
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => {
                  if (hasActiveFilters) {
                    resetFilters();
                  } else {
                    openNewTaskModal('Pending');
                  }
                }}
              >
                {hasActiveFilters ? 'Reset Filters' : '+ Create Task'}
              </button>
              {!hasActiveFilters && (
                <button
                  className="btn btn-secondary"
                  type="button"
                  disabled={seeding}
                  onClick={handleSeedSamples}
                >
                  {seeding ? 'Loading Samples...' : 'Load Sample Tasks'}
                </button>
              )}
            </div>
          </div>
        )}

        {!loading && !loadError && tasks.length > 0 && viewMode === 'board' && (
          <KanbanBoard
            tasks={tasks}
            onView={handleViewTask}
            onEdit={(item) => {
              setEditingTask(item);
              setFormOpen(true);
            }}
            onDelete={(item) => setDeletingTask(item)}
            onMoveStatus={handleStatusChange}
            onQuickCreate={(status) => openNewTaskModal(status)}
          />
        )}

        {!loading && !loadError && tasks.length > 0 && viewMode === 'list' && (
          <>
            <div className="task-list" aria-live="polite">
              {tasks.map((task) => (
                <TaskCard
                  key={task._id}
                  task={task}
                  onView={handleViewTask}
                  onEdit={(item) => {
                    setEditingTask(item);
                    setFormOpen(true);
                  }}
                  onDelete={(item) => setDeletingTask(item)}
                  onQuickStatusChange={handleStatusChange}
                />
              ))}
            </div>

            <Pagination
              pagination={pagination}
              onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
            />
          </>
        )}
      </main>

      <TaskFormModal
        isOpen={formOpen}
        initialTask={editingTask}
        defaultStatus={formDefaultStatus}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleSaveTask}
      />

      <TaskDetailModal
        task={viewingTask}
        onClose={() => setViewingTask(null)}
        onEdit={(task) => {
          setViewingTask(null);
          setEditingTask(task);
          setFormOpen(true);
        }}
        onDelete={(task) => setDeletingTask(task)}
        onToggleSubtask={handleToggleSubtask}
      />

      <DeleteConfirmModal
        task={deletingTask}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleConfirmDelete}
      />

      <div className="toast-container" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  );
}
