const Document = require('../models/Document');

module.exports = (io, socket) => {
  socket.on('document:join', async (documentId) => {
    try {
      const document = await Document.findById(documentId);
      
      if (!document) {
        socket.emit('document:error', { message: 'Document not found' });
        return;
      }

      if (!document.hasAccess(socket.user._id)) {
        socket.emit('document:error', { message: 'Not authorized to access this document' });
        return;
      }

      socket.join(`document:${documentId}`);
      
      socket.to(`document:${documentId}`).emit('document:user-joined', {
        userId: socket.user._id,
        username: socket.user.username,
        firstName: socket.user.firstName,
        lastName: socket.user.lastName
      });

      console.log(`User ${socket.user.username} joined document ${documentId}`);
    } catch (error) {
      console.error('Error joining document:', error);
      socket.emit('document:error', { message: 'Failed to join document' });
    }
  });

  socket.on('document:leave', (documentId) => {
    socket.leave(`document:${documentId}`);
    
    socket.to(`document:${documentId}`).emit('document:user-left', {
      userId: socket.user._id,
      username: socket.user.username
    });

    console.log(`User ${socket.user.username} left document ${documentId}`);
  });

  socket.on('document:update', async ({ documentId, content, cursorPosition }) => {
    try {
      const document = await Document.findById(documentId);
      
      if (!document) {
        socket.emit('document:error', { message: 'Document not found' });
        return;
      }

      const permission = document.getUserPermission(socket.user._id);
      if (!permission || permission === 'read') {
        socket.emit('document:error', { message: 'Not authorized to edit this document' });
        return;
      }

      document.content = content;
      document.lastEditedBy = socket.user._id;
      await document.save();

      socket.to(`document:${documentId}`).emit('document:content-changed', {
        content,
        editedBy: {
          _id: socket.user._id,
          username: socket.user.username,
          firstName: socket.user.firstName,
          lastName: socket.user.lastName
        },
        version: document.version,
        lastEditedAt: document.lastEditedAt
      });

      socket.emit('document:update-success', {
        version: document.version,
        lastEditedAt: document.lastEditedAt
      });

    } catch (error) {
      console.error('Error updating document:', error);
      socket.emit('document:error', { message: 'Failed to update document' });
    }
  });

  socket.on('document:cursor', ({ documentId, position, selection }) => {
    socket.to(`document:${documentId}`).emit('document:cursor-update', {
      userId: socket.user._id,
      username: socket.user.username,
      firstName: socket.user.firstName,
      lastName: socket.user.lastName,
      position,
      selection
    });
  });

  socket.on('document:typing', ({ documentId, isTyping }) => {
    socket.to(`document:${documentId}`).emit('document:user-typing', {
      userId: socket.user._id,
      username: socket.user.username,
      firstName: socket.user.firstName,
      lastName: socket.user.lastName,
      isTyping
    });
  });

  socket.on('document:created', async ({ workspaceId, document }) => {
    try {
      io.to(`workspace:${workspaceId}`).emit('document:new', document);
      console.log(`New document created in workspace ${workspaceId}`);
    } catch (error) {
      console.error('Error broadcasting document creation:', error);
    }
  });

  socket.on('document:metadata-updated', async ({ workspaceId, documentId, updates }) => {
    try {
      const document = await Document.findById(documentId);
      
      if (!document) {
        socket.emit('document:error', { message: 'Document not found' });
        return;
      }

      const permission = document.getUserPermission(socket.user._id);
      if (!permission || permission === 'read') {
        socket.emit('document:error', { message: 'Not authorized to edit this document' });
        return;
      }

      if (updates.title !== undefined) document.title = updates.title;
      if (updates.tags !== undefined) document.tags = updates.tags;
      if (updates.folder !== undefined) document.folder = updates.folder;
      if (updates.isPublic !== undefined && permission === 'admin') {
        document.isPublic = updates.isPublic;
      }

      document.lastEditedBy = socket.user._id;
      await document.save();

      await document.populate('creator', 'username firstName lastName avatar');
      await document.populate('lastEditedBy', 'username firstName lastName avatar');
      await document.populate('collaborators.user', 'username firstName lastName avatar');

      io.to(`workspace:${workspaceId}`).emit('document:metadata-changed', document);
      io.to(`document:${documentId}`).emit('document:metadata-changed', document);

    } catch (error) {
      console.error('Error updating document metadata:', error);
      socket.emit('document:error', { message: 'Failed to update document metadata' });
    }
  });

  socket.on('document:deleted', async ({ workspaceId, documentId }) => {
    try {
      io.to(`workspace:${workspaceId}`).emit('document:removed', { documentId });
      io.to(`document:${documentId}`).emit('document:deleted', { documentId });
      
      console.log(`Document ${documentId} deleted from workspace ${workspaceId}`);
    } catch (error) {
      console.error('Error broadcasting document deletion:', error);
    }
  });

  socket.on('document:collaborator-added', async ({ documentId, collaborator }) => {
    try {
      io.to(`document:${documentId}`).emit('document:collaborator-new', collaborator);
    } catch (error) {
      console.error('Error broadcasting collaborator addition:', error);
    }
  });

  socket.on('document:collaborator-removed', async ({ documentId, userId }) => {
    try {
      io.to(`document:${documentId}`).emit('document:collaborator-removed', { userId });
    } catch (error) {
      console.error('Error broadcasting collaborator removal:', error);
    }
  });

  socket.on('disconnect', () => {
    // Socket.io automatically removes the socket from all rooms
    // We could track active users per document here if needed
  });
}; 