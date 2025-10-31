const asyncHandler = require('../utils/asyncHandler');
const Document = require('../models/Document');
const Workspace = require('../models/Workspace');

// @desc    Get all documents in a workspace
// @route   GET /api/workspaces/:workspaceId/documents
// @access  Private (Members only)
const getDocuments = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { folder, tags, search } = req.query;

  // Check if user is a member of the workspace
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to access this workspace' });
  }

  // Build query
  const query = { workspace: workspaceId, isArchived: false };
  
  if (folder) {
    query.folder = folder === 'null' ? null : folder;
  }
  
  if (tags) {
    query.tags = { $in: Array.isArray(tags) ? tags : [tags] };
  }
  
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { tags: { $regex: search, $options: 'i' } }
    ];
  }

  const documents = await Document.find(query)
    .populate('creator', 'username firstName lastName avatar')
    .populate('lastEditedBy', 'username firstName lastName avatar')
    .populate('collaborators.user', 'username firstName lastName avatar')
    .sort({ lastEditedAt: -1 });

  res.json(documents);
});

// @desc    Get single document
// @route   GET /api/workspaces/:workspaceId/documents/:documentId
// @access  Private (Members with access)
const getDocument = asyncHandler(async (req, res) => {
  const { workspaceId, documentId } = req.params;

  const document = await Document.findById(documentId)
    .populate('creator', 'username firstName lastName avatar')
    .populate('lastEditedBy', 'username firstName lastName avatar')
    .populate('collaborators.user', 'username firstName lastName avatar');

  if (!document) {
    return res.status(404).json({ message: 'Document not found' });
  }

  if (document.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Document does not belong to this workspace' });
  }

  // Check if user has access
  if (!document.hasAccess(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to access this document' });
  }

  res.json(document);
});

// @desc    Create a new document
// @route   POST /api/workspaces/:workspaceId/documents
// @access  Private (Members only)
const createDocument = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;
  const { title, content, tags, folder, isPublic } = req.body;

  // Validation
  if (!title || title.trim().length === 0) {
    return res.status(400).json({ message: 'Document title is required' });
  }

  // Check if user is a member of the workspace
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to access this workspace' });
  }

  const document = await Document.create({
    title: title.trim(),
    content: content || {},
    workspace: workspaceId,
    creator: req.user._id,
    lastEditedBy: req.user._id,
    tags: tags || [],
    folder: folder || null,
    isPublic: isPublic || false
  });

  await document.populate('creator', 'username firstName lastName avatar');
  await document.populate('lastEditedBy', 'username firstName lastName avatar');

  res.status(201).json(document);
});

// @desc    Update document
// @route   PUT /api/workspaces/:workspaceId/documents/:documentId
// @access  Private (Write permission required)
const updateDocument = asyncHandler(async (req, res) => {
  const { workspaceId, documentId } = req.params;
  const { title, content, tags, folder, isPublic } = req.body;

  const document = await Document.findById(documentId);

  if (!document) {
    return res.status(404).json({ message: 'Document not found' });
  }

  if (document.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Document does not belong to this workspace' });
  }

  // Check if user has write permission
  const permission = document.getUserPermission(req.user._id);
  if (!permission || permission === 'read') {
    return res.status(403).json({ message: 'Not authorized to edit this document' });
  }

  // Update fields
  if (title !== undefined) document.title = title.trim();
  if (content !== undefined) document.content = content;
  if (tags !== undefined) document.tags = tags;
  if (folder !== undefined) document.folder = folder;
  if (isPublic !== undefined && permission === 'admin') {
    document.isPublic = isPublic;
  }

  document.lastEditedBy = req.user._id;
  await document.save();

  await document.populate('creator', 'username firstName lastName avatar');
  await document.populate('lastEditedBy', 'username firstName lastName avatar');
  await document.populate('collaborators.user', 'username firstName lastName avatar');

  res.json(document);
});

// @desc    Delete document (archive)
// @route   DELETE /api/workspaces/:workspaceId/documents/:documentId
// @access  Private (Admin permission required)
const deleteDocument = asyncHandler(async (req, res) => {
  const { workspaceId, documentId } = req.params;

  const document = await Document.findById(documentId);

  if (!document) {
    return res.status(404).json({ message: 'Document not found' });
  }

  if (document.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Document does not belong to this workspace' });
  }

  // Check if user has admin permission
  const permission = document.getUserPermission(req.user._id);
  if (permission !== 'admin') {
    return res.status(403).json({ message: 'Not authorized to delete this document' });
  }

  document.isArchived = true;
  await document.save();

  res.json({ message: 'Document archived successfully' });
});

// @desc    Add collaborator to document
// @route   POST /api/workspaces/:workspaceId/documents/:documentId/collaborators
// @access  Private (Admin permission required)
const addCollaborator = asyncHandler(async (req, res) => {
  const { workspaceId, documentId } = req.params;
  const { userId, permission } = req.body;

  if (!userId || !permission) {
    return res.status(400).json({ message: 'User ID and permission are required' });
  }

  if (!['read', 'write', 'admin'].includes(permission)) {
    return res.status(400).json({ message: 'Invalid permission level' });
  }

  const document = await Document.findById(documentId);

  if (!document) {
    return res.status(404).json({ message: 'Document not found' });
  }

  if (document.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Document does not belong to this workspace' });
  }

  // Check if user has admin permission
  const userPermission = document.getUserPermission(req.user._id);
  if (userPermission !== 'admin') {
    return res.status(403).json({ message: 'Not authorized to manage collaborators' });
  }

  // Check if user is already a collaborator
  const existingCollaborator = document.collaborators.find(
    collab => collab.user.toString() === userId
  );

  if (existingCollaborator) {
    existingCollaborator.permission = permission;
  } else {
    document.collaborators.push({
      user: userId,
      permission,
      addedAt: new Date()
    });
  }

  await document.save();
  await document.populate('collaborators.user', 'username firstName lastName avatar');

  res.json(document);
});

// @desc    Remove collaborator from document
// @route   DELETE /api/workspaces/:workspaceId/documents/:documentId/collaborators/:userId
// @access  Private (Admin permission required)
const removeCollaborator = asyncHandler(async (req, res) => {
  const { workspaceId, documentId, userId } = req.params;

  const document = await Document.findById(documentId);

  if (!document) {
    return res.status(404).json({ message: 'Document not found' });
  }

  if (document.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Document does not belong to this workspace' });
  }

  // Check if user has admin permission
  const userPermission = document.getUserPermission(req.user._id);
  if (userPermission !== 'admin') {
    return res.status(403).json({ message: 'Not authorized to manage collaborators' });
  }

  // Remove collaborator
  document.collaborators = document.collaborators.filter(
    collab => collab.user.toString() !== userId
  );

  await document.save();
  await document.populate('collaborators.user', 'username firstName lastName avatar');

  res.json(document);
});

// @desc    Toggle favorite status
// @route   POST /api/workspaces/:workspaceId/documents/:documentId/favorite
// @access  Private (Members with access)
const toggleFavorite = asyncHandler(async (req, res) => {
  const { workspaceId, documentId } = req.params;

  const document = await Document.findById(documentId);

  if (!document) {
    return res.status(404).json({ message: 'Document not found' });
  }

  if (document.workspace.toString() !== workspaceId) {
    return res.status(400).json({ message: 'Document does not belong to this workspace' });
  }

  // Check if user has access
  if (!document.hasAccess(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to access this document' });
  }

  const isFavorite = document.isFavorite.includes(req.user._id);

  if (isFavorite) {
    document.isFavorite = document.isFavorite.filter(
      id => id.toString() !== req.user._id.toString()
    );
  } else {
    document.isFavorite.push(req.user._id);
  }

  await document.save();

  res.json({ isFavorite: !isFavorite });
});

module.exports = {
  getDocuments,
  getDocument,
  createDocument,
  updateDocument,
  deleteDocument,
  addCollaborator,
  removeCollaborator,
  toggleFavorite
};

