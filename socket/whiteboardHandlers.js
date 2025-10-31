/**
 * Whiteboard Socket.io Handlers
 * Handles real-time collaborative whiteboard functionality
 */

module.exports = (io, socket) => {
  console.log('Whiteboard handlers initialized for socket:', socket.id);

  /**
   * Join a whiteboard room (workspace-based)
   */
  socket.on('whiteboard:join-room', ({ workspaceId }) => {
    const roomId = `whiteboard-${workspaceId}`;
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined whiteboard room: ${roomId}`);

    // Notify others in the room
    socket.to(roomId).emit('whiteboard:user-joined', {
      userId: socket.userId,
      username: socket.username,
    });
  });

  /**
   * Leave a whiteboard room
   */
  socket.on('whiteboard:leave-room', ({ workspaceId }) => {
    const roomId = `whiteboard-${workspaceId}`;
    socket.leave(roomId);
    console.log(`Socket ${socket.id} left whiteboard room: ${roomId}`);

    // Notify others in the room
    socket.to(roomId).emit('whiteboard:user-left', {
      userId: socket.userId,
      username: socket.username,
    });
  });

  /**
   * Broadcast drawing action to all users in the room
   */
  socket.on('whiteboard:draw', ({ workspaceId, drawingData }) => {
    const roomId = `whiteboard-${workspaceId}`;
    
    // Broadcast to all other users in the room
    socket.to(roomId).emit('whiteboard:drawing', {
      drawingData,
      userId: socket.userId,
      username: socket.username,
    });
  });

  /**
   * Add a shape to the whiteboard
   */
  socket.on('whiteboard:add-shape', ({ workspaceId, shape }) => {
    const roomId = `whiteboard-${workspaceId}`;
    
    // Broadcast to all other users in the room
    socket.to(roomId).emit('whiteboard:shape-added', {
      shape,
      userId: socket.userId,
      username: socket.username,
    });
  });

  /**
   * Clear the entire whiteboard
   */
  socket.on('whiteboard:clear', ({ workspaceId }) => {
    const roomId = `whiteboard-${workspaceId}`;
    
    // Broadcast to all users in the room (including sender)
    io.to(roomId).emit('whiteboard:cleared', {
      userId: socket.userId,
      username: socket.username,
    });
  });

  /**
   * Undo last action
   */
  socket.on('whiteboard:undo', ({ workspaceId }) => {
    const roomId = `whiteboard-${workspaceId}`;
    
    // Broadcast to all users in the room (including sender)
    io.to(roomId).emit('whiteboard:undo-action', {
      userId: socket.userId,
      username: socket.username,
    });
  });

  /**
   * Request current whiteboard state (for new joiners)
   */
  socket.on('whiteboard:request-state', ({ workspaceId }) => {
    const roomId = `whiteboard-${workspaceId}`;
    
    // Ask one user in the room to send their state
    socket.to(roomId).emit('whiteboard:state-requested', {
      requesterId: socket.id,
    });
  });

  /**
   * Send whiteboard state to a specific user
   */
  socket.on('whiteboard:send-state', ({ requesterId, state }) => {
    // Send state directly to the requester
    io.to(requesterId).emit('whiteboard:state-received', {
      state,
    });
  });

  /**
   * Update drawing in progress (for smooth real-time drawing)
   */
  socket.on('whiteboard:drawing-update', ({ workspaceId, points, tool, color, size }) => {
    const roomId = `whiteboard-${workspaceId}`;
    
    // Broadcast to all other users in the room
    socket.to(roomId).emit('whiteboard:drawing-progress', {
      points,
      tool,
      color,
      size,
      userId: socket.userId,
      username: socket.username,
    });
  });

  /**
   * Complete a drawing action
   */
  socket.on('whiteboard:drawing-complete', ({ workspaceId, drawingObject }) => {
    const roomId = `whiteboard-${workspaceId}`;
    
    // Broadcast to all other users in the room
    socket.to(roomId).emit('whiteboard:drawing-completed', {
      drawingObject,
      userId: socket.userId,
      username: socket.username,
    });
  });

  /**
   * Handle disconnect
   */
  socket.on('disconnect', () => {
    console.log(`Socket ${socket.id} disconnected from whiteboard`);
  });
};

