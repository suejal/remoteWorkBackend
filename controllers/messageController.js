const Message = require('../models/Message');
const Workspace = require('../models/Workspace');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get messages for a workspace channel
// @route   GET /api/workspaces/:workspaceId/messages
// @access  Private (Members only)
const getMessages = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { channel = 'general', limit = 50, before } = req.query;

  // Check if user is a member of the workspace
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to access this workspace' });
  }

  // Build query
  const query = {
    workspace: workspaceId,
    channel,
    isDeleted: false
  };

  if (before) {
    query.createdAt = { $lt: new Date(before) };
  }

  const messages = await Message.find(query)
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .populate('author', 'username firstName lastName avatar')
    .populate('replyTo', 'content author')
    .populate('mentions', 'username firstName lastName');

  res.json(messages.reverse());
});

// @desc    Send a message
// @route   POST /api/workspaces/:workspaceId/messages
// @access  Private (Members only)
const sendMessage = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { content, channel = 'general', type = 'text', replyTo, mentions } = req.body;

  // Validation
  if (!content || content.trim().length === 0) {
    return res.status(400).json({ message: 'Message content is required' });
  }

  // Check if user is a member of the workspace
  const workspace = await Workspace.findById(workspaceId).select('members');
  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to send messages in this workspace' });
  }

  // Create message
  const message = await Message.create({
    content: content.trim(),
    author: req.user._id,
    workspace: workspaceId,
    channel,
    type,
    replyTo: replyTo || null,
    mentions: mentions || []
  });

  // Populate author info
  await message.populate('author', 'username firstName lastName avatar');
  if (replyTo) {
    await message.populate('replyTo', 'content author');
  }
  if (mentions && mentions.length > 0) {
    await message.populate('mentions', 'username firstName lastName');
  }

  res.status(201).json(message);
});

// @desc    Edit a message
// @route   PUT /api/workspaces/:workspaceId/messages/:messageId
// @access  Private (Author only)
const editMessage = asyncHandler(async (req, res) => {
  const { workspaceId, messageId } = req.params;
  const { content } = req.body;

  // Validation
  if (!content || content.trim().length === 0) {
    return res.status(400).json({ message: 'Message content is required' });
  }

  const message = await Message.findById(messageId);
  if (!message) {
    return res.status(404).json({ message: 'Message not found' });
  }

  // Check if user is the author
  if (message.author.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized to edit this message' });
  }

  // Check if message belongs to workspace
  if (message.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Message does not belong to this workspace' });
  }

  // Update message
  message.content = content.trim();
  message.isEdited = true;
  message.editedAt = new Date();
  await message.save();

  await message.populate('author', 'username firstName lastName avatar');

  res.json(message);
});

// @desc    Delete a message
// @route   DELETE /api/workspaces/:workspaceId/messages/:messageId
// @access  Private (Author or Admin)
const deleteMessage = asyncHandler(async (req, res) => {
  const { workspaceId, messageId } = req.params;

  const message = await Message.findById(messageId);
  if (!message) {
    return res.status(404).json({ message: 'Message not found' });
  }

  // Check if message belongs to workspace
  if (message.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Message does not belong to this workspace' });
  }

  const workspace = await Workspace.findById(workspaceId).select('members');

  // Check if user is the author or admin
  const isAuthor = message.author.toString() === req.user._id.toString();
  const isAdmin = workspace.isAdmin(req.user._id);

  if (!isAuthor && !isAdmin) {
    return res.status(403).json({ message: 'Not authorized to delete this message' });
  }

  // Soft delete
  message.isDeleted = true;
  message.deletedAt = new Date();
  await message.save();

  res.json({ message: 'Message deleted successfully' });
});

// @desc    Add reaction to a message
// @route   POST /api/workspaces/:workspaceId/messages/:messageId/reactions
// @access  Private (Members only)
const addReaction = asyncHandler(async (req, res) => {
  const { workspaceId, messageId } = req.params;
  const { emoji } = req.body;

  if (!emoji) {
    return res.status(400).json({ message: 'Emoji is required' });
  }

  const message = await Message.findById(messageId);
  if (!message) {
    return res.status(404).json({ message: 'Message not found' });
  }

  // Check if message belongs to workspace
  if (message.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Message does not belong to this workspace' });
  }

  // Check if user is a member
  const workspace = await Workspace.findById(workspaceId).select('members');
  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized' });
  }

  message.addReaction(emoji, req.user._id);
  await message.save();

  res.json(message);
});

// @desc    Remove reaction from a message
// @route   DELETE /api/workspaces/:workspaceId/messages/:messageId/reactions
// @access  Private (Members only)
const removeReaction = asyncHandler(async (req, res) => {
  const { workspaceId, messageId } = req.params;
  const { emoji } = req.body;

  if (!emoji) {
    return res.status(400).json({ message: 'Emoji is required' });
  }

  const message = await Message.findById(messageId);
  if (!message) {
    return res.status(404).json({ message: 'Message not found' });
  }

  // Check if message belongs to workspace
  if (message.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Message does not belong to this workspace' });
  }

  message.removeReaction(emoji, req.user._id);
  await message.save();

  res.json(message);
});

// @desc    Mark messages as read
// @route   POST /api/workspaces/:workspaceId/messages/read
// @access  Private (Members only)
const markAsRead = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { messageIds } = req.body;

  if (!messageIds || !Array.isArray(messageIds)) {
    return res.status(400).json({ message: 'Message IDs array is required' });
  }

  // Check if user is a member
  const workspace = await Workspace.findById(workspaceId).select('members');
  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized' });
  }

  // Update messages
  await Message.updateMany(
    {
      _id: { $in: messageIds },
      workspace: workspaceId,
      'readBy.user': { $ne: req.user._id }
    },
    {
      $push: {
        readBy: {
          user: req.user._id,
          readAt: new Date()
        }
      }
    }
  );

  res.json({ message: 'Messages marked as read' });
});

module.exports = {
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  addReaction,
  removeReaction,
  markAsRead
};

