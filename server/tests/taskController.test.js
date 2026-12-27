const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const Task = require('../models/Task');
const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  seedSampleTasks,
  clearCompletedTasks,
  validateTaskInput,
  pickTaskFields,
} = require('../controllers/taskController');

function runController(handler, req) {
  return new Promise((resolve, reject) => {
    const res = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        resolve(this);
        return this;
      },
    };
    const next = (err) => {
      if (err) reject(err);
      else resolve(res);
    };
    Promise.resolve(handler(req, res, next)).catch(reject);
  });
}

describe('validateTaskInput & pickTaskFields', () => {
  it('rejects non-object bodies', () => {
    assert.deepEqual(validateTaskInput(undefined), {
      body: 'Request body must be a JSON object',
    });
    assert.deepEqual(validateTaskInput(['bad']), {
      body: 'Request body must be a JSON object',
    });
  });

  it('requires title on full create', () => {
    const errors = validateTaskInput({ description: 'missing title' });
    assert.equal(errors.title, 'Title is required');
  });

  it('allows partial updates without title', () => {
    const errors = validateTaskInput({ status: 'Completed' }, { partial: true });
    assert.deepEqual(errors, {});
  });

  it('rejects invalid status, priority, description, dueDate, tags, and subtasks', () => {
    const errors = validateTaskInput({
      title: 'Test',
      description: 123,
      status: 'Done',
      priority: 'Urgent',
      dueDate: 'not-a-date',
      tags: [''],
      subtasks: [{ title: '' }],
    });
    assert.ok(errors.description);
    assert.ok(errors.status);
    assert.ok(errors.priority);
    assert.ok(errors.dueDate);
    assert.ok(errors.tags);
    assert.ok(errors.subtasks);
  });

  it('normalizes tags, dueDate, and subtasks in pickTaskFields', () => {
    const picked = pickTaskFields({
      title: 'Ship release',
      dueDate: '2026-12-30',
      tags: [' DevOps ', 'devops', 'API'],
      subtasks: [{ title: ' Run tests ', completed: true }],
      extraField: 'ignored',
    });

    assert.equal(picked.title, 'Ship release');
    assert.ok(picked.dueDate instanceof Date);
    assert.deepEqual(picked.tags, ['DevOps', 'API']);
    assert.deepEqual(picked.subtasks, [{ title: 'Run tests', completed: true }]);
    assert.equal(picked.extraField, undefined);
  });
});

describe('taskController handlers', () => {
  const originals = {
    find: Task.find,
    countDocuments: Task.countDocuments,
    aggregate: Task.aggregate,
    distinct: Task.distinct,
    findById: Task.findById,
    findByIdAndUpdate: Task.findByIdAndUpdate,
    findByIdAndDelete: Task.findByIdAndDelete,
    insertMany: Task.insertMany,
    deleteMany: Task.deleteMany,
    save: Task.prototype.save,
  };

  afterEach(() => {
    Task.find = originals.find;
    Task.countDocuments = originals.countDocuments;
    Task.aggregate = originals.aggregate;
    Task.distinct = originals.distinct;
    Task.findById = originals.findById;
    Task.findByIdAndUpdate = originals.findByIdAndUpdate;
    Task.findByIdAndDelete = originals.findByIdAndDelete;
    Task.insertMany = originals.insertMany;
    Task.deleteMany = originals.deleteMany;
    Task.prototype.save = originals.save;
  });

  it('getTasks returns tasks, pagination, summary, and availableTags', async () => {
    const sampleTasks = [{ _id: '1', title: 'Write tests', status: 'Pending', priority: 'High', tags: ['API'] }];
    let capturedFilter;

    Task.find = (filter) => {
      capturedFilter = filter;
      return {
        sort() { return this; },
        skip() { return this; },
        limit: async () => sampleTasks,
      };
    };
    Task.countDocuments = async () => 1;
    Task.aggregate = async (pipeline) => {
      if (pipeline[0]?.$group?._id === '$status') return [{ _id: 'Pending', count: 1 }];
      if (pipeline[0]?.$group?._id === '$priority') return [{ _id: 'High', count: 1 }];
      return [];
    };
    Task.distinct = async () => ['API', 'DevOps'];

    const res = await runController(getTasks, {
      query: { status: 'Pending', tag: 'API', overdue: 'true', search: 'tests', page: '1', limit: '10' },
    });

    assert.equal(capturedFilter.status, 'Pending');
    assert.equal(capturedFilter.tags, 'API');
    assert.ok(capturedFilter.dueDate.$lt instanceof Date);
    assert.ok(Array.isArray(capturedFilter.$or));
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.tasks, sampleTasks);
    assert.deepEqual(res.body.pagination, { total: 1, page: 1, limit: 10, totalPages: 1 });
    assert.deepEqual(res.body.summary, {
      total: 1,
      pending: 1,
      inProgress: 0,
      completed: 0,
      overdue: 1,
      byPriority: { high: 1, medium: 0, low: 0 },
    });
    assert.deepEqual(res.body.availableTags, ['API', 'DevOps']);
  });

  it('getTasks rejects invalid status filter', async () => {
    await assert.rejects(
      () => runController(getTasks, { query: { status: 'Unknown' } }),
      (err) => err.statusCode === 400 && err.message === 'Invalid status filter'
    );
  });

  it('getTaskById validates ObjectId and returns 404 when missing', async () => {
    await assert.rejects(
      () => runController(getTaskById, { params: { id: 'not-an-id' } }),
      (err) => err.statusCode === 400
    );

    const validId = new mongoose.Types.ObjectId().toString();
    Task.findById = async () => null;
    await assert.rejects(
      () => runController(getTaskById, { params: { id: validId } }),
      (err) => err.statusCode === 404
    );
  });

  it('createTask whitelists fields and returns 201', async () => {
    Task.prototype.save = async function () {
      return this;
    };

    const res = await runController(createTask, {
      body: {
        title: 'New task',
        priority: 'High',
        tags: ['DevOps'],
        subtasks: [{ title: 'Step 1' }],
        unexpectedField: 'ignored',
      },
    });

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.title, 'New task');
    assert.equal(res.body.priority, 'High');
    assert.deepEqual(res.body.tags, ['DevOps']);
    assert.equal(res.body.subtasks.length, 1);
    assert.equal(res.body.unexpectedField, undefined);
  });

  it('updateTask rejects empty updates and updates valid fields', async () => {
    const validId = new mongoose.Types.ObjectId().toString();

    await assert.rejects(
      () => runController(updateTask, { params: { id: validId }, body: {} }),
      (err) => err.statusCode === 400
    );

    Task.findByIdAndUpdate = async (id, updates) => ({ _id: id, ...updates });
    const res = await runController(updateTask, {
      params: { id: validId },
      body: { status: 'Completed', extra: 'ignore' },
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.status, 'Completed');
    assert.equal(res.body.extra, undefined);
  });

  it('deleteTask deletes existing task or returns 404', async () => {
    const validId = new mongoose.Types.ObjectId().toString();

    Task.findByIdAndDelete = async () => null;
    await assert.rejects(
      () => runController(deleteTask, { params: { id: validId } }),
      (err) => err.statusCode === 404
    );

    Task.findByIdAndDelete = async (id) => ({ _id: id, title: 'Deleted' });
    const res = await runController(deleteTask, { params: { id: validId } });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.deleted._id, validId);
  });

  it('seedSampleTasks skips when tasks exist and seeds when empty', async () => {
    Task.countDocuments = async () => 3;
    const skipped = await runController(seedSampleTasks, {});
    assert.equal(skipped.statusCode, 200);
    assert.equal(skipped.body.seeded, false);

    Task.countDocuments = async () => 0;
    Task.insertMany = async (docs) => docs;
    const created = await runController(seedSampleTasks, {});
    assert.equal(created.statusCode, 201);
    assert.equal(created.body.seeded, true);
    assert.ok(created.body.tasks.length > 0);
  });

  it('clearCompletedTasks removes completed tasks and returns deletedCount', async () => {
    Task.deleteMany = async (query) => {
      assert.deepEqual(query, { status: 'Completed' });
      return { deletedCount: 2 };
    };
    const res = await runController(clearCompletedTasks, {});
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { deletedCount: 2 });
  });
});
