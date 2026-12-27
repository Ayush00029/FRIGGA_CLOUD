export default function Header({
  health,
  viewMode,
  theme,
  onViewModeChange,
  onToggleTheme,
  onNewTask,
}) {
  let badgeClass = 'health-badge health-checking';
  let label = 'Checking API...';

  if (health.status === 'ok') {
    badgeClass = health.dbConnected ? 'health-badge health-ok' : 'health-badge health-offline';
    label = health.dbConnected ? 'API & DB Connected' : 'API Up (DB Disconnected)';
  } else if (health.status === 'offline') {
    badgeClass = 'health-badge health-offline';
    label = 'API Offline';
  }

  return (
    <header className="app-header">
      <div className="brand">
        <div className="brand-logo" aria-hidden="true">F</div>
        <div>
          <h1>Frigga Task Manager</h1>
          <p className="subtitle">Cloud-ready sprint & workflow tracker</p>
        </div>
      </div>

      <div className="header-actions">
        <div className={badgeClass} role="status" aria-live="polite">
          <span className="health-dot" aria-hidden="true" />
          <span>{label}</span>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          aria-label="Toggle color theme"
        >
          {theme === 'dark' ? 'Light' : 'Dark'}
        </button>

        <div className="view-toggle" role="group" aria-label="View mode">
          <button
            type="button"
            className={`view-toggle-btn${viewMode === 'board' ? ' active' : ''}`}
            onClick={() => onViewModeChange('board')}
          >
            Board
          </button>
          <button
            type="button"
            className={`view-toggle-btn${viewMode === 'list' ? ' active' : ''}`}
            onClick={() => onViewModeChange('list')}
          >
            List
          </button>
        </div>

        <button className="btn btn-primary" type="button" onClick={onNewTask}>
          + New Task
        </button>
      </div>
    </header>
  );
}
