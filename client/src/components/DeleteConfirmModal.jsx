import { useState } from 'react';

export default function DeleteConfirmModal({ task, onClose, onConfirm }) {
  const [deleting, setDeleting] = useState(false);

  if (!task) return null;

  async function handleConfirm() {
    setDeleting(true);
    try {
      await onConfirm(task);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deleteModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal modal-sm">
        <div className="modal-header">
          <h2 id="deleteModalTitle">Delete Task</h2>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close modal">
            &times;
          </button>
        </div>

        <p className="confirm-text">
          Are you sure you want to delete <strong>"{task.title}"</strong>? This action cannot be undone.
        </p>

        <div className="modal-footer">
          <button className="btn btn-secondary" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-danger" type="button" disabled={deleting} onClick={handleConfirm}>
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
