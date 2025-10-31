const TaskList = require('../models/TaskList');
const Workspace = require('../models/Workspace');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get all task lists for a workspace
// @route   GET /api/workspaces/:workspaceId/tasklists
// @access  Private (Members only)
const getTaskLists = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;

  // Check if user is a member of the workspace
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to access this workspace' });
  }

  const taskLists = await TaskList.find({ workspace: workspaceId, isArchived: false })
    .populate('creator', 'username firstName lastName avatar')
    .sort({ position: 1 });

  res.json(taskLists);
});

// @desc    Create a new task list
// @route   POST /api/workspaces/:workspaceId/tasklists
// @access  Private (Members only)
const createTaskList = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { name, color } = req.body;

  // Validation
  if (!name || name.trim().length === 0) {
    return res.status(400).json({ message: 'List name is required' });
  }

  // Check if user is a member of the workspace
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to access this workspace' });
  }

  // Get the highest position
  const lastList = await TaskList.findOne({ workspace: workspaceId })
    .sort({ position: -1 });
  const position = lastList ? lastList.position + 1 : 0;

  const taskList = await TaskList.create({
    name,
    workspace: workspaceId,
    creator: req.user._id,
    position,
    color: color || '#3B82F6'
  });

  const populatedList = await TaskList.findById(taskList._id)
    .populate('creator', 'username firstName lastName avatar');

  res.status(201).json({
    message: 'Task list created successfully',
    taskList: populatedList
  });
});

// @desc    Update a task list
// @route   PUT /api/workspaces/:workspaceId/tasklists/:listId
// @access  Private (Members only)
const updateTaskList = asyncHandler(async (req, res) => {
  const { workspaceId, listId } = req.params;
  const { name, color, position } = req.body;

  const taskList = await TaskList.findById(listId);
  if (!taskList) {
    return res.status(404).json({ message: 'Task list not found' });
  }

  if (taskList.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Task list does not belong to this workspace' });
  }

  // Check if user is a member of the workspace
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized' });
  }

  if (name !== undefined) taskList.name = name;
  if (color !== undefined) taskList.color = color;
  if (position !== undefined) taskList.position = position;

  await taskList.save();

  const populatedList = await TaskList.findById(taskList._id)
    .populate('creator', 'username firstName lastName avatar');

  res.json({
    message: 'Task list updated successfully',
    taskList: populatedList
  });
});

// @desc    Delete a task list
// @route   DELETE /api/workspaces/:workspaceId/tasklists/:listId
// @access  Private (Admin only)
const deleteTaskList = asyncHandler(async (req, res) => {
  const { workspaceId, listId } = req.params;

  const taskList = await TaskList.findById(listId);
  if (!taskList) {
    return res.status(404).json({ message: 'Task list not found' });
  }

  if (taskList.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Task list does not belong to this workspace' });
  }

  // Check if user is admin
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace.isAdmin(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized. Admin access required.' });
  }

  // Archive instead of delete
  taskList.isArchived = true;
  await taskList.save();

  res.json({
    message: 'Task list archived successfully'
  });
});

// @desc    Reorder task lists
// @route   PUT /api/workspaces/:workspaceId/tasklists/reorder
// @access  Private (Members only)
const reorderTaskLists = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { listIds } = req.body; // Array of list IDs in new order

  if (!Array.isArray(listIds)) {
    return res.status(400).json({ message: 'listIds must be an array' });
  }

  // Check if user is a member of the workspace
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized' });
  }

  // Update positions
  const updatePromises = listIds.map((listId, index) => 
    TaskList.findByIdAndUpdate(listId, { position: index })
  );

  await Promise.all(updatePromises);

  const taskLists = await TaskList.find({ workspace: workspaceId, isArchived: false })
    .populate('creator', 'username firstName lastName avatar')
    .sort({ position: 1 });

  res.json({
    message: 'Task lists reordered successfully',
    taskLists
  });
});

module.exports = {
  getTaskLists,
  createTaskList,
  updateTaskList,
  deleteTaskList,
  reorderTaskLists
};

