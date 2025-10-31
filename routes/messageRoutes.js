const express = require('express');
const router = express.Router({ mergeParams: true }); // mergeParams to access workspaceId
const { protect } = require('../middleware/auth');
const {
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  addReaction,
  removeReaction,
  markAsRead
} = require('../controllers/messageController');

// All routes are protected
router.use(protect);

// Message routes
router.route('/')
  .get(getMessages)
  .post(sendMessage);

router.route('/read')
  .post(markAsRead);

router.route('/:messageId')
  .put(editMessage)
  .delete(deleteMessage);

router.route('/:messageId/reactions')
  .post(addReaction)
  .delete(removeReaction);

module.exports = router;

