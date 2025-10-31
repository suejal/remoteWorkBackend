const Notification = require('../models/Notification');

module.exports = (io, socket) => {
  // Join user's personal notification room
  socket.on('notifications:join', () => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);
    console.log(`User ${socket.user.username} joined notification room`);
  });

  // Leave notification room
  socket.on('notifications:leave', () => {
    const userId = socket.user._id.toString();
    socket.leave(`user:${userId}`);
  });

  // Mark notification as read
  socket.on('notification:mark-read', async ({ notificationId }) => {
    try {
      const notification = await Notification.findById(notificationId);
      
      if (!notification) {
        return socket.emit('notification:error', { message: 'Notification not found' });
      }

      if (notification.recipient.toString() !== socket.user._id.toString()) {
        return socket.emit('notification:error', { message: 'Not authorized' });
      }

      await notification.markAsRead();

      // Emit to user
      socket.emit('notification:marked-read', { notificationId });
    } catch (error) {
      console.error('Error marking notification as read:', error);
      socket.emit('notification:error', { message: 'Failed to mark notification as read' });
    }
  });

  // Mark all as read
  socket.on('notifications:mark-all-read', async () => {
    try {
      await Notification.markAllAsRead(socket.user._id);
      socket.emit('notifications:all-marked-read');
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      socket.emit('notification:error', { message: 'Failed to mark all as read' });
    }
  });

  // Delete notification
  socket.on('notification:delete', async ({ notificationId }) => {
    try {
      const notification = await Notification.findById(notificationId);
      
      if (!notification) {
        return socket.emit('notification:error', { message: 'Notification not found' });
      }

      if (notification.recipient.toString() !== socket.user._id.toString()) {
        return socket.emit('notification:error', { message: 'Not authorized' });
      }

      await notification.deleteOne();

      socket.emit('notification:deleted', { notificationId });
    } catch (error) {
      console.error('Error deleting notification:', error);
      socket.emit('notification:error', { message: 'Failed to delete notification' });
    }
  });
};

// Helper function to send notification to user
const sendNotificationToUser = async (io, userId, notificationData) => {
  try {
    const notification = await Notification.createNotification(notificationData);
    
    // Emit to user's notification room
    io.to(`user:${userId}`).emit('notification:new', notification);
    
    return notification;
  } catch (error) {
    console.error('Error sending notification:', error);
    return null;
  }
};

module.exports.sendNotificationToUser = sendNotificationToUser;

