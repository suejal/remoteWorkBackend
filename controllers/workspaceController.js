const Workspace = require('../models/Workspace');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const crypto = require('crypto');

// @desc    Create a new workspace
// @route   POST /api/workspaces
// @access  Private
const createWorkspace = asyncHandler(async (req, res) => {
  const { name, description, slug } = req.body;

  // Validation
  if (!name) {
    return res.status(400).json({ message: 'Workspace name is required' });
  }

  // Check if slug already exists
  if (slug) {
    const existingWorkspace = await Workspace.findOne({ slug });
    if (existingWorkspace) {
      return res.status(400).json({ message: 'Workspace slug already exists' });
    }
  }

  // Create workspace
  const workspace = await Workspace.create({
    name,
    description,
    slug: slug || name.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-'),
    owner: req.user._id,
    members: [{
      user: req.user._id,
      role: 'owner',
      joinedAt: new Date()
    }]
  });

  // Add workspace to user's workspaces
  await User.findByIdAndUpdate(req.user._id, {
    $push: {
      workspaces: {
        workspace: workspace._id,
        role: 'owner',
        joinedAt: new Date()
      }
    }
  });

  const populatedWorkspace = await Workspace.findById(workspace._id)
    .populate('owner', 'username email firstName lastName avatar')
    .populate('members.user', 'username email firstName lastName avatar');

  res.status(201).json({
    message: 'Workspace created successfully',
    workspace: populatedWorkspace
  });
});

// @desc    Get all workspaces for current user
// @route   GET /api/workspaces
// @access  Private
const getWorkspaces = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'workspaces.workspace',
    populate: {
      path: 'owner members.user',
      select: 'username email firstName lastName avatar'
    }
  });

  const workspaces = user.workspaces
    .filter(ws => ws.workspace && ws.workspace.isActive)
    .map(ws => ({
      ...ws.workspace.toObject(),
      userRole: ws.role,
      joinedAt: ws.joinedAt
    }));

  res.json({
    count: workspaces.length,
    workspaces
  });
});

// @desc    Get single workspace by ID
// @route   GET /api/workspaces/:workspaceId
// @access  Private
const getWorkspace = asyncHandler(async (req, res) => {
  const workspace = await Workspace.findById(req.params.workspaceId)
    .populate('owner', 'username email firstName lastName avatar')
    .populate('members.user', 'username email firstName lastName avatar')
    .populate('members.invitedBy', 'username email firstName lastName');

  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  // Check if user is a member
  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to access this workspace' });
  }

  const userRole = workspace.getUserRole(req.user._id);

  res.json({
    workspace,
    userRole
  });
});

// @desc    Update workspace
// @route   PUT /api/workspaces/:workspaceId
// @access  Private (Admin only)
const updateWorkspace = asyncHandler(async (req, res) => {
  const { name, description, settings, features, avatar } = req.body;

  const workspace = await Workspace.findById(req.params.workspaceId);

  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  // Check if user is admin
  if (!workspace.isAdmin(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to update this workspace' });
  }

  // Update fields
  if (name) workspace.name = name;
  if (description !== undefined) workspace.description = description;
  if (avatar !== undefined) workspace.avatar = avatar;
  if (settings) workspace.settings = { ...workspace.settings, ...settings };
  if (features) workspace.features = { ...workspace.features, ...features };

  await workspace.save();

  const updatedWorkspace = await Workspace.findById(workspace._id)
    .populate('owner', 'username email firstName lastName avatar')
    .populate('members.user', 'username email firstName lastName avatar');

  res.json({
    message: 'Workspace updated successfully',
    workspace: updatedWorkspace
  });
});

// @desc    Delete workspace
// @route   DELETE /api/workspaces/:workspaceId
// @access  Private (Owner only)
const deleteWorkspace = asyncHandler(async (req, res) => {
  const workspace = await Workspace.findById(req.params.workspaceId);

  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  // Check if user is owner
  if (workspace.owner.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Only workspace owner can delete the workspace' });
  }

  // Remove workspace from all members
  await User.updateMany(
    { 'workspaces.workspace': workspace._id },
    { $pull: { workspaces: { workspace: workspace._id } } }
  );

  // Soft delete by setting isActive to false
  workspace.isActive = false;
  await workspace.save();

  res.json({ message: 'Workspace deleted successfully' });
});

// @desc    Generate invite code
// @route   POST /api/workspaces/:workspaceId/invite-code
// @access  Private (Admin only)
const generateInviteCode = asyncHandler(async (req, res) => {
  const { expiresIn = 7 } = req.body; // Default 7 days

  const workspace = await Workspace.findById(req.params.workspaceId);

  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (!workspace.isAdmin(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to generate invite codes' });
  }

  if (!workspace.settings.allowInvites) {
    return res.status(400).json({ message: 'Invites are disabled for this workspace' });
  }

  // Generate unique invite code
  const inviteCode = crypto.randomBytes(16).toString('hex');
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + expiresIn);

  workspace.inviteCode = inviteCode;
  workspace.inviteCodeExpires = expiresAt;
  await workspace.save();

  res.json({
    message: 'Invite code generated successfully',
    inviteCode,
    expiresAt,
    inviteUrl: `${process.env.CLIENT_URL}/join/${inviteCode}`
  });
});

// @desc    Join workspace with invite code
// @route   POST /api/workspaces/join/:inviteCode
// @access  Private
const joinWorkspaceByCode = asyncHandler(async (req, res) => {
  const { inviteCode } = req.params;

  const workspace = await Workspace.findOne({ inviteCode });

  if (!workspace) {
    return res.status(404).json({ message: 'Invalid invite code' });
  }

  // Check if invite code is expired
  if (workspace.inviteCodeExpires && workspace.inviteCodeExpires < new Date()) {
    return res.status(400).json({ message: 'Invite code has expired' });
  }

  // Check if user is already a member
  if (workspace.isMember(req.user._id)) {
    return res.status(400).json({ message: 'You are already a member of this workspace' });
  }

  // Check member limit
  if (workspace.members.length >= workspace.settings.maxMembers) {
    return res.status(400).json({ message: 'Workspace has reached maximum member limit' });
  }

  // Add user to workspace
  workspace.members.push({
    user: req.user._id,
    role: 'member',
    joinedAt: new Date()
  });
  await workspace.save();

  // Add workspace to user's workspaces
  await User.findByIdAndUpdate(req.user._id, {
    $push: {
      workspaces: {
        workspace: workspace._id,
        role: 'member',
        joinedAt: new Date()
      }
    }
  });

  const populatedWorkspace = await Workspace.findById(workspace._id)
    .populate('owner', 'username email firstName lastName avatar')
    .populate('members.user', 'username email firstName lastName avatar');

  res.json({
    message: 'Successfully joined workspace',
    workspace: populatedWorkspace
  });
});

module.exports = {
  createWorkspace,
  getWorkspaces,
  getWorkspace,
  updateWorkspace,
  deleteWorkspace,
  generateInviteCode,
  joinWorkspaceByCode
};
