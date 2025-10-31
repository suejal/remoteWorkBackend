const Task = require('../models/Task');
const TaskList = require('../models/TaskList');
const Workspace = require('../models/Workspace');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get all tasks for a workspace
// @route   GET /api/workspaces/:workspaceId/tasks
// @access  Private (Members only)
const getTasks = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { listId, status, assignee } = req.query;

  // Check if user is a member of the workspace
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to access this workspace' });
  }

  const query = { workspace: workspaceId, isArchived: false };
  if (listId) query.list = listId;
  if (status) query.status = status;
  if (assignee) query.assignees = assignee;

  const tasks = await Task.find(query)
    .populate('creator', 'username firstName lastName avatar')
    .populate('assignees', 'username firstName lastName avatar')
    .populate('list', 'name color')
    .sort({ position: 1 });

  res.json(tasks);
});

// @desc    Get single task
// @route   GET /api/workspaces/:workspaceId/tasks/:taskId
// @access  Private (Members only)
const getTask = asyncHandler(async (req, res) => {
  const { workspaceId, taskId } = req.params;

  const task = await Task.findById(taskId)
    .populate('creator', 'username firstName lastName avatar')
    .populate('assignees', 'username firstName lastName avatar')
    .populate('list', 'name color')
    .populate('comments.author', 'username firstName lastName avatar');

  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  if (task.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Task does not belong to this workspace' });
  }

  // Check if user is a member
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized' });
  }

  res.json(task);
});

// @desc    Create a new task
// @route   POST /api/workspaces/:workspaceId/tasks
// @access  Private (Members only)
const createTask = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { title, description, listId, assignees, priority, dueDate, labels } = req.body;

  // Validation
  if (!title || title.trim().length === 0) {
    return res.status(400).json({ message: 'Task title is required' });
  }

  if (!listId) {
    return res.status(400).json({ message: 'List ID is required' });
  }

  // Check if user is a member of the workspace
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to access this workspace' });
  }

  // Verify list exists and belongs to workspace
  const taskList = await TaskList.findById(listId);
  if (!taskList || taskList.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Invalid list ID' });
  }

  // Get the highest position in the list
  const lastTask = await Task.findOne({ list: listId })
    .sort({ position: -1 });
  const position = lastTask ? lastTask.position + 1 : 0;

  const task = await Task.create({
    title,
    description,
    workspace: workspaceId,
    list: listId,
    creator: req.user._id,
    assignees: assignees || [],
    priority: priority || 'medium',
    dueDate,
    labels: labels || [],
    position
  });

  const populatedTask = await Task.findById(task._id)
    .populate('creator', 'username firstName lastName avatar')
    .populate('assignees', 'username firstName lastName avatar')
    .populate('list', 'name color');

  res.status(201).json({
    message: 'Task created successfully',
    task: populatedTask
  });
});

// @desc    Update a task
// @route   PUT /api/workspaces/:workspaceId/tasks/:taskId
// @access  Private (Members only)
const updateTask = asyncHandler(async (req, res) => {
  const { workspaceId, taskId } = req.params;
  const updates = req.body;

  const task = await Task.findById(taskId);
  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  if (task.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Task does not belong to this workspace' });
  }

  // Check if user is a member
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized' });
  }

  // Update allowed fields
  const allowedFields = ['title', 'description', 'status', 'priority', 'dueDate', 'startDate', 
                         'assignees', 'labels', 'estimatedHours', 'actualHours', 'list', 'position'];
  
  allowedFields.forEach(field => {
    if (updates[field] !== undefined) {
      task[field] = updates[field];
    }
  });

  await task.save();

  const populatedTask = await Task.findById(task._id)
    .populate('creator', 'username firstName lastName avatar')
    .populate('assignees', 'username firstName lastName avatar')
    .populate('list', 'name color');

  res.json({
    message: 'Task updated successfully',
    task: populatedTask
  });
});

// @desc    Delete a task
// @route   DELETE /api/workspaces/:workspaceId/tasks/:taskId
// @access  Private (Creator or Admin)
const deleteTask = asyncHandler(async (req, res) => {
  const { workspaceId, taskId } = req.params;

  const task = await Task.findById(taskId);
  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  if (task.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Task does not belong to this workspace' });
  }

  // Check if user is creator or admin
  const workspace = await Workspace.findById(workspaceId);
  const isCreator = task.creator.toString() === req.user._id.toString();
  const isAdmin = workspace.isAdmin(req.user._id);

  if (!isCreator && !isAdmin) {
    return res.status(403).json({ message: 'Not authorized. Only task creator or admin can delete.' });
  }

  // Archive instead of delete
  task.isArchived = true;
  await task.save();

  res.json({
    message: 'Task archived successfully'
  });
});

// @desc    Add comment to task
// @route   POST /api/workspaces/:workspaceId/tasks/:taskId/comments
// @access  Private (Members only)
const addComment = asyncHandler(async (req, res) => {
  const { workspaceId, taskId } = req.params;
  const { content } = req.body;

  if (!content || content.trim().length === 0) {
    return res.status(400).json({ message: 'Comment content is required' });
  }

  const task = await Task.findById(taskId);
  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  if (task.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Task does not belong to this workspace' });
  }

  // Check if user is a member
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized' });
  }

  task.comments.push({
    author: req.user._id,
    content,
    createdAt: new Date(),
    updatedAt: new Date()
  });

  await task.save();

  const populatedTask = await Task.findById(task._id)
    .populate('comments.author', 'username firstName lastName avatar');

  res.status(201).json({
    message: 'Comment added successfully',
    comments: populatedTask.comments
  });
});

// @desc    Update checklist item
// @route   PUT /api/workspaces/:workspaceId/tasks/:taskId/checklist/:itemId
// @access  Private (Members only)
const updateChecklistItem = asyncHandler(async (req, res) => {
  const { workspaceId, taskId, itemId } = req.params;
  const { completed } = req.body;

  const task = await Task.findById(taskId);
  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  if (task.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Task does not belong to this workspace' });
  }

  // Check if user is a member
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized' });
  }

  const checklistItem = task.checklist.id(itemId);
  if (!checklistItem) {
    return res.status(404).json({ message: 'Checklist item not found' });
  }

  checklistItem.completed = completed;
  if (completed) {
    checklistItem.completedBy = req.user._id;
    checklistItem.completedAt = new Date();
  } else {
    checklistItem.completedBy = null;
    checklistItem.completedAt = null;
  }

  await task.save();

  res.json({
    message: 'Checklist item updated successfully',
    checklist: task.checklist
  });
});

module.exports = {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  addComment,
  updateChecklistItem
};

