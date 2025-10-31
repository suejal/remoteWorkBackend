const Task = require('../models/Task');
const TaskList = require('../models/TaskList');

describe('Task Model Tests', () => {
  describe('Task Validation', () => {
    test('should require title', () => {
      const task = new Task({
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013'
      });

      const error = task.validateSync();
      expect(error.errors.title).toBeDefined();
    });

    test('should require workspace', () => {
      const task = new Task({
        title: 'Test task',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013'
      });

      const error = task.validateSync();
      expect(error.errors.workspace).toBeDefined();
    });

    test('should require list', () => {
      const task = new Task({
        title: 'Test task',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439013'
      });

      const error = task.validateSync();
      expect(error.errors.list).toBeDefined();
    });

    test('should require creator', () => {
      const task = new Task({
        title: 'Test task',
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012'
      });

      const error = task.validateSync();
      expect(error.errors.creator).toBeDefined();
    });

    test('should have default status as todo', () => {
      const task = new Task({
        title: 'Test task',
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013'
      });

      expect(task.status).toBe('todo');
    });

    test('should have default priority as medium', () => {
      const task = new Task({
        title: 'Test task',
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013'
      });

      expect(task.priority).toBe('medium');
    });

    test('should accept valid status values', () => {
      const statuses = ['todo', 'in-progress', 'review', 'done'];
      
      statuses.forEach(status => {
        const task = new Task({
          title: 'Test task',
          workspace: '507f1f77bcf86cd799439011',
          list: '507f1f77bcf86cd799439012',
          creator: '507f1f77bcf86cd799439013',
          status
        });

        const error = task.validateSync();
        expect(error).toBeUndefined();
      });
    });

    test('should reject invalid status', () => {
      const task = new Task({
        title: 'Test task',
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013',
        status: 'invalid'
      });

      const error = task.validateSync();
      expect(error.errors.status).toBeDefined();
    });

    test('should accept valid priority values', () => {
      const priorities = ['low', 'medium', 'high', 'urgent'];
      
      priorities.forEach(priority => {
        const task = new Task({
          title: 'Test task',
          workspace: '507f1f77bcf86cd799439011',
          list: '507f1f77bcf86cd799439012',
          creator: '507f1f77bcf86cd799439013',
          priority
        });

        const error = task.validateSync();
        expect(error).toBeUndefined();
      });
    });

    test('should reject invalid priority', () => {
      const task = new Task({
        title: 'Test task',
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013',
        priority: 'invalid'
      });

      const error = task.validateSync();
      expect(error.errors.priority).toBeDefined();
    });

    test('should enforce max title length', () => {
      const longTitle = 'a'.repeat(201);
      const task = new Task({
        title: longTitle,
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013'
      });

      const error = task.validateSync();
      expect(error.errors.title).toBeDefined();
    });

    test('should enforce max description length', () => {
      const longDescription = 'a'.repeat(2001);
      const task = new Task({
        title: 'Test task',
        description: longDescription,
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013'
      });

      const error = task.validateSync();
      expect(error.errors.description).toBeDefined();
    });
  });

  describe('Task Virtuals', () => {
    test('completionPercentage should return 0 for empty checklist', () => {
      const task = new Task({
        title: 'Test task',
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013',
        checklist: []
      });

      expect(task.completionPercentage).toBe(0);
    });

    test('completionPercentage should calculate correctly', () => {
      const task = new Task({
        title: 'Test task',
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013',
        checklist: [
          { text: 'Item 1', completed: true },
          { text: 'Item 2', completed: false },
          { text: 'Item 3', completed: true },
          { text: 'Item 4', completed: true }
        ]
      });

      expect(task.completionPercentage).toBe(75);
    });

    test('isOverdue should return falsy for tasks without due date', () => {
      const task = new Task({
        title: 'Test task',
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013'
      });

      expect(task.isOverdue).toBeFalsy();
    });

    test('isOverdue should return true for past due date', () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);

      const task = new Task({
        title: 'Test task',
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013',
        dueDate: pastDate,
        status: 'todo'
      });

      expect(task.isOverdue).toBe(true);
    });

    test('isOverdue should return false for completed tasks', () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);

      const task = new Task({
        title: 'Test task',
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013',
        dueDate: pastDate,
        status: 'done'
      });

      expect(task.isOverdue).toBe(false);
    });
  });

  describe('Task Defaults', () => {
    test('should set isArchived to false by default', () => {
      const task = new Task({
        title: 'Test task',
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013'
      });

      expect(task.isArchived).toBe(false);
    });

    test('should initialize empty arrays', () => {
      const task = new Task({
        title: 'Test task',
        workspace: '507f1f77bcf86cd799439011',
        list: '507f1f77bcf86cd799439012',
        creator: '507f1f77bcf86cd799439013'
      });

      expect(task.assignees).toEqual([]);
      expect(task.labels).toEqual([]);
      expect(task.attachments).toEqual([]);
      expect(task.comments).toEqual([]);
      expect(task.checklist).toEqual([]);
    });
  });
});

describe('TaskList Model Tests', () => {
  describe('TaskList Validation', () => {
    test('should require name', () => {
      const taskList = new TaskList({
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012'
      });

      const error = taskList.validateSync();
      expect(error.errors.name).toBeDefined();
    });

    test('should require workspace', () => {
      const taskList = new TaskList({
        name: 'To Do',
        creator: '507f1f77bcf86cd799439012'
      });

      const error = taskList.validateSync();
      expect(error.errors.workspace).toBeDefined();
    });

    test('should require creator', () => {
      const taskList = new TaskList({
        name: 'To Do',
        workspace: '507f1f77bcf86cd799439011'
      });

      const error = taskList.validateSync();
      expect(error.errors.creator).toBeDefined();
    });

    test('should have default color', () => {
      const taskList = new TaskList({
        name: 'To Do',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012'
      });

      expect(taskList.color).toBe('#3B82F6');
    });

    test('should validate hex color format', () => {
      const taskList = new TaskList({
        name: 'To Do',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012',
        color: 'invalid'
      });

      const error = taskList.validateSync();
      expect(error.errors.color).toBeDefined();
    });

    test('should accept valid hex color', () => {
      const taskList = new TaskList({
        name: 'To Do',
        workspace: '507f1f77bcf86cd799439011',
        creator: '507f1f77bcf86cd799439012',
        color: '#FF5733'
      });

      const error = taskList.validateSync();
      expect(error).toBeUndefined();
    });
  });
});

