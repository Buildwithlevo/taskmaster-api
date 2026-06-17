const request = require('supertest');
const app = require('../src/index');

describe('Task Manager API', () => {
  let createdTaskId;

  describe('POST /api/v1/tasks - Create a task', () => {
    it('should create a task with default priority', async () => {
      const res = await request(app)
        .post('/api/v1/tasks')
        .send({ title: 'Test Task', description: 'A test task' })
        .expect(201);

      expect(res.body).toHaveProperty('id');
      expect(res.body.title).toBe('Test Task');
      expect(res.body.description).toBe('A test task');
      expect(res.body.status).toBe('pending');
      expect(res.body.priority).toBe(3);
      expect(res.body).toHaveProperty('createdAt');
      expect(res.body).toHaveProperty('updatedAt');
      createdTaskId = res.body.id;
    });

    it('should create a task with custom priority', async () => {
      const res = await request(app)
        .post('/api/v1/tasks')
        .send({ title: 'High Priority', priority: 5 })
        .expect(201);

      expect(res.body.priority).toBe(5);
    });

    it('should reject a task without title', async () => {
      const res = await request(app)
        .post('/api/v1/tasks')
        .send({ description: 'No title' })
        .expect(400);

      expect(res.body.error).toBe('Title is required');
    });
  });

  describe('GET /api/v1/tasks - List tasks', () => {
    it('should list all tasks with pagination', async () => {
      const res = await request(app)
        .get('/api/v1/tasks')
        .expect(200);

      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('pagination');
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    });

    it('should filter tasks by status', async () => {
      const res = await request(app)
        .get('/api/v1/tasks?status=pending')
        .expect(200);

      res.body.data.forEach((task) => {
        expect(task.status).toBe('pending');
      });
    });

    it('should respect pagination limits', async () => {
      const res = await request(app)
        .get('/api/v1/tasks?limit=1')
        .expect(200);

      expect(res.body.data.length).toBe(1);
      expect(res.body.pagination.limit).toBe(1);
    });

    it('should cap limit to max 100', async () => {
      const res = await request(app)
        .get('/api/v1/tasks?limit=999')
        .expect(200);

      expect(res.body.pagination.limit).toBe(100);
    });

    it('should cap offset to max 10000', async () => {
      const res = await request(app)
        .get('/api/v1/tasks?offset=99999')
        .expect(200);

      expect(res.body.pagination.offset).toBe(10000);
    });
  });

  describe('GET /api/v1/tasks/:id - Get single task', () => {
    it('should return a task by id', async () => {
      const res = await request(app)
        .get(`/api/v1/tasks/${createdTaskId}`)
        .expect(200);

      expect(res.body.id).toBe(createdTaskId);
    });

    it('should return 404 for non-existent task', async () => {
      const res = await request(app)
        .get('/api/v1/tasks/nonexistent')
        .expect(404);

      expect(res.body.error).toBe('Task not found');
    });
  });

  describe('PUT /api/v1/tasks/:id - Update task', () => {
    it('should update task fields', async () => {
      const res = await request(app)
        .put(`/api/v1/tasks/${createdTaskId}`)
        .send({ title: 'Updated Title', priority: 1 })
        .expect(200);

      expect(res.body.title).toBe('Updated Title');
      expect(res.body.priority).toBe(1);
    });

    it('should return 404 for updating non-existent task', async () => {
      const res = await request(app)
        .put('/api/v1/tasks/nonexistent')
        .send({ title: 'Nope' })
        .expect(404);

      expect(res.body.error).toBe('Task not found');
    });

    it('should reject empty title', async () => {
      const res = await request(app)
        .put(`/api/v1/tasks/${createdTaskId}`)
        .send({ title: '' })
        .expect(400);

      expect(res.body.error).toBe('Title must be a non-empty string');
    });
  });

  describe('POST /api/v1/tasks/:id/process - Process task', () => {
    it('should transition from pending to processing', async () => {
      const res = await request(app)
        .post(`/api/v1/tasks/${createdTaskId}/process`)
        .expect(200);

      expect(res.body.message).toBe('Task is now processing');
      expect(res.body.task.status).toBe('processing');
    });

    it('should transition from processing to completed', async () => {
      const res = await request(app)
        .post(`/api/v1/tasks/${createdTaskId}/process`)
        .expect(200);

      expect(res.body.message).toBe('Task completed');
      expect(res.body.task.status).toBe('completed');
    });

    it('should reject processing a completed task', async () => {
      const res = await request(app)
        .post(`/api/v1/tasks/${createdTaskId}/process`)
        .expect(400);

      expect(res.body.error).toContain('Cannot process task with status "completed"');
    });

    it('should return 404 for non-existent task', async () => {
      const res = await request(app)
        .post('/api/v1/tasks/nonexistent/process')
        .expect(404);

      expect(res.body.error).toBe('Task not found');
    });
  });

  describe('DELETE /api/v1/tasks/:id - Delete task', () => {
    it('should delete a task', async () => {
      await request(app)
        .delete(`/api/v1/tasks/${createdTaskId}`)
        .expect(204);
    });

    it('should return 404 for deleted task', async () => {
      const res = await request(app)
        .get(`/api/v1/tasks/${createdTaskId}`)
        .expect(404);

      expect(res.body.error).toBe('Task not found');
    });

    it('should return 404 for deleting non-existent task', async () => {
      const res = await request(app)
        .delete('/api/v1/tasks/nonexistent')
        .expect(404);

      expect(res.body.error).toBe('Task not found');
    });
  });

  describe('GET /health - Health check', () => {
    it('should return ok', async () => {
      const res = await request(app)
        .get('/health')
        .expect(200);

      expect(res.body.status).toBe('ok');
    });
  });
});
