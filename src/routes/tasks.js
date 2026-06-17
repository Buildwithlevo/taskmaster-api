const { Router } = require('express');
const { parsePagination, sanitizeInput } = require('../middleware/validate');

const router = Router();

const tasks = new Map();
let idCounter = 0;

function generateId() {
  idCounter += 1;
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).substring(2, 6);
  return `${ts}${rand}${idCounter}`;
}

function taskResponse(task) {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

router.post('/', sanitizeInput, (req, res) => {
  const { title, description, priority } = req.body;

  if (!title || typeof title !== 'string' || title.trim().length === 0) {
    return res.status(400).json({ error: 'Title is required' });
  }

  const now = new Date().toISOString();
  const task = {
    id: generateId(),
    title: title.trim(),
    description: description ? description.trim() : '',
    status: 'pending',
    priority: typeof priority === 'number' && priority >= 1 && priority <= 5 ? priority : 3,
    createdAt: now,
    updatedAt: now,
  };

  tasks.set(task.id, task);

  res.status(201).json(taskResponse(task));
});

router.get('/', parsePagination, (req, res) => {
  const { limit, offset } = req.pagination;
  const { status } = req.query;

  let allTasks = Array.from(tasks.values());

  if (status) {
    allTasks = allTasks.filter((t) => t.status === status);
  }

  const total = allTasks.length;
  const paginated = allTasks.slice(offset, offset + limit);
  const data = paginated.map(taskResponse);

  res.json({ data, pagination: { total, limit, offset } });
});

router.get('/:id', (req, res) => {
  const task = tasks.get(req.params.id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  res.json(taskResponse(task));
});

router.put('/:id', sanitizeInput, (req, res) => {
  const task = tasks.get(req.params.id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const { title, description, priority } = req.body;

  if (title !== undefined) {
    if (typeof title !== 'string' || title.trim().length === 0) {
      return res.status(400).json({ error: 'Title must be a non-empty string' });
    }
    task.title = title.trim();
  }

  if (description !== undefined) {
    task.description = description.trim();
  }

  if (priority !== undefined) {
    if (typeof priority !== 'number' || priority < 1 || priority > 5) {
      return res.status(400).json({ error: 'Priority must be between 1 and 5' });
    }
    task.priority = priority;
  }

  task.updatedAt = new Date().toISOString();
  tasks.set(task.id, task);

  res.json(taskResponse(task));
});

router.delete('/:id', (req, res) => {
  const task = tasks.get(req.params.id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  tasks.delete(req.params.id);
  res.status(204).end();
});

router.post('/:id/process', (req, res) => {
  const task = tasks.get(req.params.id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  if (task.status === 'pending') {
    task.status = 'processing';
    task.updatedAt = new Date().toISOString();
    tasks.set(task.id, task);
    return res.json({ message: 'Task is now processing', task: taskResponse(task) });
  }

  if (task.status === 'processing') {
    task.status = 'completed';
    task.updatedAt = new Date().toISOString();
    tasks.set(task.id, task);
    return res.json({ message: 'Task completed', task: taskResponse(task) });
  }

  return res.status(400).json({
    error: `Cannot process task with status "${task.status}". Only pending or processing tasks can be processed.`,
  });
});

module.exports = router;
