export default function StatsGrid({ summary, activeStatus, onSelectStatus }) {
  const cards = [
    { label: 'Total Tasks', value: summary.total ?? 0, status: '', valueClass: '' },
    { label: 'Pending', value: summary.pending ?? 0, status: 'Pending', valueClass: 'stat-pending' },
    { label: 'In Progress', value: summary.inProgress ?? 0, status: 'In Progress', valueClass: 'stat-progress' },
    { label: 'Completed', value: summary.completed ?? 0, status: 'Completed', valueClass: 'stat-completed' },
  ];

  return (
    <section className="stats-grid" aria-label="Task summary">
      {cards.map((card) => (
        <button
          key={card.label}
          type="button"
          className={`stat-card${activeStatus === card.status ? ' active' : ''}`}
          onClick={() => onSelectStatus(card.status)}
        >
          <span className="stat-label">{card.label}</span>
          <strong className={`stat-value ${card.valueClass}`.trim()}>{card.value}</strong>
        </button>
      ))}
    </section>
  );
}
