const Message = require('../models/Message');
const Task = require('../models/Task');
const Document = require('../models/Document');
const Workspace = require('../models/Workspace');

// @desc    Global search across messages, tasks, and documents
// @route   GET /api/search
// @access  Private
exports.globalSearch = async (req, res) => {
  try {
    const { query, type, workspaceId, limit = 20 } = req.query;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const searchQuery = query.trim();
    const searchLimit = parseInt(limit);

    // Get user's workspaces
    const userWorkspaces = await Workspace.find({
      'members.user': req.user._id
    }).select('_id');

    const workspaceIds = userWorkspaces.map(w => w._id);

    // If specific workspace is provided, filter to that workspace
    const workspaceFilter = workspaceId 
      ? { workspace: workspaceId }
      : { workspace: { $in: workspaceIds } };

    const results = {
      messages: [],
      tasks: [],
      documents: [],
      total: 0
    };

    // Search messages
    if (!type || type === 'messages') {
      const messages = await Message.find({
        ...workspaceFilter,
        $or: [
          { content: { $regex: searchQuery, $options: 'i' } }
        ]
      })
        .populate('sender', 'firstName lastName username')
        .populate('workspace', 'name')
        .sort({ createdAt: -1 })
        .limit(searchLimit);

      results.messages = messages.map(msg => ({
        _id: msg._id,
        type: 'message',
        title: `Message from ${msg.sender.firstName} ${msg.sender.lastName}`,
        content: msg.content,
        workspace: msg.workspace,
        sender: msg.sender,
        createdAt: msg.createdAt,
        link: `/workspace/${msg.workspace._id}/chat`
      }));
    }

    // Search tasks
    if (!type || type === 'tasks') {
      const tasks = await Task.find({
        ...workspaceFilter,
        $or: [
          { title: { $regex: searchQuery, $options: 'i' } },
          { description: { $regex: searchQuery, $options: 'i' } }
        ]
      })
        .populate('workspace', 'name')
        .populate('assignedTo', 'firstName lastName username')
        .populate('createdBy', 'firstName lastName username')
        .sort({ createdAt: -1 })
        .limit(searchLimit);

      results.tasks = tasks.map(task => ({
        _id: task._id,
        type: 'task',
        title: task.title,
        content: task.description || 'No description',
        workspace: task.workspace,
        assignedTo: task.assignedTo,
        createdBy: task.createdBy,
        status: task.status,
        priority: task.priority,
        createdAt: task.createdAt,
        link: `/workspace/${task.workspace._id}/tasks`
      }));
    }

    // Search documents
    if (!type || type === 'documents') {
      const documents = await Document.find({
        ...workspaceFilter,
        $or: [
          { title: { $regex: searchQuery, $options: 'i' } },
          { content: { $regex: searchQuery, $options: 'i' } }
        ]
      })
        .populate('workspace', 'name')
        .populate('createdBy', 'firstName lastName username')
        .sort({ updatedAt: -1 })
        .limit(searchLimit);

      results.documents = documents.map(doc => ({
        _id: doc._id,
        type: 'document',
        title: doc.title,
        content: doc.content ? doc.content.substring(0, 200) : 'No content',
        workspace: doc.workspace,
        createdBy: doc.createdBy,
        updatedAt: doc.updatedAt,
        createdAt: doc.createdAt,
        link: `/workspace/${doc.workspace._id}/documents/${doc._id}`
      }));
    }

    results.total = results.messages.length + results.tasks.length + results.documents.length;

    res.json(results);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ message: 'Error performing search', error: error.message });
  }
};

// @desc    Search within a specific workspace
// @route   GET /api/workspaces/:workspaceId/search
// @access  Private
exports.workspaceSearch = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { query, type, limit = 20 } = req.query;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    // Check if user is a member of the workspace
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({ message: 'Workspace not found' });
    }

    const isMember = workspace.members.some(
      member => member.user.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Not authorized to search this workspace' });
    }

    const searchQuery = query.trim();
    const searchLimit = parseInt(limit);

    const results = {
      messages: [],
      tasks: [],
      documents: [],
      total: 0
    };

    // Search messages
    if (!type || type === 'messages') {
      const messages = await Message.find({
        workspace: workspaceId,
        content: { $regex: searchQuery, $options: 'i' }
      })
        .populate('sender', 'firstName lastName username')
        .sort({ createdAt: -1 })
        .limit(searchLimit);

      results.messages = messages.map(msg => ({
        _id: msg._id,
        type: 'message',
        title: `Message from ${msg.sender.firstName} ${msg.sender.lastName}`,
        content: msg.content,
        sender: msg.sender,
        createdAt: msg.createdAt
      }));
    }

    // Search tasks
    if (!type || type === 'tasks') {
      const tasks = await Task.find({
        workspace: workspaceId,
        $or: [
          { title: { $regex: searchQuery, $options: 'i' } },
          { description: { $regex: searchQuery, $options: 'i' } }
        ]
      })
        .populate('assignedTo', 'firstName lastName username')
        .populate('createdBy', 'firstName lastName username')
        .sort({ createdAt: -1 })
        .limit(searchLimit);

      results.tasks = tasks.map(task => ({
        _id: task._id,
        type: 'task',
        title: task.title,
        content: task.description || 'No description',
        assignedTo: task.assignedTo,
        createdBy: task.createdBy,
        status: task.status,
        priority: task.priority,
        createdAt: task.createdAt
      }));
    }

    // Search documents
    if (!type || type === 'documents') {
      const documents = await Document.find({
        workspace: workspaceId,
        $or: [
          { title: { $regex: searchQuery, $options: 'i' } },
          { content: { $regex: searchQuery, $options: 'i' } }
        ]
      })
        .populate('createdBy', 'firstName lastName username')
        .sort({ updatedAt: -1 })
        .limit(searchLimit);

      results.documents = documents.map(doc => ({
        _id: doc._id,
        type: 'document',
        title: doc.title,
        content: doc.content ? doc.content.substring(0, 200) : 'No content',
        createdBy: doc.createdBy,
        updatedAt: doc.updatedAt,
        createdAt: doc.createdAt
      }));
    }

    results.total = results.messages.length + results.tasks.length + results.documents.length;

    res.json(results);
  } catch (error) {
    console.error('Workspace search error:', error);
    res.status(500).json({ message: 'Error performing search', error: error.message });
  }
};

