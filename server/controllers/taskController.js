const mongoose = require('mongoose');
const Task = require('../models/Task');

// Constants & validation helpers -------------------------------------

const STATUSES = ['Pending', 'In Progress', 'Completed'];
const PRIORITIES = ['Low', 'Medium', 'High'];
const SORT_FIELDS = ['createdAt', 'updatedAt', 'dueDate', 'title', 'status', 'priority'];
const UPDATABLE_FIELDS = ['title', 'description', 'status', 'priority', 'dueDate', 'tags', 'subtasks'];
const MAX_TAGS = 8;
const MAX_SUBTASKS = 20;

const SAMPLE_TASKS = [
  {
    title: 'Configure CI/CD health check pipeline',
    description: 'Add automated smoke checks for /api/health and fail fast on non-200 responses before deployment.',
    status: 'In Progress',
    priority: 'High',
    tags: ['DevOps', 'CI/CD'],
    dueDate: new Date(Date.now() + 2 * 86400000),
    subtasks: [
      { title: 'Verify /api/health JSON payload', completed: true },
      { title: 'Add GitHub Actions workflow trigger', completed: false },
      { title: 'Document rollback steps in README', completed: false },
    ],
  },
  {
    title: 'Add MongoDB compound indexes for task queries',
    description: 'Ensure status, priority, dueDate, and tags filters remain fast as collection size grows.',
    status: 'Completed',
    priority: 'Medium',
    tags: ['Database', 'Backend'],
    dueDate: new Date(Date.now() - 1 * 86400000),
    subtasks: [
      { title: 'Index status + priority + createdAt', completed: true },
      { title: 'Index dueDate and tags', completed: true },
    ],
  },
  {
    title: 'Audit API validation & error response contract',
    description: 'Verify consistent 400 validation details and 404 responses across all /api/tasks endpoints.',
    status: 'Pending',
    priority: 'High',
    tags: ['API', 'Testing'],
    dueDate: new Date(Date.now() - 2 * 86400000),
    subtasks: [
      { title: 'Test invalid ObjectId handling', completed: true },
      { title: 'Test malformed JSON body response', completed: false },
    ],
  },
  {
    title: 'Polish responsive Kanban drag-and-drop UX',
    description: 'Validate smooth stage transitions between Pending, In Progress, and Completed on desktop and mobile.',
    status: 'In Progress',
    priority: 'Medium',
    tags: ['Frontend', 'UX'],
    dueDate: new Date(Date.now() + 4 * 86400000),
    subtasks: [
      { title: 'Verify optimistic column move', completed: true },
      { title: 'Check mobile column stacking', completed: false },
    ],
  },
  {
    title: 'Prepare deployment environment variables guide',
    description: 'Document MONGO_URI, PORT, and production build serving via Express static middleware.',
    status: 'Pending',
    priority: 'Low',
    tags: ['Docs', 'Cloud'],
    dueDate: new Date(Date.now() + 6 * 86400000),
    subtasks: [],
  },
];

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parsePositiveInt(value, fallback, max = Infinity) {
  if (value === undefined || value === '') {
    return fallback;
  }
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return null;
  }
  const parsed = Number.parseInt(value, 10);
  if (parsed < 1 || parsed > max) {
    return null;
  }
  return parsed;
}

function validateTaskInput(data, { partial = false } = {}) {
  if (!isPlainObject(data)) {
    return { body: 'Request body must be a JSON object' };
  }

  const errors = {};

  if (!partial || data.title !== undefined) {
    if (typeof data.title !== 'string' || data.title.trim() === '') {
      errors.title = 'Title is required';
    }
  }

  if (data.description !== undefined && typeof data.description !== 'string') {
    errors.description = 'Description must be a string';
  }

  if (data.status !== undefined && !STATUSES.includes(data.status)) {
    errors.status = 'Status must be one of: ' + STATUSES.join(', ');
  }

  if (data.priority !== undefined && !PRIORITIES.includes(data.priority)) {
    errors.priority = 'Priority must be one of: ' + PRIORITIES.join(', ');
  }

  if (data.dueDate !== undefined && data.dueDate !== null && data.dueDate !== '') {
    if (typeof data.dueDate !== 'string' && !(data.dueDate instanceof Date)) {
      errors.dueDate = 'Due date must be a valid date string';
    } else if (Number.isNaN(new Date(data.dueDate).getTime())) {
      errors.dueDate = 'Due date is invalid';
    }
  }

  if (data.tags !== undefined) {
    if (!Array.isArray(data.tags)) {
      errors.tags = 'Tags must be an array of strings';
    } else if (data.tags.length > MAX_TAGS) {
      errors.tags = `At most ${MAX_TAGS} tags are allowed`;
    } else if (data.tags.some((tag) => typeof tag !== 'string' || tag.trim() === '' || tag.trim().length > 24)) {
      errors.tags = 'Each tag must be a non-empty string (max 24 chars)';
    }
  }

  if (data.subtasks !== undefined) {
    if (!Array.isArray(data.subtasks)) {
      errors.subtasks = 'Subtasks must be an array';
    } else if (data.subtasks.length > MAX_SUBTASKS) {
      errors.subtasks = `At most ${MAX_SUBTASKS} subtasks are allowed`;
    } else if (
      data.subtasks.some(
        (item) =>
          !isPlainObject(item) ||
          typeof item.title !== 'string' ||
          item.title.trim() === '' ||
          (item.completed !== undefined && typeof item.completed !== 'boolean')
      )
    ) {
      errors.subtasks = 'Each subtask must have a non-empty title and boolean completed flag';
    }
  }

  return errors;
}

function pickTaskFields(data) {
  const picked = {};
  for (const field of UPDATABLE_FIELDS) {
    if (data[field] === undefined) continue;

    if (field === 'dueDate') {
      picked.dueDate = data.dueDate === null || data.dueDate === '' ? null : new Date(data.dueDate);
    } else if (field === 'tags') {
      const seen = new Set();
      picked.tags = [];
      for (const raw of data.tags) {
        const trimmed = raw.trim();
        const key = trimmed.toLowerCase();
        if (trimmed && !seen.has(key)) {
          seen.add(key);
          picked.tags.push(trimmed);
        }
      }
    } else if (field === 'subtasks') {
      picked.subtasks = data.subtasks.map((item) => ({
        title: item.title.trim(),
        completed: Boolean(item.completed),
      }));
    } else {
      picked[field] = data[field];
    }
  }
  return picked;
}

function toError(status, message, details) {
  const err = new Error(message);
  err.statusCode = status;
  if (details !== undefined) {
    err.details = details;
  }
  return err;
}

function asyncHandler(fn) {
  return (req, res, next) => {
    return Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// Controllers ---------------------------------------------------------

const getTasks = asyncHandler(async (req, res) => {
  const {
    status,
    priority,
    tag,
    overdue,
    search,
    sortBy = 'createdAt',
    order = 'desc',
    page: rawPage,
    limit: rawLimit,
  } = req.query;

  const filter = {};

  if (status !== undefined && status !== '') {
    if (typeof status !== 'string' || !STATUSES.includes(status)) {
      throw toError(400, 'Invalid status filter');
    }
    filter.status = status;
  }

  if (priority !== undefined && priority !== '') {
    if (typeof priority !== 'string' || !PRIORITIES.includes(priority)) {
      throw toError(400, 'Invalid priority filter');
    }
    filter.priority = priority;
  }

  if (tag !== undefined && tag !== '') {
    if (typeof tag !== 'string') {
      throw toError(400, 'Invalid tag filter');
    }
    filter.tags = tag.trim();
  }

  if (overdue === 'true') {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    filter.dueDate = { $ne: null, $lt: startOfToday };
    if (!filter.status) {
      filter.status = { $ne: 'Completed' };
    }
  }

  if (search !== undefined && search !== '') {
    if (typeof search !== 'string') {
      throw toError(400, 'Invalid search parameter');
    }
    const trimmedSearch = search.trim();
    if (trimmedSearch.length > 0) {
      const pattern = new RegExp(escapeRegex(trimmedSearch), 'i');
      filter.$or = [{ title: pattern }, { description: pattern }, { tags: pattern }];
    }
  }

  if (typeof sortBy !== 'string' || !SORT_FIELDS.includes(sortBy)) {
    throw toError(400, 'Invalid sortBy parameter');
  }

  if (typeof order !== 'string' || (order !== 'asc' && order !== 'desc')) {
    throw toError(400, 'Invalid order parameter');
  }

  const page = parsePositiveInt(rawPage, 1);
  if (page === null) {
    throw toError(400, 'Invalid page parameter');
  }

  const limit = parsePositiveInt(rawLimit, 20, 100);
  if (limit === null) {
    throw toError(400, 'Invalid limit parameter (must be 1-100)');
  }

  const sortDirection = order === 'asc' ? 1 : -1;
  const skip = (page - 1) * limit;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [tasks, total, statusGroups, priorityGroups, overdueCount, availableTags] = await Promise.all([
    Task.find(filter)
      .sort({ [sortBy]: sortDirection, _id: sortDirection })
      .skip(skip)
      .limit(limit),
    Task.countDocuments(filter),
    Task.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Task.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Task.countDocuments({ dueDate: { $ne: null, $lt: startOfToday }, status: { $ne: 'Completed' } }),
    Task.distinct('tags'),
  ]);

  const counts = {};
  let totalAll = 0;
  for (const group of statusGroups) {
    counts[group._id] = group.count;
    totalAll += group.count;
  }

  const priorityCounts = {};
  for (const group of priorityGroups) {
    priorityCounts[group._id] = group.count;
  }

  res.json({
    tasks,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    summary: {
      total: totalAll,
      pending: counts.Pending || 0,
      inProgress: counts['In Progress'] || 0,
      completed: counts.Completed || 0,
      overdue: overdueCount || 0,
      byPriority: {
        high: priorityCounts.High || 0,
        medium: priorityCounts.Medium || 0,
        low: priorityCounts.Low || 0,
      },
    },
    availableTags: availableTags.filter(Boolean).sort((a, b) => a.localeCompare(b)),
  });
});

const getTaskById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw toError(400, 'Invalid task id');
  }

  const task = await Task.findById(id);
  if (!task) {
    throw toError(404, 'Task not found');
  }

  res.json(task);
});

const createTask = asyncHandler(async (req, res) => {
  const errors = validateTaskInput(req.body);
  if (Object.keys(errors).length > 0) {
    throw toError(400, 'Validation failed', errors);
  }

  const task = new Task(pickTaskFields(req.body));
  await task.save();
  res.status(201).json(task);
});

const updateTask = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw toError(400, 'Invalid task id');
  }

  const errors = validateTaskInput(req.body, { partial: true });
  if (Object.keys(errors).length > 0) {
    throw toError(400, 'Validation failed', errors);
  }

  const updates = pickTaskFields(req.body);
  if (Object.keys(updates).length === 0) {
    throw toError(400, 'At least one updatable field is required');
  }

  const task = await Task.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });

  if (!task) {
    throw toError(404, 'Task not found');
  }

  res.json(task);
});

const deleteTask = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw toError(400, 'Invalid task id');
  }

  const task = await Task.findByIdAndDelete(id);
  if (!task) {
    throw toError(404, 'Task not found');
  }

  res.json({ deleted: task });
});

const seedSampleTasks = asyncHandler(async (req, res) => {
  const existingCount = await Task.countDocuments();
  if (existingCount > 0) {
    return res.status(200).json({
      seeded: false,
      message: 'Tasks already exist in the database',
      tasks: [],
    });
  }

  const tasks = await Task.insertMany(SAMPLE_TASKS);
  res.status(201).json({ seeded: true, tasks });
});

const clearCompletedTasks = asyncHandler(async (req, res) => {
  const result = await Task.deleteMany({ status: 'Completed' });
  res.json({ deletedCount: result.deletedCount || 0 });
});

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  seedSampleTasks,
  clearCompletedTasks,
  validateTaskInput,
  pickTaskFields,
  toError,
};
