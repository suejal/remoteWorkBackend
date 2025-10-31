const express = require('express');
const {
  createWorkspace,
  getWorkspaces,
  getWorkspace,
  updateWorkspace,
  deleteWorkspace,
  generateInviteCode,
  joinWorkspaceByCode
} = require('../controllers/workspaceController');
const {
  getMembers,
  inviteMember,
  updateMemberRole,
  removeMember,
  leaveWorkspace,
  transferOwnership
} = require('../controllers/memberController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Workspace routes
router.post('/', protect, createWorkspace);
router.get('/', protect, getWorkspaces);
router.get('/:workspaceId', protect, getWorkspace);
router.put('/:workspaceId', protect, updateWorkspace);
router.delete('/:workspaceId', protect, deleteWorkspace);

// Invite code routes
router.post('/:workspaceId/invite-code', protect, generateInviteCode);
router.post('/join/:inviteCode', protect, joinWorkspaceByCode);

// Member management routes
router.get('/:workspaceId/members', protect, getMembers);
router.post('/:workspaceId/members/invite', protect, inviteMember);
router.put('/:workspaceId/members/:userId', protect, updateMemberRole);
router.delete('/:workspaceId/members/:userId', protect, removeMember);
router.post('/:workspaceId/leave', protect, leaveWorkspace);
router.post('/:workspaceId/transfer', protect, transferOwnership);

module.exports = router;
