import { useEffect, useState } from 'react';
import { PRIORITIES, STATUSES, SUGGESTED_TAGS, toDateInputValue } from '../utils';

export default function TaskFormModal({
  isOpen,
  initialTask,
  defaultStatus = 'Pending',
  onClose,
  onSubmit,
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState(defaultStatus);
  const [priority, setPriority] = useState('Medium');
  const [dueDate, setDueDate] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [subtasks, setSubtasks] = useState([]);
  const [subtaskInput, setSubtaskInput] = useState('');
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(initialTask?.title || '');
    setDescription(initialTask?.description || '');
    setStatus(initialTask?.status || defaultStatus || 'Pending');
    setPriority(initialTask?.priority || 'Medium');
    setDueDate(toDateInputValue(initialTask?.dueDate));
    setTags(Array.isArray(initialTask?.tags) ? initialTask.tags : []);
    setTagInput('');
    setSubtasks(
      Array.isArray(initialTask?.subtasks)
        ? initialTask.subtasks.map((s) => ({ title: s.title, completed: Boolean(s.completed) }))
        : []
    );
    setSubtaskInput('');
    setErrors({});
    setGeneralError('');
    setSaving(false);
  }, [isOpen, initialTask, defaultStatus]);

  if (!isOpen) return null;

  const isEditing = Boolean(initialTask?._id);

  function addTag(rawTag) {
    const cleaned = rawTag.trim();
    if (!cleaned || cleaned.length > 24) return;
    if (tags.length >= 8) return;
    if (tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) return;
    setTags((prev) => [...prev, cleaned]);
  }

  function toggleSuggestedTag(tag) {
    const exists = tags.some((t) => t.toLowerCase() === tag.toLowerCase());
    if (exists) {
      setTags((prev) => prev.filter((t) => t.toLowerCase() !== tag.toLowerCase()));
    } else {
      addTag(tag);
    }
  }

  function handleAddTagClick() {
    if (!tagInput.trim()) return;
    addTag(tagInput);
    setTagInput('');
  }

  function handleAddSubtask() {
    const trimmed = subtaskInput.trim();
    if (!trimmed || subtasks.length >= 20) return;
    setSubtasks((prev) => [...prev, { title: trimmed, completed: false }]);
    setSubtaskInput('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setGeneralError('');

    const finalTags = [...tags];
    if (tagInput.trim() && finalTags.length < 8) {
      const cleaned = tagInput.trim();
      if (cleaned.length <= 24 && !finalTags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
        finalTags.push(cleaned);
      }
    }

    const finalSubtasks = [...subtasks];
    if (subtaskInput.trim() && finalSubtasks.length < 20) {
      finalSubtasks.push({ title: subtaskInput.trim(), completed: false });
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      dueDate: dueDate || null,
      tags: finalTags,
      subtasks: finalSubtasks,
    };

    if (!payload.title) {
      setErrors({ title: 'Title is required' });
      return;
    }

    setSaving(true);
    try {
      await onSubmit(payload, initialTask?._id || null);
    } catch (err) {
      if (err.details) {
        const nextErrors = {};
        for (const field of ['title', 'description', 'status', 'priority', 'dueDate', 'tags', 'subtasks']) {
          if (err.details[field]) nextErrors[field] = err.details[field];
        }
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length === 0) {
          setGeneralError(err.details.body || err.message || 'Unable to save task');
        }
      } else {
        setGeneralError(err.message || 'Unable to save task');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="formModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal modal-lg">
        <div className="modal-header">
          <h2 id="formModalTitle">{isEditing ? 'Edit Task' : 'New Task'}</h2>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close modal">
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="taskTitle">
              Title <span className="required">*</span>
            </label>
            <input
              id="taskTitle"
              className="input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Configure CI/CD pipeline checks"
              autoFocus
              required
            />
            <p className="field-error">{errors.title || ''}</p>
          </div>

          <div className="form-group">
            <label htmlFor="taskDescription">Description</label>
            <textarea
              id="taskDescription"
              className="textarea"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add context, links, or acceptance criteria..."
            />
            <p className="field-error">{errors.description || ''}</p>
          </div>

          <div className="form-row form-row-3">
            <div className="form-group">
              <label htmlFor="taskStatus">Status</label>
              <select
                id="taskStatus"
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <p className="field-error">{errors.status || ''}</p>
            </div>

            <div className="form-group">
              <label htmlFor="taskPriority">Priority</label>
              <select
                id="taskPriority"
                className="select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                {PRIORITIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <p className="field-error">{errors.priority || ''}</p>
            </div>

            <div className="form-group">
              <label htmlFor="taskDueDate">Due Date</label>
              <input
                id="taskDueDate"
                className="input"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
              <p className="field-error">{errors.dueDate || ''}</p>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="taskTagInput">Tags (up to 8)</label>
            <div className="inline-add-row">
              <input
                id="taskTagInput"
                className="input"
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTagClick();
                  }
                }}
                placeholder="Type a tag and press Add..."
              />
              <button className="btn btn-secondary btn-sm" type="button" onClick={handleAddTagClick}>
                Add
              </button>
            </div>

            <div className="suggested-tags">
              {SUGGESTED_TAGS.map((item) => {
                const selected = tags.some((t) => t.toLowerCase() === item.toLowerCase());
                return (
                  <button
                    key={item}
                    type="button"
                    className={`tag-picker-btn${selected ? ' active' : ''}`}
                    onClick={() => toggleSuggestedTag(item)}
                  >
                    #{item}
                  </button>
                );
              })}
            </div>

            {tags.length > 0 && (
              <div className="tag-list form-tag-list">
                {tags.map((item) => (
                  <span key={item} className="tag-chip tag-chip-removable">
                    #{item}
                    <button
                      type="button"
                      aria-label={`Remove ${item}`}
                      onClick={() => setTags((prev) => prev.filter((t) => t !== item))}
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            )}
            <p className="field-error">{errors.tags || ''}</p>
          </div>

          <div className="form-group">
            <label htmlFor="taskSubtaskInput">Subtasks / Checklist</label>
            <div className="inline-add-row">
              <input
                id="taskSubtaskInput"
                className="input"
                type="text"
                value={subtaskInput}
                onChange={(e) => setSubtaskInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Add a checklist step..."
              />
              <button className="btn btn-secondary btn-sm" type="button" onClick={handleAddSubtask}>
                Add
              </button>
            </div>

            {subtasks.length > 0 && (
              <ul className="subtask-editor-list">
                {subtasks.map((item, idx) => (
                  <li key={`${item.title}-${idx}`} className="subtask-editor-item">
                    <label className="subtask-check-label">
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setSubtasks((prev) =>
                            prev.map((entry, i) => (i === idx ? { ...entry, completed: checked } : entry))
                          );
                        }}
                      />
                      <span className={item.completed ? 'subtask-done-text' : ''}>{item.title}</span>
                    </label>
                    <button
                      type="button"
                      className="mini-action-btn mini-action-danger"
                      onClick={() => setSubtasks((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="field-error">{errors.subtasks || ''}</p>
          </div>

          <p className="field-error">{generalError}</p>

          <div className="modal-footer">
            <button className="btn btn-secondary" type="button" onClick={onClose}>
              Cancel
            </button>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
