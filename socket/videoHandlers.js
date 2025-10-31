/**
 * Video Call Socket.io Handlers
 * Handles WebRTC signaling for peer-to-peer video calls
 */

const videoHandlers = (io, socket) => {
  console.log(`[Video] User ${socket.userId} connected for video calls`);

  /**
   * Join a video call room
   * Notifies other participants that a new user has joined
   */
  socket.on('video:join-room', ({ roomId, username }) => {
    console.log(`[Video] User ${socket.userId} (${username}) joining room ${roomId}`);
    
    socket.join(roomId);
    
    // Get all users in the room except the current user
    const usersInRoom = Array.from(io.sockets.adapter.rooms.get(roomId) || [])
      .filter(id => id !== socket.id);
    
    // Notify the joining user about existing participants
    socket.emit('video:existing-users', {
      users: usersInRoom,
      roomId
    });
    
    // Notify existing users about the new participant
    socket.to(roomId).emit('video:user-joined', {
      userId: socket.id,
      username,
      socketId: socket.id
    });
  });

  /**
   * Leave a video call room
   */
  socket.on('video:leave-room', ({ roomId }) => {
    console.log(`[Video] User ${socket.userId} leaving room ${roomId}`);
    
    socket.leave(roomId);
    
    // Notify other users that this user has left
    socket.to(roomId).emit('video:user-left', {
      userId: socket.id,
      socketId: socket.id
    });
  });

  /**
   * Send WebRTC offer to a specific peer
   */
  socket.on('video:offer', ({ offer, to, from, username }) => {
    console.log(`[Video] Sending offer from ${from} to ${to}`);
    
    io.to(to).emit('video:offer', {
      offer,
      from,
      username
    });
  });

  /**
   * Send WebRTC answer to a specific peer
   */
  socket.on('video:answer', ({ answer, to, from }) => {
    console.log(`[Video] Sending answer from ${from} to ${to}`);
    
    io.to(to).emit('video:answer', {
      answer,
      from
    });
  });

  /**
   * Send ICE candidate to a specific peer
   */
  socket.on('video:ice-candidate', ({ candidate, to, from }) => {
    console.log(`[Video] Sending ICE candidate from ${from} to ${to}`);
    
    io.to(to).emit('video:ice-candidate', {
      candidate,
      from
    });
  });

  /**
   * Initiate a call to specific users in a workspace
   */
  socket.on('video:call-user', ({ to, from, username, roomId }) => {
    console.log(`[Video] ${username} calling user ${to} in room ${roomId}`);
    
    io.to(to).emit('video:incoming-call', {
      from,
      username,
      roomId,
      callerId: socket.id
    });
  });

  /**
   * Accept an incoming call
   */
  socket.on('video:accept-call', ({ to, from, roomId }) => {
    console.log(`[Video] User ${from} accepted call from ${to}`);
    
    io.to(to).emit('video:call-accepted', {
      from,
      roomId
    });
  });

  /**
   * Reject an incoming call
   */
  socket.on('video:reject-call', ({ to, from }) => {
    console.log(`[Video] User ${from} rejected call from ${to}`);
    
    io.to(to).emit('video:call-rejected', {
      from
    });
  });

  /**
   * End an active call
   */
  socket.on('video:end-call', ({ roomId }) => {
    console.log(`[Video] User ${socket.userId} ending call in room ${roomId}`);
    
    socket.to(roomId).emit('video:call-ended', {
      userId: socket.id
    });
    
    socket.leave(roomId);
  });

  /**
   * Toggle video stream
   */
  socket.on('video:toggle-video', ({ roomId, enabled }) => {
    console.log(`[Video] User ${socket.userId} ${enabled ? 'enabled' : 'disabled'} video`);
    
    socket.to(roomId).emit('video:user-video-toggled', {
      userId: socket.id,
      enabled
    });
  });

  /**
   * Toggle audio stream
   */
  socket.on('video:toggle-audio', ({ roomId, enabled }) => {
    console.log(`[Video] User ${socket.userId} ${enabled ? 'enabled' : 'disabled'} audio`);
    
    socket.to(roomId).emit('video:user-audio-toggled', {
      userId: socket.id,
      enabled
    });
  });

  /**
   * Start screen sharing
   */
  socket.on('video:start-screen-share', ({ roomId }) => {
    console.log(`[Video] User ${socket.userId} started screen sharing`);
    
    socket.to(roomId).emit('video:user-screen-share-started', {
      userId: socket.id
    });
  });

  /**
   * Stop screen sharing
   */
  socket.on('video:stop-screen-share', ({ roomId }) => {
    console.log(`[Video] User ${socket.userId} stopped screen sharing`);
    
    socket.to(roomId).emit('video:user-screen-share-stopped', {
      userId: socket.id
    });
  });

  /**
   * Handle disconnection
   */
  socket.on('disconnect', () => {
    console.log(`[Video] User ${socket.userId} disconnected from video`);
    
    // Notify all rooms that this user has left
    const rooms = Array.from(socket.rooms);
    rooms.forEach(roomId => {
      if (roomId !== socket.id) {
        socket.to(roomId).emit('video:user-left', {
          userId: socket.id,
          socketId: socket.id
        });
      }
    });
  });
};

module.exports = videoHandlers;

