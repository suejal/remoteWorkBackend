const express = require('express');
const router = express.Router();
const {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearReadNotifications
} = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Get notifications and unread count
router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);

// Mark as read
router.put('/mark-all-read', markAllAsRead);
router.put('/:id/read', markAsRead);

// Delete notifications
router.delete('/clear-read', clearReadNotifications);
router.delete('/:id', deleteNotification);

module.exports = router;

