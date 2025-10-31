const Message = require('../models/Message');
const Workspace = require('../models/Workspace');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Store online users: { userId: [socketId1, socketId2, ...] }
const onlineUsers = new Map();

// Store typing users: { workspaceId-channel: Set([userId1, userId2, ...]) }
const typingUsers = new Map();

// Authenticate socket connection
const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user) {
      return next(new Error('Authentication error: User not found'));
    }

    socket.user = user;
    next();
  } catch (error) {
    next(new Error('Authentication error: Invalid token'));
  }
};

// Initialize chat handlers
const initializeChatHandlers = (io) => {
  // Apply authentication middleware
  io.use(authenticateSocket);

  // Import document handlers
  const initializeDocumentHandlers = require('./documentHandlers');

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.username} (${socket.id})`);

    // Initialize document handlers for this socket
    initializeDocumentHandlers(io, socket);

    // Add user to online users
    if (!onlineUsers.has(socket.user._id.toString())) {
      onlineUsers.set(socket.user._id.toString(), []);
    }
    onlineUsers.get(socket.user._id.toString()).push(socket.id);

    // Broadcast online status to all users
    io.emit('user:online', {
      userId: socket.user._id,
      username: socket.user.username
    });

    // Join workspace rooms
    socket.on('workspace:join', async (workspaceId) => {
      try {
        const workspace = await Workspace.findById(workspaceId);
        
        if (!workspace) {
          socket.emit('error', { message: 'Workspace not found' });
          return;
        }

        if (!workspace.isMember(socket.user._id)) {
          socket.emit('error', { message: 'Not authorized to join this workspace' });
          return;
        }

        socket.join(`workspace:${workspaceId}`);
        console.log(`${socket.user.username} joined workspace ${workspaceId}`);

        // Notify others in the workspace
        socket.to(`workspace:${workspaceId}`).emit('user:joined', {
          userId: socket.user._id,
          username: socket.user.username,
          workspaceId
        });
      } catch (error) {
        console.error('Error joining workspace:', error);
        socket.emit('error', { message: 'Failed to join workspace' });
      }
    });

    // Leave workspace room
    socket.on('workspace:leave', (workspaceId) => {
      socket.leave(`workspace:${workspaceId}`);
      console.log(`${socket.user.username} left workspace ${workspaceId}`);

      socket.to(`workspace:${workspaceId}`).emit('user:left', {
        userId: socket.user._id,
        username: socket.user.username,
        workspaceId
      });
    });

    // Send message
    socket.on('message:send', async (data) => {
      try {
        const { workspaceId, channel = 'general', content, type = 'text', replyTo, mentions } = data;

        // Validate
        if (!content || content.trim().length === 0) {
          socket.emit('error', { message: 'Message content is required' });
          return;
        }

        // Check workspace membership
        const workspace = await Workspace.findById(workspaceId);
        if (!workspace || !workspace.isMember(socket.user._id)) {
          socket.emit('error', { message: 'Not authorized' });
          return;
        }

        // Create message
        const message = await Message.create({
          content: content.trim(),
          author: socket.user._id,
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

        // Broadcast to workspace
        io.to(`workspace:${workspaceId}`).emit('message:new', message);

        console.log(`Message sent in workspace ${workspaceId} by ${socket.user.username}`);
      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Edit message
    socket.on('message:edit', async (data) => {
      try {
        const { messageId, content, workspaceId } = data;

        const message = await Message.findById(messageId);
        if (!message) {
          socket.emit('error', { message: 'Message not found' });
          return;
        }

        // Check if user is the author
        if (message.author.toString() !== socket.user._id.toString()) {
          socket.emit('error', { message: 'Not authorized to edit this message' });
          return;
        }

        message.content = content.trim();
        message.isEdited = true;
        message.editedAt = new Date();
        await message.save();

        await message.populate('author', 'username firstName lastName avatar');

        // Broadcast to workspace
        io.to(`workspace:${workspaceId}`).emit('message:edited', message);
      } catch (error) {
        console.error('Error editing message:', error);
        socket.emit('error', { message: 'Failed to edit message' });
      }
    });

    // Delete message
    socket.on('message:delete', async (data) => {
      try {
        const { messageId, workspaceId } = data;

        const message = await Message.findById(messageId);
        if (!message) {
          socket.emit('error', { message: 'Message not found' });
          return;
        }

        const workspace = await Workspace.findById(workspaceId);
        const isAuthor = message.author.toString() === socket.user._id.toString();
        const isAdmin = workspace.isAdmin(socket.user._id);

        if (!isAuthor && !isAdmin) {
          socket.emit('error', { message: 'Not authorized to delete this message' });
          return;
        }

        message.isDeleted = true;
        message.deletedAt = new Date();
        await message.save();

        // Broadcast to workspace
        io.to(`workspace:${workspaceId}`).emit('message:deleted', {
          messageId,
          workspaceId
        });
      } catch (error) {
        console.error('Error deleting message:', error);
        socket.emit('error', { message: 'Failed to delete message' });
      }
    });

    // Typing indicator
    socket.on('typing:start', (data) => {
      const { workspaceId, channel = 'general' } = data;
      const key = `${workspaceId}-${channel}`;

      if (!typingUsers.has(key)) {
        typingUsers.set(key, new Set());
      }
      typingUsers.get(key).add(socket.user._id.toString());

      socket.to(`workspace:${workspaceId}`).emit('typing:start', {
        userId: socket.user._id,
        username: socket.user.username,
        workspaceId,
        channel
      });
    });

    socket.on('typing:stop', (data) => {
      const { workspaceId, channel = 'general' } = data;
      const key = `${workspaceId}-${channel}`;

      if (typingUsers.has(key)) {
        typingUsers.get(key).delete(socket.user._id.toString());
      }

      socket.to(`workspace:${workspaceId}`).emit('typing:stop', {
        userId: socket.user._id,
        username: socket.user.username,
        workspaceId,
        channel
      });
    });

    // Reaction events
    socket.on('reaction:add', async (data) => {
      const { messageId, emoji, workspaceId } = data;

      try {
        const message = await Message.findById(messageId);
        if (message) {
          message.addReaction(emoji, socket.user._id);
          await message.save();

          io.to(`workspace:${workspaceId}`).emit('reaction:added', {
            messageId,
            emoji,
            userId: socket.user._id,
            workspaceId
          });
        }
      } catch (error) {
        console.error('Error adding reaction:', error);
      }
    });

    socket.on('reaction:remove', async (data) => {
      const { messageId, emoji, workspaceId } = data;

      try {
        const message = await Message.findById(messageId);
        if (message) {
          message.removeReaction(emoji, socket.user._id);
          await message.save();

          io.to(`workspace:${workspaceId}`).emit('reaction:removed', {
            messageId,
            emoji,
            userId: socket.user._id,
            workspaceId
          });
        }
      } catch (error) {
        console.error('Error removing reaction:', error);
      }
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.username} (${socket.id})`);

      // Remove from online users
      const userId = socket.user._id.toString();
      if (onlineUsers.has(userId)) {
        const sockets = onlineUsers.get(userId);
        const index = sockets.indexOf(socket.id);
        if (index > -1) {
          sockets.splice(index, 1);
        }

        // If user has no more active connections, mark as offline
        if (sockets.length === 0) {
          onlineUsers.delete(userId);
          io.emit('user:offline', {
            userId: socket.user._id,
            username: socket.user.username
          });
        }
      }

      // Remove from typing users
      typingUsers.forEach((users, key) => {
        users.delete(userId);
      });
    });
  });
};

module.exports = { initializeChatHandlers, onlineUsers };

