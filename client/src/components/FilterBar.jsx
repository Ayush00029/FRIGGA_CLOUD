export default function FilterBar({
  viewMode,
  searchInput,
  status,
  priority,
  tag,
  overdue,
  availableTags,
  sortValue,
  limit,
  hasActiveFilters,
  completedCount,
  hasTasks,
  onSearchChange,
  onStatusChange,
  onPriorityChange,
  onTagChange,
  onOverdueToggle,
  onSortChange,
  onLimitChange,
  onReset,
  onExport,
  onClearCompleted,
}) {
  return (
    <section className="toolbar" aria-label="Filter and sort tasks">
      <div className="toolbar-top">
        <div className="search-wrap">
          <input
            className="input"
            type="search"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by title, description, or tag..."
            aria-label="Search tasks"
          />
        </div>

        <div className="toolbar-actions">
          <button
            type="button"
            className={`btn btn-sm ${overdue ? 'btn-danger' : 'btn-secondary'}`}
            onClick={onOverdueToggle}
          >
            {overdue ? 'Overdue: On' : 'Overdue Only'}
          </button>

          {hasTasks && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onExport}>
              Export JSON
            </button>
          )}

          {completedCount > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClearCompleted}>
              Clear Completed ({completedCount})
            </button>
          )}
        </div>
      </div>

      <div className="controls-row">
        {viewMode === 'list' && (
          <select
            className="select"
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        )}

        <select
          className="select"
          value={priority}
          onChange={(e) => onPriorityChange(e.target.value)}
          aria-label="Filter by priority"
        >
          <option value="">All Priorities</option>
          <option value="High">High Priority</option>
          <option value="Medium">Medium Priority</option>
          <option value="Low">Low Priority</option>
        </select>

        <select
          className="select"
          value={tag}
          onChange={(e) => onTagChange(e.target.value)}
          aria-label="Filter by tag"
        >
          <option value="">All Tags</option>
          {availableTags.map((item) => (
            <option key={item} value={item}>
              #{item}
            </option>
          ))}
        </select>

        <select
          className="select"
          value={sortValue}
          onChange={(e) => onSortChange(e.target.value)}
          aria-label="Sort tasks"
        >
          <option value="createdAt:desc">Newest First</option>
          <option value="createdAt:asc">Oldest First</option>
          <option value="dueDate:asc">Due Date (Earliest)</option>
          <option value="dueDate:desc">Due Date (Latest)</option>
          <option value="updatedAt:desc">Recently Updated</option>
          <option value="title:asc">Title (A–Z)</option>
          <option value="title:desc">Title (Z–A)</option>
          <option value="priority:asc">Priority (A–Z)</option>
          <option value="status:asc">Status (A–Z)</option>
        </select>

        {viewMode === 'list' && (
          <select
            className="select select-compact"
            value={String(limit)}
            onChange={(e) => onLimitChange(Number.parseInt(e.target.value, 10) || 20)}
            aria-label="Tasks per page"
          >
            <option value="10">10 / page</option>
            <option value="20">20 / page</option>
            <option value="50">50 / page</option>
          </select>
        )}

        {hasActiveFilters && (
          <button className="btn btn-ghost" type="button" onClick={onReset}>
            Reset
          </button>
        )}
      </div>
    </section>
  );
}
