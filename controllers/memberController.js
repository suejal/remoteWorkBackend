const Workspace = require('../models/Workspace');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get all members of a workspace
// @route   GET /api/workspaces/:workspaceId/members
// @access  Private (Members only)
const getMembers = asyncHandler(async (req, res) => {
  const workspace = await Workspace.findById(req.params.workspaceId)
    .populate('members.user', 'username email firstName lastName avatar isActive lastLogin')
    .populate('members.invitedBy', 'username email firstName lastName');

  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (!workspace.isMember(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to view members' });
  }

  res.json({
    count: workspace.members.length,
    members: workspace.members
  });
});

// @desc    Invite user to workspace by email
// @route   POST /api/workspaces/:workspaceId/members/invite
// @access  Private (Admin only)
const inviteMember = asyncHandler(async (req, res) => {
  const { email, role = 'member' } = req.body;

  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  const workspace = await Workspace.findById(req.params.workspaceId);

  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (!workspace.isAdmin(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to invite members' });
  }

  if (!workspace.settings.allowInvites) {
    return res.status(400).json({ message: 'Invites are disabled for this workspace' });
  }

  // Find user by email
  const userToInvite = await User.findOne({ email: email.toLowerCase() });

  if (!userToInvite) {
    return res.status(404).json({ message: 'User not found with this email' });
  }

  // Check if user is already a member
  if (workspace.isMember(userToInvite._id)) {
    return res.status(400).json({ message: 'User is already a member of this workspace' });
  }

  // Check member limit
  if (workspace.members.length >= workspace.settings.maxMembers) {
    return res.status(400).json({ message: 'Workspace has reached maximum member limit' });
  }

  // Validate role
  if (!['member', 'admin'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role. Must be "member" or "admin"' });
  }

  // Add user to workspace
  workspace.members.push({
    user: userToInvite._id,
    role,
    joinedAt: new Date(),
    invitedBy: req.user._id
  });
  await workspace.save();

  // Add workspace to user's workspaces
  await User.findByIdAndUpdate(userToInvite._id, {
    $push: {
      workspaces: {
        workspace: workspace._id,
        role,
        joinedAt: new Date()
      }
    }
  });

  const updatedWorkspace = await Workspace.findById(workspace._id)
    .populate('members.user', 'username email firstName lastName avatar')
    .populate('members.invitedBy', 'username email firstName lastName');

  res.json({
    message: 'User invited successfully',
    workspace: updatedWorkspace
  });
});

// @desc    Update member role
// @route   PUT /api/workspaces/:workspaceId/members/:userId
// @access  Private (Admin only)
const updateMemberRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  const { workspaceId, userId } = req.params;

  if (!role) {
    return res.status(400).json({ message: 'Role is required' });
  }

  if (!['member', 'admin'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role. Must be "member" or "admin"' });
  }

  const workspace = await Workspace.findById(workspaceId);

  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  if (!workspace.isAdmin(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized to update member roles' });
  }

  // Cannot change owner role
  if (workspace.owner.toString() === userId) {
    return res.status(400).json({ message: 'Cannot change owner role' });
  }

  // Find member
  const memberIndex = workspace.members.findIndex(
    m => m.user.toString() === userId
  );

  if (memberIndex === -1) {
    return res.status(404).json({ message: 'User is not a member of this workspace' });
  }

  // Update role
  workspace.members[memberIndex].role = role;
  await workspace.save();

  // Update user's workspace role
  await User.updateOne(
    { _id: userId, 'workspaces.workspace': workspaceId },
    { $set: { 'workspaces.$.role': role } }
  );

  const updatedWorkspace = await Workspace.findById(workspaceId)
    .populate('members.user', 'username email firstName lastName avatar')
    .populate('members.invitedBy', 'username email firstName lastName');

  res.json({
    message: 'Member role updated successfully',
    workspace: updatedWorkspace
  });
});

// @desc    Remove member from workspace
// @route   DELETE /api/workspaces/:workspaceId/members/:userId
// @access  Private (Admin only or self)
const removeMember = asyncHandler(async (req, res) => {
  const { workspaceId, userId } = req.params;

  const workspace = await Workspace.findById(workspaceId);

  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  // Check if user is admin or removing themselves
  const isAdmin = workspace.isAdmin(req.user._id);
  const isSelf = req.user._id.toString() === userId;

  if (!isAdmin && !isSelf) {
    return res.status(403).json({ message: 'Not authorized to remove members' });
  }

  // Cannot remove owner
  if (workspace.owner.toString() === userId) {
    return res.status(400).json({ message: 'Cannot remove workspace owner' });
  }

  // Find member
  const memberIndex = workspace.members.findIndex(
    m => m.user.toString() === userId
  );

  if (memberIndex === -1) {
    return res.status(404).json({ message: 'User is not a member of this workspace' });
  }

  // Remove member
  workspace.members.splice(memberIndex, 1);
  await workspace.save();

  // Remove workspace from user's workspaces
  await User.findByIdAndUpdate(userId, {
    $pull: { workspaces: { workspace: workspaceId } }
  });

  res.json({
    message: isSelf ? 'Left workspace successfully' : 'Member removed successfully'
  });
});

// @desc    Leave workspace
// @route   POST /api/workspaces/:workspaceId/leave
// @access  Private
const leaveWorkspace = asyncHandler(async (req, res) => {
  const { workspaceId } = req.params;

  const workspace = await Workspace.findById(workspaceId);

  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  // Cannot leave if owner
  if (workspace.owner.toString() === req.user._id.toString()) {
    return res.status(400).json({ 
      message: 'Workspace owner cannot leave. Transfer ownership or delete the workspace instead.' 
    });
  }

  // Check if user is a member
  if (!workspace.isMember(req.user._id)) {
    return res.status(400).json({ message: 'You are not a member of this workspace' });
  }

  // Remove member
  workspace.members = workspace.members.filter(
    m => m.user.toString() !== req.user._id.toString()
  );
  await workspace.save();

  // Remove workspace from user's workspaces
  await User.findByIdAndUpdate(req.user._id, {
    $pull: { workspaces: { workspace: workspaceId } }
  });

  res.json({ message: 'Left workspace successfully' });
});

// @desc    Transfer workspace ownership
// @route   POST /api/workspaces/:workspaceId/transfer
// @access  Private (Owner only)
const transferOwnership = asyncHandler(async (req, res) => {
  const { newOwnerId } = req.body;
  const { workspaceId } = req.params;

  if (!newOwnerId) {
    return res.status(400).json({ message: 'New owner ID is required' });
  }

  const workspace = await Workspace.findById(workspaceId);

  if (!workspace) {
    return res.status(404).json({ message: 'Workspace not found' });
  }

  // Check if user is owner
  if (workspace.owner.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Only workspace owner can transfer ownership' });
  }

  // Check if new owner is a member
  if (!workspace.isMember(newOwnerId)) {
    return res.status(400).json({ message: 'New owner must be a member of the workspace' });
  }

  // Update old owner to admin
  const oldOwnerIndex = workspace.members.findIndex(
    m => m.user.toString() === req.user._id.toString()
  );
  if (oldOwnerIndex !== -1) {
    workspace.members[oldOwnerIndex].role = 'admin';
  }

  // Update new owner
  const newOwnerIndex = workspace.members.findIndex(
    m => m.user.toString() === newOwnerId
  );
  if (newOwnerIndex !== -1) {
    workspace.members[newOwnerIndex].role = 'owner';
  }

  workspace.owner = newOwnerId;
  await workspace.save();

  // Update user workspaces
  await User.updateOne(
    { _id: req.user._id, 'workspaces.workspace': workspaceId },
    { $set: { 'workspaces.$.role': 'admin' } }
  );

  await User.updateOne(
    { _id: newOwnerId, 'workspaces.workspace': workspaceId },
    { $set: { 'workspaces.$.role': 'owner' } }
  );

  const updatedWorkspace = await Workspace.findById(workspaceId)
    .populate('owner', 'username email firstName lastName avatar')
    .populate('members.user', 'username email firstName lastName avatar');

  res.json({
    message: 'Ownership transferred successfully',
    workspace: updatedWorkspace
  });
});

module.exports = {
  getMembers,
  inviteMember,
  updateMemberRole,
  removeMember,
  leaveWorkspace,
  transferOwnership
};
